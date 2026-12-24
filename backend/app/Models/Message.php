<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Message extends Model
{
    public const UPDATED_AT = null;

    protected $guarded = [];

    protected $casts = ['created_at' => 'datetime'];

    public function conversation(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }

    /** Same field names as the frontend's message objects. */
    public function toApi(): array
    {
        return [
            'id' => $this->id,
            'conversationId' => (int) $this->conversation_id,
            'seq' => $this->id,
            'senderRole' => $this->sender_role,
            'text' => $this->body,
            'createdAt' => $this->created_at->toIso8601String(),
        ];
    }
}
