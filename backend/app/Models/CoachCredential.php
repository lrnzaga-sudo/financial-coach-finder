<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CoachCredential extends Model
{
    public const VERIFIED = 'verified';

    protected $fillable = ['coach_id', 'type', 'label', 'status', 'verified_at'];

    protected $casts = ['verified_at' => 'datetime'];
}
