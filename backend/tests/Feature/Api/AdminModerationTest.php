<?php

namespace Tests\Feature\Api;

use App\Models\AdminAction;
use App\Models\Coach;
use App\Models\Report;
use App\Models\Review;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminModerationTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return tap(User::factory()->create(), fn ($u) => $u->forceFill(['is_admin' => true])->save());
    }

    private function reviewedCoach(): array
    {
        $coach = Coach::factory()->create(['status' => 'approved']);
        $author = User::factory()->create();
        $review = Review::create(['coach_id' => $coach->id, 'user_id' => $author->id, 'rating' => 1, 'body' => 'Rude and unhelpful.', 'status' => 'published']);
        Review::syncCoach($coach->id);

        return [$coach, $review];
    }

    public function test_client_can_report_once_and_admin_routes_are_protected(): void
    {
        [$coach, $review] = $this->reviewedCoach();
        $reporter = User::factory()->create();

        $this->postJson("/api/v1/reviews/{$review->id}/reports", ['reason' => 'fake'])->assertUnauthorized();

        $this->actingAs($reporter, 'sanctum');
        $this->postJson("/api/v1/reviews/{$review->id}/reports", ['reason' => 'nonsense'])->assertUnprocessable();
        $this->postJson("/api/v1/reviews/{$review->id}/reports", ['reason' => 'fake', 'details' => 'Never a client.'])->assertCreated();
        $this->postJson("/api/v1/reviews/{$review->id}/reports", ['reason' => 'fake'])->assertUnprocessable();

        $this->getJson('/api/v1/admin/reports')->assertForbidden();
    }

    public function test_resolving_a_report_can_hide_the_review_and_updates_the_rating(): void
    {
        [$coach, $review] = $this->reviewedCoach();
        $report = Report::create(['reporter_id' => User::factory()->create()->id, 'coach_id' => $coach->id, 'review_id' => $review->id, 'reason' => 'fake']);
        $this->assertSame(1, $coach->fresh()->review_count);

        $this->actingAs($this->admin(), 'sanctum');
        $this->postJson("/api/v1/admin/reports/{$report->id}/resolve", ['action' => 'hide_review'])->assertUnprocessable();
        $this->postJson("/api/v1/admin/reports/{$report->id}/resolve", ['action' => 'hide_review', 'note' => 'Not a real client.'])->assertOk();

        $this->assertSame('hidden', $review->fresh()->status);
        $this->assertSame(0, $coach->fresh()->review_count);
        $this->assertSame('resolved', $report->fresh()->status);
        $this->assertTrue(AdminAction::where('action', 'review.hide')->exists());
        $this->postJson("/api/v1/admin/reports/{$report->id}/dismiss")->assertStatus(409);

        $this->postJson("/api/v1/admin/reviews/{$review->id}/restore")->assertOk();
        $this->assertSame(1, $coach->fresh()->review_count);
    }

    public function test_suspending_a_coach_removes_the_public_profile(): void
    {
        $coach = Coach::factory()->create(['status' => 'approved']);
        $this->actingAs($this->admin(), 'sanctum');

        $this->postJson("/api/v1/admin/coaches/{$coach->id}/suspend", [])->assertUnprocessable();
        $this->postJson("/api/v1/admin/coaches/{$coach->id}/suspend", ['reason' => 'Verified complaint.'])->assertOk()->assertJsonPath('data.status', 'suspended');
        $this->getJson("/api/v1/coaches/{$coach->id}")->assertNotFound();
        $this->getJson('/api/v1/admin/overview')->assertJsonPath('data.suspendedCoaches', 1);

        $this->postJson("/api/v1/admin/coaches/{$coach->id}/reinstate")->assertOk();
        $this->getJson("/api/v1/coaches/{$coach->id}")->assertOk();
    }
}