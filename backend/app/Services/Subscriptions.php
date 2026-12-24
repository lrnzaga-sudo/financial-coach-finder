<?php

namespace App\Services;

use App\Models\Coach;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class Subscriptions
{
    private const RANK = ['free' => 0, 'pro' => 1, 'featured' => 2];

    /** Applies due renewals, downgrades and cancellations. Returns the live row, or null on Free. */
    public function settle(Coach $coach): ?object
    {
        $s = DB::table('subscriptions')->where('coach_id', $coach->id)->first();
        if (! $s) {
            return null;
        }

        $changed = false;
        while (($end = $this->end($s))->lte(now())) {
            if ($s->cancel_at_period_end) {
                DB::table('subscriptions')->where('id', $s->id)->delete();
                $this->sync($coach, null);

                return null;
            }
            $s->tier = $s->pending_tier ?? $s->tier;
            $s->interval = $s->pending_interval ?? $s->interval;
            $s->pending_tier = $s->pending_interval = null;
            $s->period_start = $end->toDateTimeString();
            $changed = true;
        }
        if ($changed) {
            $this->save($coach, (array) $s);
        }

        return $s;
    }

    public function change(Coach $coach, string $tier, string $interval): void
    {
        DB::transaction(function () use ($coach, $tier, $interval) {
            Coach::whereKey($coach->id)->lockForUpdate()->first(); // no double charges
            $s = $this->settle($coach);
            $price = config("subscriptions.prices.{$tier}.{$interval}");
            $due = $price;
            $upgrade = false;

            if ($s) {
                if ($s->tier === $tier && $s->interval === $interval) {
                    abort_unless($s->cancel_at_period_end, 422, "You're already on this plan.");
                    $this->save($coach, ['cancel_at_period_end' => false, 'pending_tier' => null, 'pending_interval' => null] + (array) $s);

                    return;
                }
                $upgrade = self::RANK[$tier] > self::RANK[$s->tier]
                    || ($tier === $s->tier && $interval === 'year' && $s->interval === 'month');
                if (! $upgrade) { // downgrade waits for renewal
                    $this->save($coach, ['cancel_at_period_end' => false, 'pending_tier' => $tier, 'pending_interval' => $interval] + (array) $s);

                    return;
                }
                $start = CarbonImmutable::parse($s->period_start);
                $unused = max(0, $this->end($s)->timestamp - now()->timestamp) / ($this->end($s)->timestamp - $start->timestamp);
                $due = max(0, round($price - round(config("subscriptions.prices.{$s->tier}.{$s->interval}") * $unused, 2), 2));
            }

            if ($due > 0) {
                abort_unless(config('subscriptions.simulated_payments'), 402, 'Payments are not available yet.');
                DB::table('invoices')->insert([
                    'coach_id' => $coach->id, 'amount' => $due, 'created_at' => now(), 'updated_at' => now(),
                    'description' => ucfirst($tier).' ('.($interval === 'year' ? 'yearly' : 'monthly').')'.($upgrade ? ', upgrade (prorated)' : ''),
                ]);
            }
            $this->save($coach, [
                'tier' => $tier, 'interval' => $interval, 'period_start' => now()->toDateTimeString(),
                'cancel_at_period_end' => false, 'pending_tier' => null, 'pending_interval' => null,
            ]);
        });
    }

    /** $values: cancel_at_period_end, or the pending fields. */
    public function update(Coach $coach, array $values): void
    {
        $s = $this->settle($coach);
        abort_unless($s, 422, "You don't have a paid plan.");
        $this->save($coach, $values + (array) $s);
    }

    /** Same shape as the frontend's resolveSub view (times in milliseconds). */
    public function view(Coach $coach): array
    {
        $s = $this->settle($coach);
        $tier = $s->tier ?? 'free';
        $end = $s ? $this->end($s)->getTimestampMs() : null;
        $canceling = (bool) ($s->cancel_at_period_end ?? false);

        return [
            'subscription' => [
                'tier' => $tier,
                'interval' => $s->interval ?? null,
                'status' => $s ? ($canceling ? 'canceling' : 'active') : 'none',
                'periodStart' => $s ? CarbonImmutable::parse($s->period_start)->getTimestampMs() : null,
                'periodEnd' => $end,
                'renewsAt' => $canceling ? null : $end,
                'cancelAtPeriodEnd' => $canceling,
                'pending' => ($s->pending_tier ?? null) ? ['tier' => $s->pending_tier, 'interval' => $s->pending_interval] : null,
            ],
            'entitlements' => [
                'featuredListing' => $tier === 'featured',
                'fullAnalytics' => $tier !== 'free',
                'analyticsDays' => $tier === 'free' ? 7 : 90,
            ],
            'invoices' => DB::table('invoices')->where('coach_id', $coach->id)->orderByDesc('id')->limit(50)->get()
                ->map(fn ($i) => [
                    'id' => $i->id, 'coachId' => $coach->id, 'amount' => (float) $i->amount,
                    'description' => $i->description, 'at' => CarbonImmutable::parse($i->created_at)->toIso8601String(),
                ]),
        ];
    }

    private function end(object $s): CarbonImmutable
    {
        return CarbonImmutable::parse($s->period_start)->addMonthsNoOverflow($s->interval === 'year' ? 12 : 1);
    }

    private function save(Coach $coach, array $row): void
    {
        unset($row['id'], $row['coach_id'], $row['created_at'], $row['updated_at']);
        DB::table('subscriptions')->updateOrInsert(['coach_id' => $coach->id], $row + ['created_at' => now(), 'updated_at' => now()]);
        $this->sync($coach, (object) $row);
    }

    /** The directory, badge and homepage already read these two coach columns. */
    private function sync(Coach $coach, ?object $s): void
    {
        $coach->forceFill([
            'subscription_tier' => $s->tier ?? Coach::TIER_FREE,
            'featured_until' => ($s->tier ?? null) === Coach::TIER_FEATURED ? $this->end($s) : null,
        ])->save();
        Coach::flushCaches();
    }
}
