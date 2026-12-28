<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Services\GoogleTokenVerifier;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GoogleAuthTest extends TestCase
{
    use RefreshDatabase;

    private function google(string $email, string $sub = 'g-1'): void
    {
        $this->mock(GoogleTokenVerifier::class)->shouldReceive('verify')
            ->andReturn(['sub' => $sub, 'email' => $email, 'name' => 'Jo Client', 'iat' => time()]);
    }

    public function test_creates_an_account_then_logs_in_and_deletes_it(): void
    {
        $this->google('jo@gmail.com');
        $this->postJson('/api/v1/auth/google', ['credential' => 'x'])->assertOk()->assertJsonPath('data.user.hasPassword', false);
        $token = $this->postJson('/api/v1/auth/google', ['credential' => 'x'])->assertOk()->json('data.token');
        $this->assertDatabaseCount('users', 1);
        $this->withToken($token)->deleteJson('/api/v1/me')->assertUnprocessable();
        $this->withToken($token)->deleteJson('/api/v1/me', ['googleCredential' => 'x'])->assertOk();
        $this->assertDatabaseCount('users', 0);
    }

    public function test_non_google_email_needs_the_password_to_link(): void
    {
        User::factory()->create(['email' => 'jo@example.com', 'password' => 'secret-pass-1']);
        $this->google('jo@example.com');
        $this->postJson('/api/v1/auth/google', ['credential' => 'x'])->assertStatus(409);
        $this->postJson('/api/v1/auth/google', ['credential' => 'x', 'password' => 'wrong'])->assertUnprocessable();
        $this->postJson('/api/v1/auth/google', ['credential' => 'x', 'password' => 'secret-pass-1'])->assertOk();
    }

    public function test_admin_cannot_use_google(): void
    {
        User::factory()->create(['email' => 'boss@gmail.com'])->forceFill(['is_admin' => true])->save();
        $this->google('boss@gmail.com');
        $this->postJson('/api/v1/auth/google', ['credential' => 'x'])->assertForbidden();
    }
}
