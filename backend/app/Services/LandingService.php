<?php

namespace App\Services;

use App\Http\Resources\CoachCardResource;
use App\Models\Coach;
use App\Models\Language;
use App\Models\Specialty;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class LandingService
{
    public const CACHE_KEY = 'landing:payload:v1';

    /** Everything the landing page needs, in one cached payload. */
    public function payload(): array
    {
        return Cache::remember(
            self::CACHE_KEY,
            (int) config('landing.cache_seconds', 300),
            fn () => $this->build()
        );
    }

    private function build(): array
    {
        return [
            'hero' => config('landing.hero'),
            'valueProps' => config('landing.value_props'),
            'stats' => $this->stats(),
            'steps' => config('landing.steps'),
            'topics' => config('landing.topics'),
            'featuredCoaches' => $this->featuredCoaches(),
            'closingCta' => config('landing.closing_cta'),
            'disclaimer' => config('landing.disclaimer'),
            'generatedAt' => now()->toIso8601String(),
        ];
    }

    /** Numbers that back up the value proposition. Computed, never typed in. */
    private function stats(): array
    {
        $approved = fn ($query) => $query->approved();

        return [
            'coaches' => Coach::query()->approved()->count(),
            'startingRate' => (int) Coach::query()->approved()->min('hourly_rate'),
            'specialties' => Specialty::query()->whereHas('coaches', $approved)->count(),
            'languages' => Language::query()->whereHas('coaches', $approved)->count(),
        ];
    }

    /**
     * Paying Featured coaches first (capped, rotated daily so each gets a turn),
     * then the best-rated coaches fill the remaining slots.
     */
    private function featuredCoaches(): array
    {
        $limit = max(1, (int) config('landing.featured_limit', 3));
        $today = now()->toDateString();

        $pinned = Coach::query()->approved()->featured()->with(['specialties', 'languages'])->get()
            ->sortBy(fn (Coach $c) => crc32($today.':'.$c->id))
            ->take($limit)
            ->values();

        $remaining = $limit - $pinned->count();

        $rest = $remaining > 0
            ? Coach::query()->approved()
                ->with(['specialties', 'languages'])
                ->whereNotIn('coaches.id', $pinned->pluck('id'))
                ->orderByDesc('rating')
                ->orderByDesc('review_count')
                ->orderBy('coaches.id')
                ->limit($remaining)
                ->get()
            : collect();

        return CoachCardResource::collection($pinned->concat($rest)->values())
            ->resolve(Request::create('/'));
    }
}