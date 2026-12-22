<?php

namespace Tests\Feature\Api;

use App\Models\Coach;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CoachDirectoryTest extends TestCase
{
    use RefreshDatabase;

    private function names(string $query = ''): array
    {
        $response = $this->getJson('/api/v1/coaches'.$query)->assertOk();

        return array_column($response->json('data'), 'name');
    }

    private function approved(array $attributes = [])
    {
        return Coach::factory()->approved()->create($attributes);
    }

    public function test_it_lists_only_approved_coaches_and_hides_emails(): void
    {
        $this->approved(['name' => 'Visible', 'email' => 'secret@example.com']);
        Coach::factory()->create(['name' => 'Pending']);
        Coach::factory()->create(['name' => 'Suspended', 'status' => Coach::STATUS_SUSPENDED]);

        $response = $this->getJson('/api/v1/coaches')->assertOk();

        $this->assertSame(['Visible'], array_column($response->json('data'), 'name'));
        $this->assertStringNotContainsString('secret@example.com', $response->getContent());
        $this->assertStringNotContainsString('"email"', $response->getContent());
    }

    public function test_each_coach_has_the_card_fields_the_frontend_expects(): void
    {
        Coach::factory()->approved()
            ->withSpecialties(['Debt', 'Budgeting'])->withLanguages(['English', 'Spanish'])
            ->hybrid('Chicago')->create(['hourly_rate' => 80]);

        $this->getJson('/api/v1/coaches')
            ->assertOk()
            ->assertJsonPath('data.0.hourlyRate', 80)
            ->assertJsonPath('data.0.city', 'Chicago')
            ->assertJsonPath('data.0.sessionTypes', ['remote', 'in-person'])
            ->assertJsonStructure(['data' => [[
                'id', 'name', 'photo', 'credentials', 'specialties', 'languages', 'sessionTypes',
                'city', 'hourlyRate', 'rating', 'reviewCount', 'replyTime', 'isFeatured',
            ]]]);

        $coach = $this->getJson('/api/v1/coaches')->json('data.0');
        $this->assertEqualsCanonicalizing(['Debt', 'Budgeting'], $coach['specialties']);
        $this->assertEqualsCanonicalizing(['English', 'Spanish'], $coach['languages']);
    }

    public function test_it_paginates(): void
    {
        Coach::factory()->approved()->count(15)->create();

        $this->getJson('/api/v1/coaches?per_page=10')
            ->assertOk()
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('meta.total', 15)
            ->assertJsonPath('meta.last_page', 2);

        $this->getJson('/api/v1/coaches?per_page=10&page=2')->assertJsonCount(5, 'data');
    }

    public function test_specialty_filter_matches_any_selected_specialty(): void
    {
        $this->approved(['name' => 'A'])->setTaxonomy(['Debt'], ['English']);
        $this->approved(['name' => 'B'])->setTaxonomy(['Investing'], ['English']);
        $this->approved(['name' => 'C'])->setTaxonomy(['Retirement'], ['English']);

        $this->assertEqualsCanonicalizing(['A', 'B'], $this->names('?spec=Debt,Investing'));
        $this->assertSame(['C'], $this->names('?spec=Retirement'));
    }

    public function test_different_filters_are_combined_with_and(): void
    {
        $this->approved(['name' => 'A'])->setTaxonomy(['Debt'], ['English', 'Spanish']);
        $this->approved(['name' => 'B'])->setTaxonomy(['Debt'], ['English']);
        $this->approved(['name' => 'C'])->setTaxonomy(['Investing'], ['Spanish']);

        $this->assertSame(['A'], $this->names('?spec=Debt&lang=Spanish'));
    }

    public function test_language_filter_matches_any_selected_language(): void
    {
        $this->approved(['name' => 'A'])->setTaxonomy(['Debt'], ['Tagalog']);
        $this->approved(['name' => 'B'])->setTaxonomy(['Debt'], ['Korean']);
        $this->approved(['name' => 'C'])->setTaxonomy(['Debt'], ['English']);

        $this->assertEqualsCanonicalizing(['A', 'B'], $this->names('?lang=Tagalog,Korean'));
    }

    public function test_price_range_is_inclusive(): void
    {
        $this->approved(['name' => 'Cheap', 'hourly_rate' => 40]);
        $this->approved(['name' => 'Mid', 'hourly_rate' => 80]);
        $this->approved(['name' => 'Pricey', 'hourly_rate' => 150]);

        $this->assertSame(['Mid'], $this->names('?min=80&max=80'));
        $this->assertEqualsCanonicalizing(['Cheap', 'Mid'], $this->names('?max=80'));
        $this->assertEqualsCanonicalizing(['Mid', 'Pricey'], $this->names('?min=80'));
    }

    public function test_session_type_filter(): void
    {
        $this->approved(['name' => 'Online']);
        Coach::factory()->approved()->inPerson('Houston')->create(['name' => 'Office']);
        Coach::factory()->approved()->hybrid('Chicago')->create(['name' => 'Both']);

        $this->assertEqualsCanonicalizing(['Online', 'Both'], $this->names('?type=remote'));
        $this->assertEqualsCanonicalizing(['Office', 'Both'], $this->names('?type=in-person'));
    }

    public function test_location_matches_the_city_and_keeps_remote_coaches_when_type_is_any(): void
    {
        Coach::factory()->approved()->inPerson('Chicago')->create(['name' => 'Chicago office']);
        Coach::factory()->approved()->inPerson('Houston')->create(['name' => 'Houston office']);
        $this->approved(['name' => 'Online only']);

        $this->assertEqualsCanonicalizing(['Chicago office', 'Online only'], $this->names('?loc=chicago'));
        $this->assertSame(['Chicago office'], $this->names('?loc=chicago&type=in-person'));
        // A remote search ignores the location.
        $this->assertSame(['Online only'], $this->names('?loc=chicago&type=remote'));
    }

    public function test_search_matches_name_bio_and_specialty(): void
    {
        $this->approved(['name' => 'Alice Debtwise']);
        $this->approved(['name' => 'Bob', 'bio' => 'Loves index funds.']);
        $this->approved(['name' => 'Cara'])->setTaxonomy(['Student Loans'], ['English']);

        $this->assertSame(['Alice Debtwise'], $this->names('?q=DEBTWISE'));
        $this->assertSame(['Bob'], $this->names('?q=index+funds'));
        $this->assertSame(['Cara'], $this->names('?q=student'));
    }

    public function test_search_treats_wildcards_as_plain_text(): void
    {
        $this->approved(['name' => 'Plain']);
        $this->approved(['name' => 'Percent', 'bio' => 'Save 100% of your raise.']);

        $this->assertSame(['Percent'], $this->names('?q='.urlencode('100%')));
        // A lone "%" matches only text that really contains a percent sign, not everything.
        $this->assertSame(['Percent'], $this->names('?q='.urlencode('%')));
        $this->assertSame([], $this->names('?q='.urlencode('_')));
    }

    public function test_sorting_by_price(): void
    {
        $this->approved(['name' => 'Mid', 'hourly_rate' => 80]);
        $this->approved(['name' => 'Low', 'hourly_rate' => 40]);
        $this->approved(['name' => 'High', 'hourly_rate' => 150]);

        $this->assertSame(['Low', 'Mid', 'High'], $this->names('?sort=price-asc'));
        $this->assertSame(['High', 'Mid', 'Low'], $this->names('?sort=price-desc'));
    }

    public function test_default_sort_is_best_rated_first(): void
    {
        $this->approved(['name' => 'Fine', 'rating' => 4.0]);
        $this->approved(['name' => 'Best', 'rating' => 5.0]);

        $this->assertSame(['Best', 'Fine'], $this->names());
    }

    public function test_featured_coaches_are_pinned_only_under_the_default_sort(): void
    {
        $this->approved(['name' => 'Great', 'rating' => 5.0, 'hourly_rate' => 50]);
        Coach::factory()->approved()->featured()->create(['name' => 'Paid', 'rating' => 3.0, 'hourly_rate' => 200]);

        $this->assertSame(['Paid', 'Great'], $this->names());
        $this->assertSame(['Great', 'Paid'], $this->names('?sort=price-asc'));
    }

    public function test_pinning_respects_the_filters_and_the_slot_limit(): void
    {
        Coach::factory()->approved()->featured()->count(5)->create(['rating' => 3.0, 'hourly_rate' => 100]);
        $this->approved(['name' => 'Great', 'rating' => 5.0, 'hourly_rate' => 50]);

        $coaches = $this->getJson('/api/v1/coaches')->json('data');
        $this->assertSame([true, true, true], array_column(array_slice($coaches, 0, 3), 'isFeatured'));
        $this->assertSame('Great', $coaches[3]['name']);

        // No featured coach matches this filter, so nothing is pinned.
        $this->assertSame(['Great'], $this->names('?max=60'));
    }

    public function test_invalid_input_is_rejected(): void
    {
        $this->getJson('/api/v1/coaches?type=hybrid')->assertStatus(422)->assertJsonValidationErrors('type');
        $this->getJson('/api/v1/coaches?min=100&max=50')->assertStatus(422)->assertJsonValidationErrors('max');
        $this->getJson('/api/v1/coaches?per_page=500')->assertStatus(422)->assertJsonValidationErrors('per_page');
        $this->getJson('/api/v1/coaches?sort=random')->assertStatus(422)->assertJsonValidationErrors('sort');
    }

    public function test_filter_options_list_what_is_available(): void
    {
        $this->approved(['hourly_rate' => 50, 'city' => 'Chicago'])->setTaxonomy(['Debt', 'Budgeting'], ['English']);
        Coach::factory()->approved()->inPerson('Houston')->create(['hourly_rate' => 120])
            ->setTaxonomy(['Debt'], ['English', 'Spanish']);
        Coach::factory()->create(['hourly_rate' => 10])->setTaxonomy(['Retirement'], ['Korean']);

        $data = $this->getJson('/api/v1/coaches/filters')->assertOk()->json('data');

        $this->assertSame(
            [['name' => 'Budgeting', 'count' => 1], ['name' => 'Debt', 'count' => 2]],
            $data['specialties']
        );
        $this->assertSame(
            [['name' => 'English', 'count' => 2], ['name' => 'Spanish', 'count' => 1]],
            $data['languages']
        );
        $this->assertSame(['remote' => 1, 'inPerson' => 1], $data['sessionTypes']);
        $this->assertSame(['min' => 50, 'max' => 120], $data['price']);
        $this->assertSame(['Chicago', 'Houston'], $data['cities']);
    }
}