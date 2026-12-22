<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Language extends Model
{
    protected $fillable = ['name'];

    public function coaches(): BelongsToMany
    {
        return $this->belongsToMany(Coach::class, 'coach_language');
    }

    /** Ids for these names, creating any that don't exist yet. */
    public static function idsFor(array $names): array
    {
        return collect($names)
            ->map(fn ($name) => trim((string) $name))
            ->filter()
            ->unique()
            ->map(fn (string $name) => static::firstOrCreate(['name' => $name])->id)
            ->values()
            ->all();
    }
}