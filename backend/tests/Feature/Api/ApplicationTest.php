<?php

namespace Tests\Feature\Api;

use App\Models\CoachApplication;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ApplicationTest extends TestCase
{
    use RefreshDatabase;

    private function payload(array $over = []): array
    {
        return $over + [
            'name' => 'Ruth Delgado', 'email' => 'ruth@example.com', 'credential' => 'CFP',
            'credentialNumber' => 'CFP-0412093', 'credentialBody' => 'CFP Board', 'city' => 'Tucson',
            'sessionTypes' => ['remote'], 'specialties' => ['Debt'], 'languages' => ['English'],
            'hourlyRate' => 65, 'bio' => str_repeat('I help families build realistic budgets. ', 3),
        ];
    }

    private function admin(): User
    {
        $user = User::factory()->create();
        $user->forceFill(['is_admin' => true])->save();

        return $user;
    }

    public function test_submit_creates_pending_application_and_blocks_duplicates(): void
    {
        Storage::fake('public');

        $this->postJson('/api/v1/applications', $this->payload())->assertCreated()->assertJsonPath('data.status', 'pending');
        $this->postJson('/api/v1/applications', $this->payload())->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_only_admins_can_review(): void
    {
        $this->getJson('/api/v1/admin/applications')->assertUnauthorized();

        $this->actingAs(User::factory()->create(), 'sanctum')->getJson('/api/v1/admin/applications')->assertForbidden();
    }

    public function test_approval_publishes_coach_and_rejection_needs_reason(): void
    {
        $this->postJson('/api/v1/applications', $this->payload());
        $app = CoachApplication::first();
        $this->actingAs($this->admin(), 'sanctum');

        $this->postJson("/api/v1/admin/applications/{$app->id}/reject", [])->assertUnprocessable();

        $this->postJson("/api/v1/admin/applications/{$app->id}/approve", ['credentialVerified' => true])->assertOk();
        $coachId = $app->fresh()->coach_id;

        $this->getJson("/api/v1/coaches/{$coachId}")
            ->assertOk()
            ->assertJsonPath('data.name', 'Ruth Delgado')
            ->assertJsonCount(1, 'data.verifiedCredentials')
            ->assertJsonMissingPath('data.email');

        $this->postJson("/api/v1/admin/applications/{$app->id}/approve")->assertStatus(409);
    }
}