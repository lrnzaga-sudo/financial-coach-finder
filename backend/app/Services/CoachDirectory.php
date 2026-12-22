<?php

namespace App\Services;

use App\Models\Coach;
use App\Models\Language;
use App\Models\Specialty;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Cache;

class CoachDirectory
{
    public const FILTERS_CACHE_KEY = 'directory:filters:v1';
    public const PINNED_SLOTS = 3;
    private const FILTERS_TTL = 300;

    /**
     * $f is the normalized array from IndexCoachesRequest::filters().
     * Within one filter (several specialties) the match is OR. Across filters it is AND.
     */
    public function paginate(array $f): LengthAwarePaginator
    {
        $query = $this->filtered($f)->with(['specialties', 'languages']);

        if ($f['sort'] === 'price-asc') {
            $query->orderBy('coaches.hourly_rate')->orderByDesc('coaches.rating')->orderBy('coaches.id');
        } elseif ($f['sort'] === 'price-desc') {
            $query->orderByDesc('coaches.hourly_rate')->orderByDesc('coaches.rating')->orderBy('coaches.id');
        } else {
            // Default sort only: paying Featured coaches that match the filters go first.
            $this->pinFeatured($query);
            $query->orderByDesc('coaches.rating')->orderByDesc('coaches.review_count')->orderBy('coaches.id');
        }

        return $query->paginate($f['per_page'], ['*'], 'page', $f['page']);
    }

    public function filtered(array $f): Builder
    {
        $query = Coach::query()->approved();

        if ($f['q'] !== '') {
            $like = $this->like($f['q']);
            $query->where(function (Builder $w) use ($like) {
                foreach (['name', 'credentials', 'city', 'bio'] as $column) {
                    $w->orWhereRaw("LOWER(coaches.{$column}) LIKE ? ESCAPE '!'", [$like]);
                }
                $w->orWhereHas('specialties', function (Builder $s) use ($like) {
                    $s->whereRaw("LOWER(specialties.name) LIKE ? ESCAPE '!'", [$like]);
                });
            });
        }

        if ($f['specialties']) {
            $query->whereHas('specialties', fn (Builder $s) => $s->whereIn('specialties.name', $f['specialties']));
        }

        if ($f['languages']) {
            $query->whereHas('languages', fn (Builder $l) => $l->whereIn('languages.name', $f['languages']));
        }

        if ($f['type'] === 'remote') {
            $query->where('coaches.offers_remote', true);
        } elseif ($f['type'] === 'in-person') {
            $query->where('coaches.offers_in_person', true);
        }

        if ($f['min'] !== null) {
            $query->where('coaches.hourly_rate', '>=', $f['min']);
        }
        if ($f['max'] !== null) {
            $query->where('coaches.hourly_rate', '<=', $f['max']);
        }

        // Location matches the city. Remote-only searches ignore it, and an "any" search also
        // keeps coaches who work remotely, since they can serve you from anywhere.
        if ($f['location'] !== '' && $f['type'] !== 'remote') {
            $like = $this->like($f['location']);
            $query->where(function (Builder $w) use ($like, $f) {
                $w->whereRaw("LOWER(coaches.city) LIKE ? ESCAPE '!'", [$like]);
                if ($f['type'] === null) {
                    $w->orWhere('coaches.offers_remote', true);
                }
            });
        }

        return $query;
    }

    /** Everything the filter sheet needs: choices with counts, price range and cities. */
    public function filterOptions(): array
    {
        return Cache::remember(self::FILTERS_CACHE_KEY, self::FILTERS_TTL, function () {
            $approved = fn ($q) => $q->approved();

            $named = fn ($model) => $model::query()
                ->whereHas('coaches', $approved)
                ->withCount(['coaches' => $approved])
                ->orderBy('name')
                ->get()
                ->map(fn ($row) => ['name' => $row->name, 'count' => $row->coaches_count])
                ->values()
                ->all();

            return [
                'specialties' => $named(Specialty::class),
                'languages' => $named(Language::class),
                'sessionTypes' => [
                    'remote' => Coach::query()->approved()->where('offers_remote', true)->count(),
                    'inPerson' => Coach::query()->approved()->where('offers_in_person', true)->count(),
                ],
                'price' => [
                    'min' => (int) Coach::query()->approved()->min('hourly_rate'),
                    'max' => (int) Coach::query()->approved()->max('hourly_rate'),
                ],
                'cities' => Coach::query()->approved()->distinct()->orderBy('city')->pluck('city')->all(),
            ];
        });
    }

    /** Up to PINNED_SLOTS featured coaches among the results, rotated daily. */
    private function pinFeatured(Builder $query): void
    {
        $today = now()->toDateString();

        $ids = (clone $query)->featured()->pluck('coaches.id')
            ->sortBy(fn ($id) => crc32($today.':'.$id))
            ->take(self::PINNED_SLOTS)
            ->values();

        if ($ids->isEmpty()) {
            return;
        }

        $placeholders = $ids->map(fn () => '?')->implode(',');
        $query->orderByRaw("CASE WHEN coaches.id IN ({$placeholders}) THEN 0 ELSE 1 END", $ids->all());
    }

    /** Lowercased LIKE pattern. "!" is the escape character, so user input can't act as a wildcard. */
    private function like(string $text): string
    {
        return '%'.str_replace(['!', '%', '_'], ['!!', '!%', '!_'], mb_strtolower($text)).'%';
    }
}