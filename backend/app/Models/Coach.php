<?php

namespace App\Models;

use App\Services\CoachDirectory;
use App\Services\LandingService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Facades\Cache;

class Coach extends Model
{
    use HasFactory;

    public const STATUS_PENDING = 'pending';
    public const STATUS_APPROVED = 'approved';
    public const STATUS_SUSPENDED = 'suspended';

    public const TIER_FREE = 'free';
    public const TIER_PRO = 'pro';
    public const TIER_FEATURED = 'featured';

    protected $fillable = [
        'name', 'email', 'photo_url', 'credentials', 'city', 'hourly_rate', 'rating', 'review_count',
        'reply_time', 'bio', 'offers_remote', 'offers_in_person',
        'status', 'subscription_tier', 'featured_until',
    ];

    /** Contact details never leave the server. */
    protected $hidden = ['email'];

    protected $casts = [
        'rating' => 'float',
        'hourly_rate' => 'integer',
        'review_count' => 'integer',
        'offers_remote' => 'boolean',
        'offers_in_person' => 'boolean',
        'featured_until' => 'datetime',
        'suspended_at' => 'datetime',
    ];

    protected static function booted(): void
    {
        static::saved(fn () => static::flushCaches());
        static::deleted(fn () => static::flushCaches());
    }

    /** Public pages cache what they show. Call this after changing a coach's tags. */
    public static function flushCaches(): void
    {
        Cache::forget(LandingService::CACHE_KEY);
        Cache::forget(CoachDirectory::FILTERS_CACHE_KEY);
    }

    public function specialties(): BelongsToMany
    {
        return $this->belongsToMany(Specialty::class, 'coach_specialty');
    }

    public function languages(): BelongsToMany
    {
        return $this->belongsToMany(Language::class, 'coach_language');
    }

    public function inquiries(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Inquiry::class);
    }

    public function user(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function availability(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(CoachAvailability::class);
    }

    public function bookings(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Booking::class);
    }

    public function verifiedCredentials(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(CoachCredential::class)
            ->where('status', CoachCredential::VERIFIED)
            ->where(fn ($q) => $q->whereNull('expires_on')->orWhereDate('expires_on', '>=', now()))
            ->orderBy('label');
    }

    /** Replaces this coach's specialties and languages by name. */
    public function setTaxonomy(array $specialties, array $languages): void
    {
        $this->specialties()->sync(Specialty::idsFor($specialties));
        $this->languages()->sync(Language::idsFor($languages));
        static::flushCaches();
    }

    public function scopeApproved(Builder $query): Builder
    {
        return $query->where('coaches.status', self::STATUS_APPROVED);
    }

    /** Coaches whose Featured plan is currently active. */
    public function scopeFeatured(Builder $query): Builder
    {
        return $query->where('coaches.subscription_tier', self::TIER_FEATURED)
            ->where(function (Builder $q) {
                $q->whereNull('coaches.featured_until')->orWhere('coaches.featured_until', '>', now());
            });
    }

    public function getIsFeaturedAttribute(): bool
    {
        return $this->subscription_tier === self::TIER_FEATURED
            && ($this->featured_until === null || $this->featured_until->isFuture());
    }

    /** ["remote", "in-person"], built from the two flags. */
    public function getSessionTypesAttribute(): array
    {
        return array_values(array_filter([
            $this->offers_remote ? 'remote' : null,
            $this->offers_in_person ? 'in-person' : null,
        ]));
    }
}