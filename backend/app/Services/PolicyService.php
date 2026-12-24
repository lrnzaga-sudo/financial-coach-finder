<?php

namespace App\Services;

/** Plain-language wording for a coach's cancellation and refund policy. */
class PolicyService
{
    public static function summary(int $freeCancelHours, int $lateRefundPercent): string
    {
        $free = $freeCancelHours === 0
            ? 'Free cancellation until the session starts.'
            : "Free cancellation up to {$freeCancelHours} hours before the session.";

        $late = $freeCancelHours === 0 ? '' : ($lateRefundPercent === 0
            ? ' No refund for later cancellations.'
            : " {$lateRefundPercent}% refund for later cancellations.");

        return $free.$late.' If your coach cancels, you get a full refund.';
    }
}