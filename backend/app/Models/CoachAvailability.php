<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CoachAvailability extends Model
{
    public const DURATIONS = [30, 45, 60, 90];
    public const FREE_CANCEL_OPTIONS = [0, 2, 6, 12, 24, 48, 72];
    public const LATE_REFUND_OPTIONS = [0, 25, 50];

    protected $guarded = [];

    protected $casts = [
        'enabled' => 'boolean',
        'weekly' => 'array',
        'blocked_dates' => 'array',
        'duration_min' => 'integer',
        'notice_hours' => 'integer',
        'horizon_days' => 'integer',
        'free_cancel_hours' => 'integer',
        'late_refund_percent' => 'integer',
    ];

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Coach::class);
    }

    /** The same shape the frontend uses for availability rules. */
    public function toRules(): array
    {
        $weekly = [];
        foreach (range(0, 6) as $day) {
            $weekly[(string) $day] = array_values($this->weekly[$day] ?? $this->weekly[(string) $day] ?? []);
        }

        return [
            'enabled' => $this->enabled,
            'timezone' => $this->timezone,
            'durationMin' => $this->duration_min,
            'noticeHours' => $this->notice_hours,
            'horizonDays' => $this->horizon_days,
            'weekly' => (object) $weekly,
            'blockedDates' => array_values($this->blocked_dates ?? []),
            'policy' => ['freeCancelHours' => $this->free_cancel_hours, 'lateRefundPercent' => $this->late_refund_percent],
        ];
    }
}