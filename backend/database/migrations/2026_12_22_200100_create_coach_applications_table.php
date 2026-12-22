<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('coach_applications', function (Blueprint $table) {
            $table->id();
            $table->string('status', 10)->default('pending'); // pending | approved | rejected
            $table->string('name', 100);
            $table->string('email', 150); // private
            $table->string('phone', 30)->nullable(); // private
            $table->string('credential', 10);
            $table->string('credential_number', 40); // private: admin review only
            $table->string('credential_body', 100);
            $table->string('city', 100);
            $table->json('session_types');
            $table->json('specialties');
            $table->json('languages');
            $table->unsignedSmallInteger('hourly_rate');
            $table->text('bio');
            $table->string('photo_path')->nullable();
            $table->text('decision_reason')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->foreignId('coach_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
            $table->index(['status', 'created_at']);
            $table->index('email');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('coach_applications');
    }
};