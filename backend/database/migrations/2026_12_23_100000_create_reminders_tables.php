<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // One row per reminder email sent, so the scheduler never sends the same reminder twice.
        Schema::create('booking_reminders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->constrained()->cascadeOnDelete();
            $table->string('recipient', 20); // client:ID or coach:ID
            $table->string('kind', 3); // 24h | 1h
            $table->timestamp('sent_at');
            $table->unique(['booking_id', 'recipient', 'kind']);
        });

        Schema::create('reminder_preferences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->boolean('email_enabled')->default(true);
            $table->boolean('in_app_enabled')->default(true);
            $table->boolean('browser_enabled')->default(false);
            $table->boolean('remind_24h')->default(true);
            $table->boolean('remind_1h')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reminder_preferences');
        Schema::dropIfExists('booking_reminders');
    }
};