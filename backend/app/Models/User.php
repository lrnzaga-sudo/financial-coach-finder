<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Contracts\Auth\MustVerifyEmail;


#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'remember_token', 'google_id'])]
class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

        public function sendEmailVerificationNotification(): void
    {
        // At most 3 codes per account every 10 minutes.
        if (! \Illuminate\Support\Facades\RateLimiter::attempt("code-send:{$this->id}", 3, fn () => true, 600)) {
            return;
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        \Illuminate\Support\Facades\Cache::put("verify-code:{$this->id}", \Illuminate\Support\Facades\Hash::make($code), now()->addMinutes(10));
        \Illuminate\Support\Facades\RateLimiter::clear("code-try:{$this->id}");

        \Illuminate\Support\Facades\Mail::to($this->email)->send(new \App\Mail\BookingMail('Your verification code', [
            "Your code is {$code}. It expires in 10 minutes.",
        ]));
    }

    protected static function booted(): void
    {
        static::saved(function (User $user) {
            if ($user->wasRecentlyCreated || $user->wasChanged(['email', 'email_verified_at'])) {
                app(\App\Services\CoachLinker::class)->forUser($user);
            }
        });
    }
}
