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
        'moderation_reason', 'moderated_by', 'moderated_at',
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

    /**
     * Can this client review this coach? Verified means a sent inquiry that is old enough.
     * Bookings can be added here as a second qualifying contact once they exist.
     */
    public static function eligibility(int $userId, int $coachId): array
    {
        $existing = static::where(['user_id' => $userId, 'coach_id' => $coachId])->first();
        if ($existing) {
            return ['canReview' => true, 'reason' => null, 'inquiryId' => $existing->inquiry_id, 'existing' => $existing];
        }

        $inquiry = Inquiry::where(['user_id' => $userId, 'coach_id' => $coachId, 'status' => 'sent'])->oldest()->first();
        if (! $inquiry) {
            return ['canReview' => false, 'reason' => 'no_contact', 'inquiryId' => null, 'existing' => null];
        }

        $eligibleAt = $inquiry->created_at->copy()->addHours(config('reviews.min_hours_after_contact'));
        if (now()->lt($eligibleAt)) {
            return ['canReview' => false, 'reason' => 'too_soon', 'inquiryId' => null, 'existing' => null, 'eligibleAt' => $eligibleAt];
        }

        return ['canReview' => true, 'reason' => null, 'inquiryId' => $inquiry->id, 'existing' => null];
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