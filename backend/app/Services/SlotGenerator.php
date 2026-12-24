<?php

namespace App\Services;

use App\Models\CoachAvailability;
use Carbon\CarbonImmutable;
use DateTimeZone;

/**
 * Open slots as UTC instants, built from the coach's weekly hours in the coach's own time zone.
 * Mirrors frontend/src/lib/availability.js.
 */
class SlotGenerator
{
    /** @param iterable<array{0: CarbonImmutable, 1: CarbonImmutable}> $booked  [start, end] pairs already taken */
    public static function generate(CoachAvailability $rules, iterable $booked = [], ?CarbonImmutable $now = null): array
    {
        if (! $rules->enabled) {
            return [];
        }

        $now ??= CarbonImmutable::now('UTC');
        $tz = new DateTimeZone($rules->timezone);
        $earliest = $now->addHours($rules->notice_hours);
        $latest = $now->addDays($rules->horizon_days);
        $blocked = array_flip($rules->blocked_dates ?? []);
        $duration = $rules->duration_min;
        $weekly = $rules->weekly ?? [];
        $today = $now->setTimezone($tz)->startOfDay();
        $booked = is_array($booked) ? $booked : iterator_to_array($booked, false);
        $slots = [];

        for ($i = 0; $i <= $rules->horizon_days; $i++) {
            $day = $today->addDays($i);
            if (isset($blocked[$day->format('Y-m-d')])) {
                continue;
            }

            foreach ($weekly[(int) $day->format('w')] ?? $weekly[(string) $day->format('w')] ?? [] as $window) {
                $endMin = self::minutes($window['end']);
                for ($m = self::minutes($window['start']); $m + $duration <= $endMin; $m += $duration) {
                    $local = $day->setTime(intdiv($m, 60), $m % 60);
                    if ($local->format('H:i') !== sprintf('%02d:%02d', intdiv($m, 60), $m % 60)) {
                        continue; // that wall-clock time doesn't exist (daylight saving gap)
                    }

                    $start = $local->utc();
                    $end = $start->addMinutes($duration);
                    if ($start->lt($earliest) || $start->gt($latest)) {
                        continue;
                    }
                    foreach ($booked as [$bs, $be]) {
                        if ($bs->lt($end) && $be->gt($start)) {
                            continue 2;
                        }
                    }
                    $slots[] = ['start' => $start, 'end' => $end];
                }
            }
        }

        usort($slots, fn ($a, $b) => $a['start'] <=> $b['start']);

        return $slots;
    }

    public static function iso(CarbonImmutable $t): string
    {
        return $t->utc()->format('Y-m-d\TH:i:s.000\Z');
    }

    private static function minutes(string $hhmm): int
    {
        [$h, $m] = array_map('intval', explode(':', $hhmm));

        return $h * 60 + $m;
    }
}