<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ReminderPreference extends Model
{
    protected $fillable = ['user_id', 'email_enabled', 'in_app_enabled', 'browser_enabled', 'remind_24h', 'remind_1h'];

    protected $casts = [
        'email_enabled' => 'boolean',
        'in_app_enabled' => 'boolean',
        'browser_enabled' => 'boolean',
        'remind_24h' => 'boolean',
        'remind_1h' => 'boolean',
    ];

    public const DEFAULTS = ['email_enabled' => true, 'in_app_enabled' => true, 'browser_enabled' => false, 'remind_24h' => true, 'remind_1h' => true];

    /** Saved choices, or the defaults when the user never changed anything. */
    public static function forUser(?int $userId): static
    {
        return $userId ? static::firstOrNew(['user_id' => $userId], self::DEFAULTS) : new static(self::DEFAULTS);
    }

    public function wants(string $kind): bool
    {
        return $kind === '24h' ? $this->remind_24h : $this->remind_1h;
    }

    public function toApi(): array
    {
        return [
            'emailEnabled' => $this->email_enabled,
            'inAppEnabled' => $this->in_app_enabled,
            'browserEnabled' => $this->browser_enabled,
            'remind24h' => $this->remind_24h,
            'remind1h' => $this->remind_1h,
        ];
    }
}