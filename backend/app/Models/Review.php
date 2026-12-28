<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Review extends Model
{
    public const PUBLISHED = 'published';

    public const HIDDEN = 'hidden';

    protected $fillable = [
        'coach_id', 'user_id', 'inquiry_id', 'rating', 'body', 'status',
        'moderation_reason', 'moderated_by', 'moderated_at', 'booking_id',
    ];

    protected $casts = ['rating' => 'integer', 'moderated_at' => 'datetime'];

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Coach::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Only a client with a completed session (confirmed booking that has ended) may rate. */
    public static function eligibility(int $userId, int $coachId): array
    {
        $existing = static::where(['user_id' => $userId, 'coach_id' => $coachId])->first();
        $bookings = Booking::where(['client_id' => $userId, 'coach_id' => $coachId, 'status' => Booking::CONFIRMED]);

        $done = (clone $bookings)->where('ends_at', '<=', now())->oldest('ends_at')->first();
        if ($done) {
            return ['canReview' => true, 'reason' => null, 'bookingId' => $done->id, 'existing' => $existing];
        }

        $next = $bookings->oldest('ends_at')->first();

        return [
            'canReview' => false,
            'reason' => $next ? 'not_completed' : 'no_session',
            'bookingId' => null,
            'existing' => $existing,
            'eligibleAt' => $next?->ends_at,
        ];
    }

    /** Recalculates the rating and count shown on the coach's cards. */
    public static function syncCoach(int $coachId): void
    {
        $published = static::where(['coach_id' => $coachId, 'status' => self::PUBLISHED]);

        Coach::whereKey($coachId)->first()?->update([
            'rating' => round((float) $published->avg('rating'), 1),
            'review_count' => $published->count(),
        ]);
    }
}