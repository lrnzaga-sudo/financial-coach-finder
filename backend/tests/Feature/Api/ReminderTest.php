<?php

namespace Tests\Feature\Api;

use App\Mail\BookingMail;
use App\Models\Booking;
use App\Models\Coach;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class ReminderTest extends TestCase
{
    use RefreshDatabase;

    private Coach $coach;
    private User $client;

    protected function setUp(): void
    {
        parent::setUp();
        // The app stores and compares times in UTC, so the test must not depend on the machine's time zone.
        date_default_timezone_set('UTC');
        $this->travelTo(Carbon::parse('2026-12-23 12:00:00', 'UTC'));
        Mail::fake();

        $this->coach = Coach::factory()->create(['status' => 'approved', 'email' => 'coach@example.com', 'hourly_rate' => 60]);
        $this->client = User::factory()->create(['email' => 'client@example.com']);
    }

    /** A booking that starts $minutes from now and was made $madeMinutesAgo minutes ago. */
    private function booking(int $minutes, int $madeMinutesAgo = 4320): Booking
    {
        $start = now()->addMinutes($minutes);
        $b = Booking::create([
            'coach_id' => $this->coach->id, 'client_id' => $this->client->id, 'starts_at' => $start, 'ends_at' => $start->copy()->addHour(),
            'duration_min' => 60, 'coach_timezone' => 'America/New_York', 'client_timezone' => 'Asia/Manila', 'price' => 60,
            'free_cancel_hours' => 24, 'late_refund_percent' => 0, 'active_slot' => Booking::slotKey($this->coach->id, $start->toImmutable()),
        ]);
        $b->forceFill(['created_at' => now()->subMinutes($madeMinutesAgo)])->save();

        return $b;
    }

    public function test_reminders_go_out_once_and_only_when_due(): void
    {
        $this->booking(23 * 60);          // 24-hour reminder is due
        $this->booking(30);               // 1-hour reminder is due, the 24-hour one is too late
        $this->booking(23 * 60 + 15, 30); // booked 30 minutes ago, already inside the 24-hour window: no reminder

        Artisan::call('bookings:send-reminders');
        Mail::assertSent(BookingMail::class, 4); // client and coach, twice

        Artisan::call('bookings:send-reminders');
        Mail::assertSent(BookingMail::class, 4); // nothing is sent twice
    }

    public function test_a_person_can_switch_email_reminders_off(): void
    {
        $this->booking(23 * 60);

        $this->actingAs($this->client, 'sanctum')->putJson('/api/v1/me/reminder-preferences', ['emailEnabled' => false])
            ->assertOk()->assertJsonPath('data.emailEnabled', false);

        Artisan::call('bookings:send-reminders');

        Mail::assertSent(BookingMail::class, fn ($m) => $m->hasTo('coach@example.com'));
        Mail::assertNotSent(BookingMail::class, fn ($m) => $m->hasTo('client@example.com'));
    }

    public function test_cancel_preview_and_in_app_reminders_follow_the_policy(): void
    {
        $soon = $this->booking(23 * 60);
        $later = $this->booking(72 * 60);
        $this->actingAs($this->client, 'sanctum');

        $this->getJson("/api/v1/me/bookings/{$soon->id}/cancel-preview")
            ->assertOk()->assertJsonPath('data.isFree', false)->assertJsonPath('data.refundPercent', 0);
        $this->getJson("/api/v1/me/bookings/{$later->id}/cancel-preview")
            ->assertOk()->assertJsonPath('data.isFree', true)->assertJsonPath('data.refundPercent', 100);

        $this->getJson('/api/v1/me/reminders')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.kind', '24h');

        $this->putJson('/api/v1/me/reminder-preferences', ['inAppEnabled' => false]);
        $this->getJson('/api/v1/me/reminders')->assertJsonCount(0, 'data');
    }
}