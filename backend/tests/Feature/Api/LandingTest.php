<?php

namespace Tests\Feature\Api;

use App\Models\Coach;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LandingTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_returns_the_value_proposition_content(): void
    {
        $this->getJson('/api/v1/landing')
            ->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'hero' => ['headline', 'subheadline', 'searchPlaceholder', 'trustLine'],
                    'valueProps' => [['key', 'icon', 'title', 'text']],
                    'stats' => ['coaches', 'startingRate', 'specialties', 'languages'],
                    'steps' => [['title', 'text']],
                    'topics' => [['label', 'params']],
                    'featuredCoaches',
                    'closingCta' => ['title', 'label', 'href'],
                    'disclaimer',
                    'generatedAt',
                ],
            ]);
    }

    public function test_it_works_with_no_coaches(): void
    {
        $this->getJson('/api/v1/landing')
            ->assertOk()
            ->assertJsonPath('data.stats.coaches', 0)
            ->assertJsonPath('data.stats.startingRate', 0)
            ->assertJsonPath('data.featuredCoaches', []);
    }

    public function test_only_approved_coaches_are_listed_and_email_is_never_exposed(): void
    {
        Coach::factory()->approved()->create(['name' => 'Visible Coach', 'email' => 'secret@example.com']);
        Coach::factory()->create(['name' => 'Pending Coach']);
        Coach::factory()->create(['name' => 'Suspended Coach', 'status' => Coach::STATUS_SUSPENDED]);

        $response = $this->getJson('/api/v1/landing')->assertOk();

        $response->assertJsonCount(1, 'data.featuredCoaches')
            ->assertJsonPath('data.featuredCoaches.0.name', 'Visible Coach')
            ->assertJsonPath('data.stats.coaches', 1);

        $this->assertStringNotContainsString('secret@example.com', $response->getContent());
        $this->assertStringNotContainsString('"email"', $response->getContent());
    }

    public function test_featured_coaches_are_pinned_first_and_capped(): void
    {
        Coach::factory()->approved()->featured()->count(5)->create(['rating' => 3.0]);
        Coach::factory()->approved()->count(3)->create(['rating' => 5.0]);

        $coaches = $this->getJson('/api/v1/landing')->assertOk()->json('data.featuredCoaches');

        $this->assertCount(3, $coaches);
        $this->assertSame([true, true, true], array_column($coaches, 'isFeatured'));
    }

    public function test_best_rated_coaches_fill_the_remaining_slots(): void
    {
        $featured = Coach::factory()->approved()->featured()->create(['name' => 'Paid', 'rating' => 3.0]);
        Coach::factory()->approved()->create(['name' => 'Best', 'rating' => 5.0, 'review_count' => 50]);
        Coach::factory()->approved()->create(['name' => 'Good', 'rating' => 4.5, 'review_count' => 50]);
        Coach::factory()->approved()->create(['name' => 'Fine', 'rating' => 4.0, 'review_count' => 50]);

        $coaches = $this->getJson('/api/v1/landing')->assertOk()->json('data.featuredCoaches');

        $this->assertSame(['Paid', 'Best', 'Good'], array_column($coaches, 'name'));
        $this->assertSame([true, false, false], array_column($coaches, 'isFeatured'));
        $this->assertSame($featured->id, $coaches[0]['id']);
    }

    public function test_an_expired_featured_plan_is_not_pinned(): void
    {
        Coach::factory()->approved()->featured(now()->subDay())->create(['name' => 'Expired', 'rating' => 3.0]);
        Coach::factory()->approved()->create(['name' => 'Top', 'rating' => 5.0]);

        $coaches = $this->getJson('/api/v1/landing')->assertOk()->json('data.featuredCoaches');

        $this->assertSame('Top', $coaches[0]['name']);
        $this->assertNotContains(true, array_column($coaches, 'isFeatured'));
    }

    public function test_stats_are_computed_from_approved_coaches(): void
    {
        Coach::factory()->approved()->withSpecialties(['Debt', 'Budgeting'])->withLanguages(['English'])
            ->create(['hourly_rate' => 50]);
        Coach::factory()->approved()->withSpecialties(['Debt', 'Investing'])->withLanguages(['English', 'Spanish'])
            ->create(['hourly_rate' => 120]);
        Coach::factory()->withSpecialties(['Retirement'])->create(['hourly_rate' => 10]);

        $this->getJson('/api/v1/landing')
            ->assertOk()
            ->assertJsonPath('data.stats.coaches', 2)
            ->assertJsonPath('data.stats.startingRate', 50)
            ->assertJsonPath('data.stats.specialties', 3)
            ->assertJsonPath('data.stats.languages', 2);
    }

    public function test_changing_a_coach_refreshes_the_cached_payload(): void
    {
        $coach = Coach::factory()->approved()->create(['hourly_rate' => 80]);

        $this->getJson('/api/v1/landing')->assertJsonPath('data.stats.startingRate', 80);

        $coach->update(['hourly_rate' => 60]);

        $this->getJson('/api/v1/landing')->assertJsonPath('data.stats.startingRate', 60);
    }
}