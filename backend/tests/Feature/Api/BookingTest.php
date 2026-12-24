<?php

namespace Tests\Feature\Api;

use App\Models\Coach;
use App\Models\CoachAvailability;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BookingTest extends TestCase
{
    use RefreshDatabase;

    private Coach $coach;
    private User $coachUser;

    protected function setUp(): void
    {
        parent::setUp();
        // The app stores and compares times in UTC, so the test must not depend on the machine's time zone.
        date_default_timezone_set('UTC');
        $this->travelTo(Carbon::parse('2026-12-23 12:00:00', 'UTC')); // 07:00 in New York

        $this->coachUser = User::factory()->create();
        $this->coach = Coach::factory()->create(['status' => 'approved', 'email' => 'coach@example.com', 'hourly_rate' => 60]);
        $this->coach->user_id = $this->coachUser->id;
        $this->coach->save();

        $day = [['start' => '09:00', 'end' => '12:00']];
        CoachAvailability::create([
            'coach_id' => $this->coach->id, 'enabled' => true, 'timezone' => 'America/New_York', 'duration_min' => 60,
            'notice_hours' => 0, 'horizon_days' => 14, 'free_cancel_hours' => 24, 'late_refund_percent' => 0,
            'weekly' => ['0' => [], '1' => $day, '2' => $day, '3' => $day, '4' => $day, '5' => $day, '6' => []],
            'blocked_dates' => ['2026-12-24'],
        ]);
    }

    private function slots(): array
    {
        return $this->getJson("/api/v1/coaches/{$this->coach->id}/availability")->assertOk()->json('data.slots');
    }

    private function book(User $client, string $startsAt)
    {
        return $this->actingAs($client, 'sanctum')->postJson("/api/v1/coaches/{$this->coach->id}/bookings", ['startsAt' => $startsAt, 'clientTimezone' => 'Asia/Manila']);
    }

    public function test_slots_follow_the_coach_time_zone_and_blocked_dates(): void
    {
        $slots = $this->slots();

        // Today in New York: 09:00, 10:00 and 11:00 EST are 14:00, 15:00 and 16:00 UTC.
        $this->assertSame('2026-12-23T14:00:00.000Z', $slots[0]['startsAt']);
        $this->assertSame('2026-12-23T16:00:00.000Z', $slots[2]['startsAt']);
        // The blocked date is skipped: next slot is Friday the 25th.
        $this->assertSame('2026-12-25T14:00:00.000Z', $slots[3]['startsAt']);
    }

    public function test_booking_blocks_the_slot_and_cancelling_frees_it(): void
    {
        $first = $this->slots()[0]['startsAt'];
        $one = User::factory()->create();
        $two = User::factory()->create();

        $this->book($one, $first)->assertCreated()->assertJsonPath('data.price', 60)->assertJsonPath('data.clientTimezone', 'Asia/Manila');
        $this->assertNotContains($first, array_column($this->slots(), 'startsAt'));
        $this->book($two, $first)->assertUnprocessable();

        $id = $this->actingAs($one, 'sanctum')->getJson('/api/v1/me/bookings')->json('data.0.id');
        $this->postJson("/api/v1/me/bookings/{$id}/cancel")->assertOk()->assertJsonPath('data.status', 'cancelled');
        $this->assertContains($first, array_column($this->slots(), 'startsAt'));
        $this->book($two, $first)->assertCreated();
    }

    public function test_refunds_follow_the_cancellation_policy(): void
    {
        $slots = $this->slots();
        $client = User::factory()->create();

        // Session in about 2 hours, inside the 24-hour free window: client gets nothing back.
        $late = $this->book($client, $slots[0]['startsAt'])->json('data.id');
        $this->postJson("/api/v1/me/bookings/{$late}/cancel")->assertJsonPath('data.refund.percent', 0)->assertJsonPath('data.refund.status', 'none');

        // A coach cancellation is always a full refund, and the coach marks it as sent.
        $next = $this->book($client, $slots[1]['startsAt'])->json('data.id');
        $this->actingAs($this->coachUser, 'sanctum');
        $this->postJson("/api/v1/coach/bookings/{$next}/cancel", ['reason' => 'x'])->assertUnprocessable();
        $this->postJson("/api/v1/coach/bookings/{$next}/cancel", ['reason' => 'I am unwell.'])
            ->assertOk()->assertJsonPath('data.refund.percent', 100)->assertJsonPath('data.refund.status', 'owed');
        $this->postJson("/api/v1/coach/bookings/{$next}/refunded")->assertOk()->assertJsonPath('data.refund.status', 'refunded');
    }

    public function test_only_the_linked_coach_can_edit_hours_and_input_is_validated(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum')->getJson('/api/v1/coach/availability')->assertForbidden();

        $rules = [
            'enabled' => true, 'timezone' => 'Europe/London', 'durationMin' => 60, 'noticeHours' => 12, 'horizonDays' => 21,
            'weekly' => ['1' => [['start' => '09:00', 'end' => '12:00'], ['start' => '11:00', 'end' => '14:00']]],
            'blockedDates' => [], 'policy' => ['freeCancelHours' => 24, 'lateRefundPercent' => 0],
        ];
        $this->actingAs($this->coachUser, 'sanctum');
        $this->putJson('/api/v1/coach/availability', $rules)->assertUnprocessable()->assertJsonValidationErrors('weekly.1');

        $rules['weekly']['1'][1]['start'] = '12:00';
        $this->putJson('/api/v1/coach/availability', $rules)->assertOk()->assertJsonPath('data.timezone', 'Europe/London');
    }
}