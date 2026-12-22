<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CoachCredential extends Model
{
    public const PENDING = 'pending';
    public const VERIFIED = 'verified';
    public const REJECTED = 'rejected';

    protected $fillable = [
        'coach_id', 'type', 'label', 'status', 'verified_at', 'certificate_number', 'issuing_body',
        'expires_on', 'decision_reason', 'reviewed_by', 'reviewed_at',
    ];

    protected $hidden = ['certificate_number'];

    protected $casts = [
        'verified_at' => 'datetime',
        'reviewed_at' => 'datetime',
        'expires_on' => 'date',
    ];

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Coach::class);
    }
}