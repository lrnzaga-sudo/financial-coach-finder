<?php

namespace App\Services;

use App\Models\AdminAction;
use App\Models\Coach;
use App\Models\Review;
use App\Models\User;

/** Admin moderation steps shared by the review, coach and report endpoints. */
class Moderation
{
    public static function hideReview(Review $review, User $admin, string $reason): void
    {
        $review->update(['status' => Review::HIDDEN, 'moderation_reason' => $reason, 'moderated_by' => $admin->id, 'moderated_at' => now()]);
        Review::syncCoach($review->coach_id);
        AdminAction::record($admin, 'review.hide', 'review', $review->id, $reason);
    }

    public static function restoreReview(Review $review, User $admin): void
    {
        $review->update(['status' => Review::PUBLISHED, 'moderation_reason' => null, 'moderated_by' => $admin->id, 'moderated_at' => now()]);
        Review::syncCoach($review->coach_id);
        AdminAction::record($admin, 'review.restore', 'review', $review->id);
    }

    /** A suspended coach disappears from the directory, profile and search at once. */
    public static function suspendCoach(Coach $coach, User $admin, string $reason): void
    {
        $coach->status = 'suspended';
        $coach->suspension_reason = $reason;
        $coach->suspended_at = now();
        $coach->save();
        AdminAction::record($admin, 'coach.suspend', 'coach', $coach->id, $reason);
    }

    public static function reinstateCoach(Coach $coach, User $admin): void
    {
        $coach->status = Coach::STATUS_APPROVED;
        $coach->suspension_reason = null;
        $coach->suspended_at = null;
        $coach->save();
        AdminAction::record($admin, 'coach.reinstate', 'coach', $coach->id);
    }
}