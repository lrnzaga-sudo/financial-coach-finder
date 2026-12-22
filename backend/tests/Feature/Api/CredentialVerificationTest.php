<?php

namespace Tests\Feature\Api;

use App\Models\Coach;
use App\Models\CoachCredential;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CredentialVerificationTest extends TestCase
{
    use RefreshDatabase;

    private function credential(): CoachCredential
    {
        $coach = Coach::factory()->create(['status' => 'approved']);

        return CoachCredential::create(['coach_id' => $coach->id, 'type' => 'AFC', 'label' => 'AFC', 'certificate_number' => 'AFC-123456']);
    }

    private function admin(): User
    {
        return tap(User::factory()->create(), fn ($u) => $u->forceFill(['is_admin' => true])->save());
    }

    private function badges(CoachCredential $c): int
    {
        return count($this->getJson("/api/v1/coaches/{$c->coach_id}")->json('data.verifiedCredentials'));
    }

    public function test_only_admins_can_review_credentials(): void
    {
        $c = $this->credential();

        $this->postJson("/api/v1/admin/credentials/{$c->id}/verify")->assertUnauthorized();
        $this->actingAs(User::factory()->create(), 'sanctum')->postJson("/api/v1/admin/credentials/{$c->id}/verify")->assertForbidden();
    }

    public function test_verify_reject_and_expiry_control_the_public_badge(): void
    {
        $c = $this->credential();
        $this->actingAs($this->admin(), 'sanctum');

        $this->assertSame(0, $this->badges($c));

        $this->getJson('/api/v1/admin/credentials?status=pending')->assertOk()->assertJsonPath('data.0.certificateNumber', 'AFC-123456');

        $this->postJson("/api/v1/admin/credentials/{$c->id}/verify")->assertOk()->assertJsonPath('data.status', 'verified');
        $this->assertSame(1, $this->badges($c));
        $this->postJson("/api/v1/admin/credentials/{$c->id}/verify")->assertStatus(409);

        $c->update(['expires_on' => now()->subDay()]);
        $this->assertSame(0, $this->badges($c));
        $c->update(['expires_on' => null]);

        $this->postJson("/api/v1/admin/credentials/{$c->id}/reject", [])->assertUnprocessable();
        $this->postJson("/api/v1/admin/credentials/{$c->id}/reject", ['reason' => 'Revoked by the issuing body.'])->assertOk();
        $this->assertSame(0, $this->badges($c));
        $this->getJson("/api/v1/coaches/{$c->coach_id}")->assertJsonMissing(['certificateNumber' => 'AFC-123456']);
    }
}