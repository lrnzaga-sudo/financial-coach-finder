<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Conversation extends Model
{
    protected $guarded = [];

    protected $casts = [
        'last_message_at' => 'datetime',
        'client_read_id' => 'integer',
        'coach_read_id' => 'integer',
    ];

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Coach::class);
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(User::class, 'client_id');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class);
    }

    /** "client", "coach" or null when the user is not part of this chat. */
    public function roleOf(User $user): ?string
    {
        if ((int) $this->client_id === $user->id) {
            return 'client';
        }

        return (int) $this->coach?->user_id === $user->id ? 'coach' : null;
    }
}
