<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Coach;
use App\Services\PolicyService;
use App\Services\SlotGenerator;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;

class AvailabilityController extends Controller
{
    /** Public: booking rules and open slots (UTC instants) for one coach. */
    public function show(int $id): JsonResponse
    {
        $coach = Coach::approved()->with('availability')->findOrFail($id);
        $rules = $coach->availability;

        if (! $rules || ! $rules->enabled) {
            return response()->json(['data' => ['enabled' => false, 'slots' => []]]);
        }

        $now = now('UTC')->toImmutable();
        $booked = Booking::where(['coach_id' => $coach->id, 'status' => Booking::CONFIRMED])
            ->where('ends_at', '>', $now)
            ->get(['starts_at', 'ends_at'])
            ->map(fn ($b) => [CarbonImmutable::instance($b->starts_at), CarbonImmutable::instance($b->ends_at)])
            ->all();

        return response()->json(['data' => [
            'enabled' => true,
            'coachTimezone' => $rules->timezone,
            'durationMin' => $rules->duration_min,
            'horizonDays' => $rules->horizon_days,
            'noticeHours' => $rules->notice_hours,
            'price' => round($coach->hourly_rate * $rules->duration_min / 60, 2),
            'policy' => [
                'freeCancelHours' => $rules->free_cancel_hours,
                'lateRefundPercent' => $rules->late_refund_percent,
                'summary' => PolicyService::summary($rules->free_cancel_hours, $rules->late_refund_percent),
            ],
            'slots' => array_map(fn ($s) => [
                'startsAt' => SlotGenerator::iso($s['start']),
                'endsAt' => SlotGenerator::iso($s['end']),
            ], SlotGenerator::generate($rules, $booked, $now)),
        ]]);
    }
}