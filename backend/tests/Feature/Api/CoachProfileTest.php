<?php

namespace Tests\Feature\Api;

use App\Models\Coach;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CoachProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_shows_public_profile_with_verified_credentials_only(): void
    {
        $coach = Coach::factory()->create(['status' => Coach::STATUS_APPROVED, 'email' => 'private@example.com']);
        $coach->verifiedCredentials()->create(['type' => 'CFP', 'label' => 'CFP', 'status' => 'verified']);
        $coach->verifiedCredentials()->create(['type' => 'CFA', 'label' => 'CFA', 'status' => 'pending']);

        $this->getJson("/api/v1/coaches/{$coach->id}")
            ->assertOk()
            ->assertJsonPath('data.bio', $coach->bio)
            ->assertJsonCount(1, 'data.verifiedCredentials')
            ->assertJsonMissingPath('data.email');
    }

    public function test_unapproved_coach_is_not_found(): void
    {
        $coach = Coach::factory()->create(['status' => Coach::STATUS_PENDING]);

        $this->getJson("/api/v1/coaches/{$coach->id}")->assertNotFound();
    }
}
