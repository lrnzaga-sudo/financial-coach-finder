<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('coach_credentials', function (Blueprint $table) {
            $table->string('certificate_number', 40)->nullable(); // private: admin review only
            $table->string('issuing_body', 100)->nullable();
            $table->date('expires_on')->nullable();
            $table->text('decision_reason')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
        });

        // Carry the details over from the application each coach was approved from.
        DB::table('coach_applications')->whereNotNull('coach_id')->get()->each(function ($app) {
            DB::table('coach_credentials')
                ->where(['coach_id' => $app->coach_id, 'type' => $app->credential])
                ->whereNull('certificate_number')
                ->update(['certificate_number' => $app->credential_number, 'issuing_body' => $app->credential_body]);
        });
    }

    public function down(): void
    {
        Schema::table('coach_credentials', function (Blueprint $table) {
            $table->dropConstrainedForeignId('reviewed_by');
            $table->dropColumn(['certificate_number', 'issuing_body', 'expires_on', 'decision_reason', 'reviewed_at']);
        });
    }
};