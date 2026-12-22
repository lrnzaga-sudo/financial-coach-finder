<?php

namespace Tests\Feature\Api;

use App\Mail\CoachInquiryMail;
use App\Models\Coach;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class InquiryTest extends TestCase
{
    use RefreshDatabase;

    private array $payload = [
        'name' => 'Jordan Reyes',
        'email' => 'jordan@example.com',
        'message' => 'I have $5,000 in credit card debt and want a plan.',
    ];

    public function test_emails_the_coach_and_stores_the_inquiry(): void
    {
        Mail::fake();
        $coach = Coach::factory()->create(['status' => 'approved', 'email' => 'coach@example.com']);

        $this->postJson("/api/v1/coaches/{$coach->id}/inquiries", $this->payload)
            ->assertCreated()
            ->assertJsonPath('data.status', 'sent')
            ->assertJsonMissingPath('data.email');

        Mail::assertSent(CoachInquiryMail::class, fn ($m) => $m->hasTo('coach@example.com') && $m->hasReplyTo('jordan@example.com'));
        $this->assertDatabaseCount('inquiries', 1);
    }

    public function test_validates_input_and_rejects_honeypot(): void
    {
        $coach = Coach::factory()->create(['status' => 'approved']);
        $url = "/api/v1/coaches/{$coach->id}/inquiries";

        $this->postJson($url, ['name' => '', 'email' => 'x', 'message' => 'short'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'email', 'message']);
        $this->postJson($url, $this->payload + ['website' => 'spam.com'])->assertUnprocessable();
    }

    public function test_unapproved_coach_is_not_found(): void
    {
        $coach = Coach::factory()->create(['status' => 'pending']);

        $this->postJson("/api/v1/coaches/{$coach->id}/inquiries", $this->payload)->assertNotFound();
    }
}
