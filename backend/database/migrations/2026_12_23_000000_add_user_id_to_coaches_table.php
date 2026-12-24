<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // The user account that manages this coach profile. Linked by an admin, never automatically.
        Schema::table('coaches', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->unique()->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('coaches', fn (Blueprint $table) => $table->dropConstrainedForeignId('user_id'));
    }
};