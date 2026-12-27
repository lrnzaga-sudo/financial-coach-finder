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
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'These credentials do not match.']);
        }
        abort_unless($user->hasVerifiedEmail(), 403, 'Verify your email before logging in.');

        return response()->json(['data' => $this->session($user)]);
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
            'currentPassword' => ['required_with:email,password', 'string'],
        ]);

        if ((isset($data['email']) || isset($data['password'])) && ! Hash::check($data['currentPassword'] ?? '', $user->password)) {
            throw ValidationException::withMessages(['currentPassword' => 'Your current password is incorrect.']);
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
        $request->validate(['password' => ['required', 'string']]);

        if (! Hash::check($request->input('password'), $user->password)) {
            throw ValidationException::withMessages(['password' => 'Your password is incorrect.']);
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
            'coachId' => \App\Models\Coach::where('user_id', $user->id)->value('id'),
        ];
    }
}