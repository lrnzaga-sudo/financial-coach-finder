<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('coach_availabilities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('coach_id')->unique()->constrained()->cascadeOnDelete();
            $table->boolean('enabled')->default(false);
            $table->string('timezone', 64); // weekly hours are in this zone
            $table->unsignedSmallInteger('duration_min')->default(60);
            $table->unsignedSmallInteger('notice_hours')->default(12);
            $table->unsignedSmallInteger('horizon_days')->default(21);
            $table->json('weekly'); // { "0": [{start, end}], ... "6": [...] }, 0 = Sunday
            $table->json('blocked_dates'); // ["2026-12-25", ...] in the coach's zone
            $table->unsignedSmallInteger('free_cancel_hours')->default(24);
            $table->unsignedSmallInteger('late_refund_percent')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('coach_availabilities');
    }
};