<?php

namespace App\Http\Resources;

use App\Services\PolicyService;
use App\Services\SlotGenerator;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Same shape as the booking objects the frontend already uses. */
class BookingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $iso = fn ($t) => $t ? SlotGenerator::iso(CarbonImmutable::instance($t)) : null;

        return [
            'id' => $this->id,
            'coachId' => $this->coach_id,
            'coachName' => $this->coach?->name,
            'coachPhoto' => $this->coach?->photo_url,
            'clientId' => $this->client_id,
            'clientName' => $this->client?->name,
            'startsAt' => $iso($this->starts_at),
            'endsAt' => $iso($this->ends_at),
            'durationMin' => $this->duration_min,
            'coachTimezone' => $this->coach_timezone,
            'clientTimezone' => $this->client_timezone,
            'note' => $this->note ?? '',
            'price' => $this->price,
            'policy' => [
                'freeCancelHours' => $this->free_cancel_hours,
                'lateRefundPercent' => $this->late_refund_percent,
                'summary' => PolicyService::summary($this->free_cancel_hours, $this->late_refund_percent),
            ],
            'status' => $this->status,
            'createdAt' => $this->created_at->toIso8601String(),
            'cancelledAt' => $this->cancelled_at?->toIso8601String(),
            'cancelledBy' => $this->cancelled_by,
            'cancelReason' => $this->cancel_reason ?? '',
            'refund' => $this->refund_status ? [
                'percent' => $this->refund_percent,
                'amount' => $this->refund_amount,
                'status' => $this->refund_status,
                'refundedAt' => $this->refunded_at?->toIso8601String(),
            ] : null,
        ];
    }
}   