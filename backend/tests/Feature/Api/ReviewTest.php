<?php

namespace Tests\Feature\Api;

use App\Models\Coach;
use App\Models\Inquiry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReviewTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        // Don't let a local REVIEW_MIN_HOURS in .env change what these tests expect.
        config(['reviews.min_hours_after_contact' => 24]);
    }

    private function contact(User $user, Coach $coach, int $daysAgo): void
    {
        $start = now()->subDays($daysAgo);
        \App\Models\Booking::create([
            'coach_id' => $coach->id, 'client_id' => $user->id,
            'starts_at' => $start, 'ends_at' => $start->copy()->addHour(), 'duration_min' => 60,
            'coach_timezone' => 'UTC', 'client_timezone' => 'UTC',
            'price' => 50, 'free_cancel_hours' => 24, 'late_refund_percent' => 50,
        ]);
    }

    public function test_review_needs_a_contact_that_is_old_enough(): void
    {
        $coach = Coach::factory()->create(['status' => 'approved']);
        $user = User::factory()->create();
        $url = "/api/v1/coaches/{$coach->id}/review";

        $this->putJson($url, ['rating' => 5])->assertUnauthorized();

        $this->actingAs($user, 'sanctum');
        $this->putJson($url, ['rating' => 5])->assertForbidden()->assertJsonPath('code', 'no_session');

        $this->contact($user, $coach, 0);
        $this->putJson($url, ['rating' => 5])->assertForbidden()->assertJsonPath('code', 'not_completed');
        $this->getJson($url)->assertJsonPath('data.canReview', false);
    }

    public function test_verified_client_can_review_edit_and_delete(): void
    {
        $coach = Coach::factory()->create(['status' => 'approved']);
        $user = User::factory()->create(['name' => 'Jo Client']);
        $this->contact($user, $coach, 3);
        $url = "/api/v1/coaches/{$coach->id}/review";
        $this->actingAs($user, 'sanctum');

        $this->putJson($url, ['rating' => 6])->assertUnprocessable();
        $this->putJson($url, ['rating' => 5, 'body' => 'Very clear plan.'])->assertCreated()->assertJsonPath('data.author', 'Jo C.');
        $this->putJson($url, ['rating' => 4])->assertOk();

        $this->assertDatabaseCount('reviews', 1);
        $coach->refresh();
        $this->assertEquals(4.0, $coach->rating);
        $this->assertSame(1, $coach->review_count);

        $this->getJson("/api/v1/coaches/{$coach->id}/reviews")
            ->assertOk()
            ->assertJsonPath('summary.count', 1)
            ->assertJsonPath('data.0.verified', true)
            ->assertJsonMissingPath('data.0.email');

        $this->deleteJson($url)->assertOk();
        $this->assertSame(0, $coach->fresh()->review_count);
    }
}