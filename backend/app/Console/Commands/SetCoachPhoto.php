<?php

namespace App\Console\Commands;

use App\Models\Coach;
use Illuminate\Console\Command;
use Illuminate\Http\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class SetCoachPhoto extends Command
{
    protected $signature = 'coach:photo {id} {path}';

    protected $description = 'Store a photo for a coach';

    public function handle(): int
    {
        $coach = Coach::find($this->argument('id'));
        $path = $this->argument('path');

        if (! $coach || ! is_file($path)) {
            $this->error('Coach or file not found.');

            return self::FAILURE;
        }

        $file = new File($path);
        if (Validator::make(['photo' => $file], ['photo' => 'image|mimes:jpg,jpeg,png,webp|max:2048'])->fails()) {
            $this->error('Use a JPG, PNG or WebP image up to 2 MB.');

            return self::FAILURE;
        }

        $stored = Storage::disk('public')->putFile('coaches', $file);
        $coach->update(['photo_url' => Storage::disk('public')->url($stored)]);
        $this->info($coach->photo_url);

        return self::SUCCESS;
    }
}
