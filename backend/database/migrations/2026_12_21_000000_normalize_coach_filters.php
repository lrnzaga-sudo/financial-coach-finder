<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/*
 | Moves specialties, languages and session types out of JSON columns so the
 | directory can filter them with indexed queries on any database.
 | Existing rows are copied across before the old columns are dropped.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('specialties', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('slug')->unique();
            $table->timestamps();
        });

        Schema::create('languages', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->timestamps();
        });

        Schema::create('coach_specialty', function (Blueprint $table) {
            $table->foreignId('coach_id')->constrained()->cascadeOnDelete();
            $table->foreignId('specialty_id')->constrained()->cascadeOnDelete();
            $table->primary(['coach_id', 'specialty_id']);
            $table->index('specialty_id');
        });

        Schema::create('coach_language', function (Blueprint $table) {
            $table->foreignId('coach_id')->constrained()->cascadeOnDelete();
            $table->foreignId('language_id')->constrained()->cascadeOnDelete();
            $table->primary(['coach_id', 'language_id']);
            $table->index('language_id');
        });

        Schema::table('coaches', function (Blueprint $table) {
            $table->boolean('offers_remote')->default(false);
            $table->boolean('offers_in_person')->default(false);
            $table->index('city');
        });

        $this->backfill();

        Schema::table('coaches', function (Blueprint $table) {
            $table->dropColumn(['specialties', 'languages', 'session_types']);
        });
    }

    public function down(): void
    {
        Schema::table('coaches', function (Blueprint $table) {
            $table->json('specialties')->nullable();
            $table->json('languages')->nullable();
            $table->json('session_types')->nullable();
        });

        DB::table('coaches')->orderBy('id')->each(function ($coach) {
            $names = fn (string $pivot, string $table, string $fk) => DB::table($pivot)
                ->join($table, "{$table}.id", '=', "{$pivot}.{$fk}")
                ->where("{$pivot}.coach_id", $coach->id)
                ->orderBy("{$table}.name")
                ->pluck("{$table}.name")
                ->all();

            DB::table('coaches')->where('id', $coach->id)->update([
                'specialties' => json_encode($names('coach_specialty', 'specialties', 'specialty_id')),
                'languages' => json_encode($names('coach_language', 'languages', 'language_id')),
                'session_types' => json_encode(array_values(array_filter([
                    $coach->offers_remote ? 'remote' : null,
                    $coach->offers_in_person ? 'in-person' : null,
                ]))),
            ]);
        });

        Schema::table('coaches', function (Blueprint $table) {
            $table->dropIndex(['city']);
            $table->dropColumn(['offers_remote', 'offers_in_person']);
        });

        Schema::dropIfExists('coach_language');
        Schema::dropIfExists('coach_specialty');
        Schema::dropIfExists('languages');
        Schema::dropIfExists('specialties');
    }

    private function backfill(): void
    {
        DB::table('coaches')->orderBy('id')->each(function ($coach) {
            $types = json_decode($coach->session_types ?? '[]', true) ?: [];

            DB::table('coaches')->where('id', $coach->id)->update([
                'offers_remote' => in_array('remote', $types, true),
                'offers_in_person' => in_array('in-person', $types, true),
            ]);

            foreach (json_decode($coach->specialties ?? '[]', true) ?: [] as $name) {
                $slug = Str::slug($name);
                $id = DB::table('specialties')->where('slug', $slug)->value('id')
                    ?? DB::table('specialties')->insertGetId([
                        'name' => $name, 'slug' => $slug, 'created_at' => now(), 'updated_at' => now(),
                    ]);
                DB::table('coach_specialty')->insertOrIgnore(['coach_id' => $coach->id, 'specialty_id' => $id]);
            }

            foreach (json_decode($coach->languages ?? '[]', true) ?: [] as $name) {
                $id = DB::table('languages')->where('name', $name)->value('id')
                    ?? DB::table('languages')->insertGetId([
                        'name' => $name, 'created_at' => now(), 'updated_at' => now(),
                    ]);
                DB::table('coach_language')->insertOrIgnore(['coach_id' => $coach->id, 'language_id' => $id]);
            }
        });
    }
};