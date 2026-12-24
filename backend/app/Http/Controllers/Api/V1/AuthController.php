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

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'email' => ['required', 'email:rfc', 'max:150', 'unique:users,email'],
            'password' => ['required', 'string', Password::min(8)],
        ]);

        $user = User::create([
            'name' => preg_replace('/\s+/', ' ', trim($data['name'])),
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
        ]);

        return response()->json(['data' => $this->session($user)], 201);
    }

    /** Clients and admins sign in here. The role in the response decides which area the app opens. */
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string']]);

        $user = User::where('email', $data['email'])->first();
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'These credentials do not match.']);
        }

        return response()->json(['data' => $this->session($user)]);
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
        $user->save();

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