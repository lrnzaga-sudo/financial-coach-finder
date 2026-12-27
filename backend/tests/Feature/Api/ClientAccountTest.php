<?php

namespace Tests\Feature\Api;

use App\Models\Coach;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class ClientAccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_login_and_profile(): void
    {
        \Illuminate\Support\Facades\Mail::fake();

        $this->postJson('/api/v1/auth/register', [
            'name' => 'Jo Client',
            'email' => 'jo@example.com',
            'password' => 'secret-pass-1',
            'password_confirmation' => 'secret-pass-1',
                ])->assertCreated()->json('token');

        // Login is blocked until the email is verified.
        $this->postJson('/api/v1/auth/login', ['email' => 'jo@example.com', 'password' => 'secret-pass-1'])
            ->assertForbidden();

        \App\Models\User::where('email', 'jo@example.com')->first()->markEmailAsVerified();

        $res = $this->postJson('/api/v1/auth/login', ['email' => 'jo@example.com', 'password' => 'secret-pass-1'])
            ->assertOk()
            ->assertJsonPath('data.user.role', 'client');

                // Catch emails instead of sending them
        \Illuminate\Support\Facades\Mail::fake();

        // 1. Register, and keep the sign-up token
        $token = $this->postJson('/api/v1/auth/register', [
            'name' => 'Jo Client',
            'email' => 'jo@example.com',
            'password' => 'secret-pass-1',
            'password_confirmation' => 'secret-pass-1',
        ])->assertCreated()->json('token');

        // 2. No account exists yet
        $this->assertDatabaseMissing('users', ['email' => 'jo@example.com']);

        // 3. Read the 6-digit code from the caught email
        $code = null;
        \Illuminate\Support\Facades\Mail::assertSent(\App\Mail\BookingMail::class, function ($mail) use (&$code) {
            preg_match('/\d{6}/', $mail->lines[0], $m);
            $code = $m[0];

            return true;
        });

        // 4. Enter the code, which creates the account
        $this->postJson('/api/v1/auth/register/verify', ['token' => $token, 'code' => $code])->assertOk();

        // 5. Log in. The rest of the test uses $res
        $res = $this->postJson('/api/v1/auth/login', ['email' => 'jo@example.com', 'password' => 'secret-pass-1'])
            ->assertOk()
            ->assertJsonPath('data.user.role', 'client');
        
        // withToken() keeps the header for later requests, so check the guest case first.
        $this->getJson('/api/v1/me')->assertUnauthorized();
        $this->postJson('/api/v1/auth/login', ['email' => 'jo@example.com', 'password' => 'wrong'])->assertUnprocessable();
        $this->withToken($res->json('data.token'))->getJson('/api/v1/me')->assertOk()->assertJsonPath('data.email', 'jo@example.com');
    }

    public function test_favorites_add_list_merge_and_remove(): void
    {
        $user = User::factory()->create();
        [$a, $b] = Coach::factory()->count(2)->create(['status' => 'approved']);
        $hidden = Coach::factory()->create(['status' => 'pending']);
        $this->actingAs($user, 'sanctum');

        $this->putJson("/api/v1/me/favorites/{$a->id}")->assertOk();
        $this->putJson("/api/v1/me/favorites/{$a->id}")->assertOk();
        $this->putJson("/api/v1/me/favorites/{$hidden->id}")->assertNotFound();
        $this->postJson('/api/v1/me/favorites/merge', ['coachIds' => [$b->id, $hidden->id, 9999]])->assertOk();

        $this->getJson('/api/v1/me/favorites')->assertOk()->assertJsonCount(2, 'data');

        $this->deleteJson("/api/v1/me/favorites/{$a->id}")->assertOk();
        $this->getJson('/api/v1/me/favorites')->assertJsonCount(1, 'data');
    }

    public function test_inquiry_history_belongs_to_the_signed_in_client(): void
    {
        Mail::fake();
        $coach = Coach::factory()->create(['status' => 'approved', 'email' => 'coach@example.com']);
        $payload = ['name' => 'Jo', 'email' => 'jo@example.com', 'message' => 'I would like help with a student loan plan.'];

        $jo = User::factory()->create();
        // Guest first: actingAs() stays active for the rest of the test.
        $this->postJson("/api/v1/coaches/{$coach->id}/inquiries", $payload)->assertCreated();
        $this->actingAs($jo, 'sanctum')->postJson("/api/v1/coaches/{$coach->id}/inquiries", $payload)->assertCreated();

        $this->actingAs($jo, 'sanctum')->getJson('/api/v1/me/inquiries')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.coach.id', $coach->id);

        $this->actingAs(User::factory()->create(), 'sanctum')->getJson('/api/v1/me/inquiries')->assertJsonCount(0, 'data');
    }

    public function test_delete_account_needs_password_and_removes_data(): void
    {
        $user = User::factory()->create(['password' => bcrypt('secret-pass-1')]);
        $this->actingAs($user, 'sanctum');

        $this->deleteJson('/api/v1/me', ['password' => 'nope'])->assertUnprocessable();
        $this->deleteJson('/api/v1/me', ['password' => 'secret-pass-1'])->assertOk();
        $this->assertDatabaseMissing('users', ['id' => $user->id]);
    }
}