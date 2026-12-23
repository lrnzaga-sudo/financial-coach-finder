<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Audit trail of admin decisions. */
class AdminAction extends Model
{
    public $timestamps = false;

    protected $fillable = ['admin_id', 'action', 'subject_type', 'subject_id', 'note', 'created_at'];

    protected $casts = ['created_at' => 'datetime'];

    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id');
    }

    public static function record(User $admin, string $action, string $type, int $id, ?string $note = null): void
    {
        static::create(['admin_id' => $admin->id, 'action' => $action, 'subject_type' => $type, 'subject_id' => $id, 'note' => $note, 'created_at' => now()]);
    }
}