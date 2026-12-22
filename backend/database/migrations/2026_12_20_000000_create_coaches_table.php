<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('coaches', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->nullable(); // private: never returned by the public API
            $table->string('photo_url')->nullable();
            $table->string('credentials'); // "CFP, Certified Financial Planner"
            $table->json('specialties');
            $table->json('languages');
            $table->json('session_types'); // remote | in-person
            $table->string('city');
            $table->unsignedSmallInteger('hourly_rate');
            $table->decimal('rating', 2, 1)->default(0);
            $table->unsignedInteger('review_count')->default(0);
            $table->string('reply_time')->nullable();
            $table->text('bio');
            $table->string('status', 20)->default('pending'); // pending | approved | suspended
            $table->string('subscription_tier', 20)->default('free'); // free | pro | featured
            $table->timestamp('featured_until')->nullable(); // null = no expiry
            $table->timestamps();

            $table->index(['status', 'subscription_tier']);
            $table->index('hourly_rate');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('coaches');
    }
};