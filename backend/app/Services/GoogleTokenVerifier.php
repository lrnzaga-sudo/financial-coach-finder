<?php

namespace App\Services;

use Firebase\JWT\JWK;
use Firebase\JWT\JWT;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;
use Throwable;

class GoogleTokenVerifier
{
    /** Returns the claims of a valid Google ID token, or fails validation. */
    public function verify(string $token, string $field = 'credential'): array
    {
        $clientId = config('services.google.client_id');
        abort_unless($clientId, 503, 'Google sign-in is not set up.');

        try {
            $keys = Cache::remember('google-jwks', 3600, fn () => Http::timeout(5)
                ->get('https://www.googleapis.com/oauth2/v3/certs')->throw()->json());
            JWT::$leeway = 60; // small clock differences
            $claims = (array) JWT::decode($token, JWK::parseKeySet($keys, 'RS256'));
        } catch (Throwable $e) {
            report($e);
            Cache::forget('google-jwks'); // Google may have rotated its keys
            $this->fail($field, $e->getMessage());
        }

        $problem = match (true) {
            ! in_array($claims['iss'] ?? '', ['accounts.google.com', 'https://accounts.google.com'], true) => 'Wrong token issuer.',
            ($claims['aud'] ?? '') !== $clientId => 'GOOGLE_CLIENT_ID does not match VITE_GOOGLE_CLIENT_ID.',
            empty($claims['sub']) || empty($claims['email']) => 'The token has no account email.',
            ! filter_var($claims['email_verified'] ?? false, FILTER_VALIDATE_BOOLEAN) => 'Google has not verified this email.',
            default => null,
        };
        if ($problem) {
            $this->fail($field, $problem);
        }

        return $claims;
    }

    private function fail(string $field, string $reason): never
    {
        $message = 'Google sign-in failed. Please try again.';
        if (app()->isLocal()) {
            $message .= " ({$reason})"; // shown on your machine only
        }

        throw ValidationException::withMessages([$field => $message]);
    }
}