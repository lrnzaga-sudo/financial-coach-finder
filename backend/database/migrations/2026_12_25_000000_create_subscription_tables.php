<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('subscriptions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('coach_id')->unique()->constrained()->cascadeOnDelete();
            $t->string('tier', 20);
            $t->string('interval', 5);
            $t->timestamp('period_start');
            $t->boolean('cancel_at_period_end')->default(false);
            $t->string('pending_tier', 20)->nullable();
            $t->string('pending_interval', 5)->nullable();
            $t->timestamps();
        });
        Schema::create('invoices', function (Blueprint $t) {
            $t->id();
            $t->foreignId('coach_id')->constrained()->cascadeOnDelete();
            $t->string('description');
            $t->decimal('amount', 8, 2);
            $t->timestamps();
        });
        Schema::create('analytics_daily', function (Blueprint $t) {
            $t->id();
            $t->foreignId('coach_id')->constrained()->cascadeOnDelete();
            $t->date('day');
            $t->unsignedInteger('impressions')->default(0);
            $t->unsignedInteger('views')->default(0);
            $t->unsignedInteger('saves')->default(0);
            $t->unique(['coach_id', 'day']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('analytics_daily');
        Schema::dropIfExists('invoices');
        Schema::dropIfExists('subscriptions');
    }
};
