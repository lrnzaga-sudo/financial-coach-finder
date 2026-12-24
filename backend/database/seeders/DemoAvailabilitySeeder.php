<?php

namespace Database\Seeders;

use App\Models\Coach;
use App\Models\CoachAvailability;
use Illuminate\Database\Seeder;

/** Demo booking hours (Mon-Fri, New York time) for every approved coach, so booking can be tried. Local only. */
class DemoAvailabilitySeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local')) {
            return;
        }

        $day = [['start' => '09:00', 'end' => '12:00'], ['start' => '13:00', 'end' => '17:00']];
        $weekly = ['0' => [], '1' => $day, '2' => $day, '3' => $day, '4' => $day, '5' => $day, '6' => []];

        Coach::where('status', 'approved')->each(fn (Coach $c) => CoachAvailability::firstOrCreate(['coach_id' => $c->id], [
            'enabled' => true, 'timezone' => 'America/New_York', 'duration_min' => 60, 'notice_hours' => 12, 'horizon_days' => 21,
            'weekly' => $weekly, 'blocked_dates' => [], 'free_cancel_hours' => 24, 'late_refund_percent' => 0,
        ]));
    }
}