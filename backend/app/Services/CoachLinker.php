<?php

namespace App\Services;

use App\Models\Coach;
use App\Models\User;

/** Connects a published coach to the account that owns the same verified email. */
class CoachLinker
{
    public function forCoach(Coach $coach): void
    {
        if ($coach->user_id || ! $coach->email) {
            return;
        }
        $user = User::whereRaw('lower(email) = ?', [strtolower($coach->email)])->first();
        if ($user) {
            $this->link($coach, $user);
        }
    }

    public function forUser(User $user): void
    {
        $coach = Coach::whereNull('user_id')
            ->whereRaw('lower(email) = ?', [strtolower($user->email)])
            ->latest('id')
            ->first();
        if ($coach) {
            $this->link($coach, $user);
        }
    }

    private function link(Coach $coach, User $user): void
    {
        if (! $user->hasVerifiedEmail() || $user->is_admin || Coach::where('user_id', $user->id)->exists()) {
            return;
        }
        $coach->forceFill(['user_id' => $user->id])->save();
    }
}