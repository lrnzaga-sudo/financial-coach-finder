<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Inquiry;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Support\Facades\Password as PasswordBroker;
use Throwable;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use App\Mail\BookingMail;
use App\Services\GoogleTokenVerifier;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $request->merge(['email' => strtolower(trim((string) $request->input('email')))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'email' => ['required', 'email:rfc', 'max:150', 'unique:users,email'],
            'password' => ['required', 'string', 'confirmed', Password::min(8)->letters()->numbers()],
        ]);

        $token = Str::random(40); // ties the code to the browser that signed up
        $this->sendSignupCode($token, [
            'name' => preg_replace('/\s+/', ' ', trim($data['name'])),
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
        ]);

        return response()->json(['token' => $token, 'message' => 'Check your email for your verification code.'], 201);
    }

    /** The account is created here, and only here. */
    public function verifySignup(Request $request): JsonResponse
    {
        $data = $request->validate(['token' => ['required', 'string', 'size:40'], 'code' => ['required', 'digits:6']]);
        $pending = Cache::get("signup:{$data['token']}");

        $allowed = $pending && $pending['expires'] > time()
            && RateLimiter::attempt("signup-try:{$data['token']}", 5, fn () => true, 600);
        if (! $allowed || ! Hash::check($data['code'], $pending['code'])) {
            throw ValidationException::withMessages(['code' => 'That code is wrong or expired. Request a new one.']);
        }
        if (User::where('email', $pending['email'])->exists()) {
            throw ValidationException::withMessages(['code' => 'This email already has an account. Log in instead.']);
        }

        $user = new User;
        $user->forceFill([
            'name' => $pending['name'],
            'email' => $pending['email'],
            'password' => $pending['password'],
            'email_verified_at' => now(),
        ])->save();
        Cache::forget("signup:{$data['token']}");

        return response()->json(['data' => $this->session($user)]);
    }

    public function resendSignup(Request $request): JsonResponse
    {
        $data = $request->validate(['token' => ['required', 'string', 'size:40']]);
        $pending = Cache::get("signup:{$data['token']}");
        abort_unless($pending, 422, 'Your sign-up expired. Please register again.');
        $this->sendSignupCode($data['token'], $pending);

        return response()->json(['message' => 'We sent a new code.']);
    }

    private function sendSignupCode(string $token, array $pending): void
    {
        $sent = app()->isLocal() || RateLimiter::attempt('signup-send:'.sha1($pending['email']), 5, fn () => true, 600);
        abort_unless($sent, 429, 'Too many codes requested. Try again in a few minutes.');

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        try {
            Mail::to($pending['email'])->send(new BookingMail('Your verification code', [
                "Your code is {$code}. It expires in 10 minutes.",
            ]));
        } catch (Throwable $e) {
            report($e);
            abort(503, "We couldn't send the email. Please try again.");
        }

        Cache::put("signup:{$token}", ['code' => Hash::make($code), 'expires' => time() + 600] + $pending, now()->addMinutes(30));
        RateLimiter::clear("signup-try:{$token}");
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string']]);

        $user = User::where('email', strtolower($data['email']))->orWhere('email', $data['email'])->first();
        if (! $user || ! Hash::check($data['password'], $user->password) || $user->is_admin) {
            throw ValidationException::withMessages(['email' => 'These credentials do not match.']);
        }
        abort_unless($user->hasVerifiedEmail(), 403, 'Verify your email before logging in.');

        return response()->json(['data' => $this->session($user)]);
    }

    /** Google sign-up and login in one step. */
    public function google(Request $request, GoogleTokenVerifier $google): JsonResponse
    {
        $data = $request->validate([
            'credential' => ['required', 'string', 'max:4096'],
            'password' => ['nullable', 'string'],
        ]);
        $claims = $google->verify($data['credential']);
        $email = strtolower($claims['email']);

        $user = User::where('google_id', $claims['sub'])->first();
        if (! $user) {
            $user = User::whereRaw('lower(email) = ?', [$email])->first();
            if ($user) {
                $this->linkGoogle($user, $claims, $data['password'] ?? null);
            } else {
                $name = preg_replace('/\s+/', ' ', trim($claims['name'] ?? ''));
                $user = new User;
                $user->forceFill([
                    'name' => Str::limit($name !== '' ? $name : Str::before($email, '@'), 100, ''),
                    'email' => $email,
                    'password' => null,
                    'google_id' => $claims['sub'],
                    'email_verified_at' => now(),
                ])->save();
            }
        }
        abort_if($user->is_admin, 403, 'Admin accounts must log in with a password.');

        return response()->json(['data' => $this->session($user)]);
    }

    /** Connects Google to an existing account that has the same email. */
    private function linkGoogle(User $user, array $claims, ?string $password): void
    {
        abort_if($user->is_admin, 403, 'Admin accounts must log in with a password.');
        abort_if($user->google_id, 403, 'This email is linked to a different Google account.');

        if (! $user->hasVerifiedEmail()) {
            // Nobody proved they own this address before, so drop the old password and sessions.
            $user->password = null;
            $user->tokens()->delete();
        } else {
            // Google only controls the mailbox for Gmail and Workspace addresses.
            $trusted = str_ends_with(strtolower($claims['email']), '@gmail.com') || ! empty($claims['hd']);
            if (! $trusted && $user->password) {
                abort_if($password === null, 409, 'Enter your password once to connect Google to this account.');
                $allowed = RateLimiter::attempt("google-link:{$user->id}", 5, fn () => true, 600);
                if (! $allowed || ! Hash::check($password, $user->password)) {
                    throw ValidationException::withMessages(['password' => 'Your password is incorrect.']);
                }
            }
        }

        $user->forceFill([
            'google_id' => $claims['sub'],
            'email_verified_at' => $user->email_verified_at ?? now(),
        ])->save();
    }

    /** Password accounts confirm with the password, Google-only accounts with a fresh Google token. */
    private function confirmIdentity(Request $request, User $user, string $field): void
    {
        if ($user->password) {
            if (! Hash::check((string) $request->input($field), $user->password)) {
                throw ValidationException::withMessages([$field => 'Your password is incorrect.']);
            }

            return;
        }

        $request->validate(
            ['googleCredential' => ['required', 'string', 'max:4096']],
            ['googleCredential.required' => 'Confirm with Google first.'],
        );
        $claims = app(GoogleTokenVerifier::class)->verify($request->input('googleCredential'), 'googleCredential');
        if ($claims['sub'] !== $user->google_id || ($claims['iat'] ?? 0) < time() - 300) {
            throw ValidationException::withMessages(['googleCredential' => 'Confirm again with the Google account you signed up with.']);
        }
    }

    public function verifyCode(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email'], 'code' => ['required', 'digits:6']]);
        $user = User::where('email', $data['email'])->first();
        $hash = $user ? Cache::get("verify-code:{$user->id}") : null;

        // 5 guesses per code.
        $allowed = $hash && RateLimiter::attempt("code-try:{$user->id}", 5, fn () => true, 600);
        if (! $allowed || ! Hash::check($data['code'], $hash)) {
            throw ValidationException::withMessages(['code' => 'That code is wrong or expired. Request a new one.']);
        }

        $user->markEmailAsVerified();
        Cache::forget("verify-code:{$user->id}");

        return response()->json(['data' => $this->session($user)]);
    }

    public function resend(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email']]);
        $user = User::where('email', $data['email'])->first();
        if ($user && ! $user->hasVerifiedEmail()) {
            $this->sendVerification($user);
        }

        return response()->json(['message' => 'If that account needs verifying, we sent a new code.']);
    }

    public function forgot(Request $request): JsonResponse
    {
        try {
            PasswordBroker::sendResetLink($request->validate(['email' => ['required', 'email']]));
        } catch (Throwable $e) {
            report($e);
        }

        // Same answer either way, so nobody can find out who has an account.
        return response()->json(['message' => 'If that email has an account, we sent a reset link.']);
    }

    public function reset(Request $request): JsonResponse
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'confirmed', Password::min(8)->letters()->numbers()],
        ]);

        $status = PasswordBroker::reset($data, function (User $user, string $password) {
            // Using the emailed link also proves the address belongs to them.
            $user->forceFill(['password' => Hash::make($password), 'email_verified_at' => $user->email_verified_at ?? now()])->save();
            $user->tokens()->delete();
            event(new PasswordReset($user));
        });

        if ($status !== PasswordBroker::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email' => 'This reset link is invalid or has expired.']);
        }

        return response()->json(['message' => 'Password updated. You can log in now.']);
    }

    private function sendVerification(User $user): void
    {
        try {
            $user->sendEmailVerificationNotification();
        } catch (Throwable $e) {
            report($e); // the account exists; they can ask for a new link
        }
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['data' => ['ok' => true]]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->profile($request->user())]);
    }

    public function update(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'min:2', 'max:100'],
            'email' => ['sometimes', 'email:rfc', 'max:150', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['sometimes', 'string', Password::min(8)],
        ]);

        if (isset($data['email']) || isset($data['password'])) {
            $this->confirmIdentity($request, $user, 'currentPassword');
        }

        if (isset($data['name'])) {
            $user->name = preg_replace('/\s+/', ' ', trim($data['name']));
        }
        if (isset($data['email'])) {
            $user->email = $data['email'];
        }
        if (isset($data['password'])) {
            $user->password = Hash::make($data['password']);
        }
        $emailChanged = $user->isDirty('email');
        if ($emailChanged) {
            $user->email_verified_at = null;
        }
        $user->save();
        if ($emailChanged) {
            $this->sendVerification($user);
        }

        return response()->json(['data' => $this->profile($user)]);
    }

    /** Deletes the account, its favorites and its inquiry history. */
    public function destroy(Request $request): JsonResponse
    {
        $user = $request->user();
        $this->confirmIdentity($request, $user, 'password');
        if ($user->avatar_path) {
            \Illuminate\Support\Facades\Storage::disk('public')->delete($user->avatar_path);
        }

        Inquiry::where('user_id', $user->id)->delete();
        $user->tokens()->delete();
        $user->delete();

        return response()->json(['data' => ['ok' => true]]);
    }

    private function session(User $user): array
    {
        return ['token' => $user->createToken('app')->plainTextToken, 'user' => $this->profile($user)];
    }

    private function profile(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->is_admin ? 'admin' : 'client',
            'createdAt' => $user->created_at?->toIso8601String(),
            'hasPassword' => $user->password !== null,
            'coachId' => \App\Models\Coach::where('user_id', $user->id)->value('id'),
            'avatarUrl' => $user->avatar_path ? \Illuminate\Support\Facades\Storage::disk('public')->url($user->avatar_path) : null,
        ];
    }

        public function updateAvatar(Request $request): JsonResponse
    {
        $request->validate(['avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048']]);

        return $this->replaceAvatar($request->user(), $request->file('avatar')->store('avatars', 'public'));
    }

    public function removeAvatar(Request $request): JsonResponse
    {
        return $this->replaceAvatar($request->user(), null);
    }

    private function replaceAvatar(User $user, ?string $path): JsonResponse
    {
        $old = $user->avatar_path;
        $user->forceFill(['avatar_path' => $path])->save();
        if ($old) {
            \Illuminate\Support\Facades\Storage::disk('public')->delete($old);
        }

        return response()->json(['data' => $this->profile($user)]);
    }

        /** Password login for admins only. */
    public function adminLogin(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string']]);
        $user = User::whereRaw('lower(email) = ?', [strtolower($data['email'])])->first();

        if (! $user || ! Hash::check($data['password'], $user->password) || ! $user->is_admin) {
            throw ValidationException::withMessages(['email' => 'Incorrect admin email or password.']);
        }

        return response()->json(['data' => $this->session($user)]);
    }
}