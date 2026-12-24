<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BookingReminder extends Model
{
    public $timestamps = false;

    protected $fillable = ['booking_id', 'recipient', 'kind', 'sent_at'];

    protected $casts = ['sent_at' => 'datetime'];
}