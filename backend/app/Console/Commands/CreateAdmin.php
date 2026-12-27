<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;

class CreateAdmin extends Command
{
    protected $signature = 'admin:create {email} {name=Admin}';

    protected $description = 'Create or promote an admin user';

    public function handle(): int
    {
        $password = $this->secret('Password (min 12 characters)');
        if (strlen((string) $password) < 12) {
            $this->error('Password too short.');

            return self::FAILURE;
        }

        $user = User::firstOrNew(['email' => $this->argument('email')]);
        $user->forceFill(['name' => $user->name ?? $this->argument('name'), 'password' => Hash::make($password), 'is_admin' => true, 'email_verified_at' => $user->email_verified_at ?? now(),])->save();
        $this->info("Admin ready: {$user->email}");

        return self::SUCCESS;
    }
}