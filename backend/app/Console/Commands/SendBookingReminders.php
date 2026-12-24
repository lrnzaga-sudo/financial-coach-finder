<?php

namespace App\Console\Commands;

use App\Models\Booking;
use App\Models\BookingReminder;
use App\Models\ReminderPreference;
use App\Services\BookingNotifier;
use Carbon\CarbonImmutable;
use Illuminate\Console\Command;
use Illuminate\Database\UniqueConstraintViolationException;

class SendBookingReminders extends Command
{
    protected $signature = 'bookings:send-reminders';

    protected $description = 'Email 24-hour and 1-hour session reminders (run every few minutes by the scheduler)';

    /** kind => [minutes before the session it is due, minutes before which it is too late to be useful] */
    private const KINDS = ['24h' => [1440, 120], '1h' => [60, 0]];

    public function handle(): int
    {
        $now = now('UTC')->toImmutable();
        $sent = 0;

        foreach (self::KINDS as $kind => [$lead, $cutoff]) {
            $due = 0;
            $emails = 0;
            Booking::with('coach.user', 'client')
                ->where('status', Booking::CONFIRMED)
                ->where('starts_at', '>', $now->addMinutes($cutoff))
                ->where('starts_at', '<=', $now->addMinutes($lead))
                ->chunkById(100, function ($bookings) use ($kind, $lead, &$sent, &$due, &$emails) {
                    foreach ($bookings as $booking) {
                        $due++;
                        // Booked inside the window: the person already knows the time.
                        if ($booking->created_at->gt($booking->starts_at->copy()->subMinutes($lead))) {
                            continue;
                        }
                        $emails += $this->remind($booking, $kind);
                    }
                });
            $sent += $emails;
            $this->line("{$kind}: {$due} sessions in the window, {$emails} emails sent");
        }

        $this->info("Reminders sent: {$sent}");

        return self::SUCCESS;
    }

    private function remind(Booking $b, string $kind): int
    {
        $people = [
            ['key' => 'client:'.$b->client_id, 'role' => 'client', 'email' => $b->client?->email, 'user' => $b->client_id],
            ['key' => 'coach:'.$b->coach_id, 'role' => 'coach', 'email' => $b->coach->email, 'user' => $b->coach->user_id],
        ];
        $count = 0;

        foreach ($people as $p) {
            $prefs = ReminderPreference::forUser($p['user']);
            if (! $p['email'] || ! $prefs->email_enabled || ! $prefs->wants($kind)) {
                $this->line("  {$p['key']}: skipped (email: ".($p['email'] ?: 'none').', email on: '.var_export($prefs->email_enabled, true).", wants {$kind}: ".var_export($prefs->wants($kind), true).')');
                continue;
            }

            // The unique row is the lock: a second scheduler run cannot send the same reminder again.
            try {
                $log = BookingReminder::create(['booking_id' => $b->id, 'recipient' => $p['key'], 'kind' => $kind, 'sent_at' => now()]);
            } catch (UniqueConstraintViolationException $e) {
                $this->line("  {$p['key']}: not sent, already logged: ".substr($e->getMessage(), 0, 200));
                continue;
            }

            if (BookingNotifier::reminder($b, $kind, $p['role'], $p['email'])) {
                $count++;
            } else {
                $this->warn("  {$p['key']}: send failed: ".BookingNotifier::$lastError);
                $log->delete(); // sending failed, so try again on the next run
            }
        }

        return $count;
    }
}