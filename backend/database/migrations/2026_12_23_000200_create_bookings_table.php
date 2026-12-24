<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('coach_id')->constrained()->cascadeOnDelete();
            $table->foreignId('client_id')->constrained('users')->cascadeOnDelete();
            $table->dateTime('starts_at'); // UTC
            $table->dateTime('ends_at'); // UTC
            $table->unsignedSmallInteger('duration_min');
            $table->string('coach_timezone', 64);
            $table->string('client_timezone', 64);
            $table->string('note', 300)->nullable();
            // Price and policy are fixed when the booking is made.
            $table->decimal('price', 8, 2);
            $table->unsignedSmallInteger('free_cancel_hours');
            $table->unsignedSmallInteger('late_refund_percent');
            $table->string('status', 10)->default('confirmed'); // confirmed | cancelled
            $table->timestamp('cancelled_at')->nullable();
            $table->string('cancelled_by', 10)->nullable(); // client | coach
            $table->string('cancel_reason', 500)->nullable();
            $table->unsignedTinyInteger('refund_percent')->nullable();
            $table->decimal('refund_amount', 8, 2)->nullable();
            $table->string('refund_status', 10)->nullable(); // none | owed | refunded
            $table->timestamp('refunded_at')->nullable();
            // "coachId|start" while confirmed, null once cancelled. The unique index is the last guard against double booking.
            $table->string('active_slot', 64)->nullable()->unique();
            $table->timestamps();
            $table->index(['coach_id', 'status', 'starts_at']);
            $table->index(['client_id', 'starts_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bookings');
    }
};