<?php

use Illuminate\Support\Facades\Schedule;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('bookings:send-reminders')->everyFiveMinutes()->withoutOverlapping();

// Renews, downgrades or ends plans even if the coach never signs in.
Artisan::command('subscriptions:settle', function (\App\Services\Subscriptions $subs) {
    \App\Models\Coach::whereIn('id', \Illuminate\Support\Facades\DB::table('subscriptions')->select('coach_id'))
        ->each(fn ($coach) => $subs->settle($coach));
});
Schedule::command('subscriptions:settle')->everyFiveMinutes()->withoutOverlapping();

Artisan::command('mail:test {email}', function (string $email) {
    \Illuminate\Support\Facades\Mail::raw('Coach Finder mail is working.', fn ($m) => $m->to($email)->subject('Mail test'));
    $this->info("Sent to {$email}");
});