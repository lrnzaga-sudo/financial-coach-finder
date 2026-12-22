<?php

namespace Database\Factories;

use App\Models\Coach;
use App\Models\Language;
use App\Models\Specialty;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Coach> */
class CoachFactory extends Factory
{
    protected $model = Coach::class;

    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'photo_url' => null,
            'credentials' => 'CFP, Certified Financial Planner',
            'city' => 'Remote',
            'hourly_rate' => fake()->numberBetween(40, 160),
            'rating' => 4.5,
            'review_count' => 10,
            'reply_time' => '2 hrs',
            'bio' => fake()->sentence(),
            'offers_remote' => true,
            'offers_in_person' => false,
            'status' => Coach::STATUS_PENDING,
            'subscription_tier' => Coach::TIER_FREE,
            'featured_until' => null,
        ];
    }

    /** Every coach gets a default specialty and language unless a state sets its own. */
    public function configure(): static
    {
        return $this->afterCreating(function (Coach $coach) {
            if ($coach->specialties()->doesntExist()) {
                $coach->specialties()->sync(Specialty::idsFor(['Budgeting']));
            }
            if ($coach->languages()->doesntExist()) {
                $coach->languages()->sync(Language::idsFor(['English']));
            }
            Coach::flushCaches();
        });
    }

    public function approved(): static
    {
        return $this->state(['status' => Coach::STATUS_APPROVED]);
    }

    public function featured(?\DateTimeInterface $until = null): static
    {
        return $this->state([
            'subscription_tier' => Coach::TIER_FEATURED,
            'featured_until' => $until,
        ]);
    }

    public function withSpecialties(array $names): static
    {
        return $this->afterCreating(function (Coach $coach) use ($names) {
            $coach->specialties()->sync(Specialty::idsFor($names));
            Coach::flushCaches();
        });
    }

    public function withLanguages(array $names): static
    {
        return $this->afterCreating(function (Coach $coach) use ($names) {
            $coach->languages()->sync(Language::idsFor($names));
            Coach::flushCaches();
        });
    }

    public function inPerson(string $city): static
    {
        return $this->state(['offers_remote' => false, 'offers_in_person' => true, 'city' => $city]);
    }

    public function hybrid(string $city): static
    {
        return $this->state(['offers_remote' => true, 'offers_in_person' => true, 'city' => $city]);
    }
}