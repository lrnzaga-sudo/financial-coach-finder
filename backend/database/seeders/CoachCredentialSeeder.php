<?php

namespace Database\Seeders;

use App\Models\Coach;
use App\Models\CoachCredential;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/** Demo data only: marks each seeded coach's listed credential as verified. */
class CoachCredentialSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local')) {
            return;
        }

        foreach (Coach::all() as $coach) {
            $code = Str::before($coach->credentials, ',');
            if (strlen($code) > 10) {
                continue;
            }
            CoachCredential::firstOrCreate(
                ['coach_id' => $coach->id, 'type' => $code],
                ['label' => $code, 'status' => CoachCredential::VERIFIED, 'verified_at' => now()],
            );
        }
    }
}
