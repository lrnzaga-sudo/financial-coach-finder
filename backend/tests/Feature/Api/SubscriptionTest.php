<?php

namespace Tests\Feature\Api;

use App\Models\Coach;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SubscriptionTest extends TestCase
{
    use RefreshDatabase;

    private Coach $coach;

    protected function setUp(): void
    {
        parent::setUp();
        config(['subscriptions.simulated_payments' => true]);
        $user = User::factory()->create();
        $this->coach = Coach::factory()->approved()->create();
        $this->coach->forceFill(['user_id' => $user->id])->save();
        Sanctum::actingAs($user);
    }

    private function subscribe(string $tier = 'featured')
    {
        return $this->postJson('/api/v1/coach/subscription', ['tier' => $tier, 'interval' => 'month']);
    }

    public function test_featured_plan_features_the_coach_until_it_ends(): void
    {
        $this->subscribe()->assertOk()->assertJsonPath('data.invoices.0.amount', 49);
        $this->assertTrue($this->coach->fresh()->is_featured);

        $this->postJson('/api/v1/coach/subscription/cancel')->assertOk();
        $this->travel(2)->months();
        $this->getJson('/api/v1/coach/subscription')->assertJsonPath('data.subscription.tier', 'free');
        $this->assertFalse($this->coach->fresh()->is_featured);
    }

    public function test_paid_plans_are_blocked_without_payment(): void
    {
        config(['subscriptions.simulated_payments' => false]);
        $this->subscribe()->assertStatus(402);
    }

    public function test_analytics_limits_and_event_counting(): void
    {
        $this->getJson('/api/v1/coach/analytics?days=30')->assertForbidden();
        $event = ['metric' => 'view', 'ids' => [$this->coach->id]];
        $this->postJson('/api/v1/coaches/events', $event)->assertOk();
        $this->postJson('/api/v1/coaches/events', $event)->assertOk(); // deduplicated
        $this->getJson('/api/v1/coach/analytics')->assertJsonPath('data.totals.views', 1);
    }
}
