<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Booking extends Model
{
    public const CONFIRMED = 'confirmed';
    public const CANCELLED = 'cancelled';

    protected $guarded = [];

    protected $casts = [
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
        'cancelled_at' => 'datetime',
        'refunded_at' => 'datetime',
        'price' => 'float',
        'refund_amount' => 'float',
    ];

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Coach::class);
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(User::class, 'client_id');
    }

    public static function slotKey(int $coachId, CarbonImmutable $start): string
    {
        return $coachId.'|'.$start->utc()->format('Y-m-d\TH:i');
    }

    /** [percent, amount] the client gets back. A coach cancellation is always a full refund. */
    public function refundOutcome(string $by, CarbonImmutable $now): array
    {
        if ($by === 'coach') {
            return [100, round($this->price, 2)];
        }

        $hoursLeft = $now->diffInMinutes($this->starts_at, false) / 60;
        $percent = $hoursLeft >= $this->free_cancel_hours ? 100 : $this->late_refund_percent;

        return [$percent, round($this->price * $percent / 100, 2)];
    }
}