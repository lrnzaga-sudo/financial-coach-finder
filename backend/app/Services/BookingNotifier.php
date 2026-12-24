<?php

namespace App\Services;

use App\Mail\BookingMail;
use App\Models\Booking;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

/** Emails about bookings. A mail failure is logged and never blocks the booking itself. */
class BookingNotifier
{
    public static function confirmed(Booking $b): void
    {
        $b->loadMissing('coach', 'client');
        $money = self::money($b->price);

        self::send($b->client?->email, 'Your session is booked', [
            "Your {$b->duration_min}-minute session with {$b->coach->name} is confirmed.",
            'When: '.self::when($b, $b->client_timezone),
            "Price: {$money}. Payment is arranged directly with your coach.",
            "Free cancellation up to {$b->free_cancel_hours} hours before the session.",
        ]);
        self::send($b->coach->email, 'New booking', [
            "{$b->client?->name} booked a {$b->duration_min}-minute session.",
            'When: '.self::when($b, $b->coach_timezone),
            $b->note ? "Note from the client: {$b->note}" : 'No note from the client.',
        ]);
    }

    public static function cancelled(Booking $b): void
    {
        $b->loadMissing('coach', 'client');
        $who = $b->cancelled_by === 'coach' ? $b->coach->name : $b->client?->name;
        $refund = $b->refund_status === 'owed'
            ? 'Refund owed to the client: '.self::money($b->refund_amount)." ({$b->refund_percent}%)."
            : 'No refund applies.';

        self::send($b->client?->email, 'Your session was cancelled', [
            "The session on ".self::when($b, $b->client_timezone)." was cancelled by {$who}.",
            $b->cancel_reason ? "Reason: {$b->cancel_reason}" : '',
            $refund.' Your coach arranges refunds directly.',
        ]);
        self::send($b->coach->email, 'A session was cancelled', [
            "The session on ".self::when($b, $b->coach_timezone)." was cancelled by {$who}.",
            $b->cancel_reason ? "Reason: {$b->cancel_reason}" : '',
            $refund,
        ]);
    }

    private static function when(Booking $b, string $tz): string
    {
        return $b->starts_at->copy()->setTimezone($tz)->format('D, M j, Y g:i A T')." ({$tz})";
    }

    private static function money(float $n): string
    {
        return '$'.(floor($n) == $n ? (int) $n : number_format($n, 2));
    }

    private static function send(?string $to, string $heading, array $lines): void
    {
        if (! $to) {
            return;
        }
        try {
            Mail::to($to)->send(new BookingMail($heading, array_values(array_filter($lines))));
        } catch (Throwable $e) {
            Log::error('Booking email failed', ['to' => $to, 'error' => $e->getMessage()]);
        }
    }
}