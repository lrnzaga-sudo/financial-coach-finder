<?php

namespace App\Services;

use App\Models\{Booking, Inquiry, Message, Review};
use Illuminate\Support\Facades\DB;
use Throwable;

class NotificationHooks
{
    public static function register(): void
    {
        Message::created(fn ($m) => self::safely(function () use ($m) {
            $c = $m->conversation;
            $toCoach = $m->sender_role === 'client';
            self::push($toCoach ? $c->coach->user_id : $c->client_id, 'message',
                'New message from '.($toCoach ? $c->client->name : $c->coach->name),
                $toCoach ? '/coach' : "/messages/{$c->id}");
        }));

        Booking::created(fn ($b) => self::safely(fn () => self::booking($b, 'New booking')));

        Booking::updated(fn ($b) => self::safely(function () use ($b) {
            if ($b->wasChanged('status') && $b->status === Booking::CANCELLED) {
                self::booking($b, 'Booking cancelled');
            }
        }));

        Inquiry::created(fn ($i) => self::safely(fn () => self::push(
            $i->coach->user_id, 'inquiry', "New inquiry from {$i->name}", '/coach'
        )));

        Review::created(fn ($r) => self::safely(fn () => self::push(
            $r->coach->user_id, 'review', 'You have a new review', "/coaches/{$r->coach_id}"
        )));
    }

    /** Tells both sides, except whoever did it. Times are in each person's zone. */
    private static function booking(Booking $b, string $what): void
    {
        $sides = [
            [$b->client_id, $b->client_timezone, '/bookings'],
            [$b->coach->user_id, $b->coach_timezone, '/coach'],
        ];
        foreach ($sides as [$userId, $zone, $link]) {
            if ((int) $userId !== (int) auth()->id()) {
                $when = $b->starts_at->copy()->setTimezone($zone)->format('M j, g:i A');
                self::push($userId, 'booking', "{$what}: {$when}", $link);
            }
        }
    }

    /** A repeat of an unread notification moves it to the top instead of adding another. */
    private static function push(?int $userId, string $type, string $title, string $link): void
    {
        if (! $userId) {
            return;
        }
        $key = ['user_id' => $userId, 'type' => $type, 'title' => $title, 'link' => $link, 'read_at' => null];
        if (! DB::table('user_notifications')->where($key)->update(['updated_at' => now()])) {
            DB::table('user_notifications')->insert($key + ['created_at' => now(), 'updated_at' => now()]);
        }
    }

    /** A notification problem must never break a booking or message. */
    private static function safely(callable $work): void
    {
        try {
            $work();
        } catch (Throwable $e) {
            report($e);
        }
    }
}