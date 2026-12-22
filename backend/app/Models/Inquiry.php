<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Inquiry extends Model
{
    protected $fillable = ['coach_id', 'user_id', 'name', 'email', 'message', 'status', 'emailed_at'];

    protected $hidden = ['email'];

    protected $casts = ['emailed_at' => 'datetime'];

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Coach::class);
    }
}