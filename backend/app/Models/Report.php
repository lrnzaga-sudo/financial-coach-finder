<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Report extends Model
{
    public const REASONS = ['inappropriate', 'fake', 'misleading', 'harassment', 'spam', 'other'];

    protected $fillable = ['reporter_id', 'coach_id', 'review_id', 'reason', 'details', 'status'];

    protected $casts = ['handled_at' => 'datetime'];

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Coach::class);
    }

    public function review(): BelongsTo
    {
        return $this->belongsTo(Review::class);
    }

    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reporter_id');
    }
}