<?php

namespace Tests\Feature\Api;

use App\Mail\BookingMail;
use App\Models\Coach;
use App\Models\Inquiry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MessagingTest extends TestCase
{
    use RefreshDatabase;

    private Coach $coach;
    private User $coachUser;
    private User $client;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        $this->coachUser = User::factory()->create();
        $this->client = User::factory()->create();
        $this->coach = Coach::factory()->create(['status' => 'approved']);
        $this->coach->user_id = $this->coachUser->id;
        $this->coach->save();
    }

    private function inquire(): void
    {
        Inquiry::create([
            'coach_id' => $this->coach->id, 'user_id' => $this->client->id, 'name' => 'Jo',
            'email' => $this->client->email, 'message' => 'Hello there, coach.', 'status' => 'new',
        ]);
    }

    private function open(): int
    {
        $this->inquire();
        Sanctum::actingAs($this->client);

        return $this->postJson('/api/v1/conversations', ['coachId' => $this->coach->id])->assertCreated()->json('data.id');
    }

    public function test_a_chat_needs_an_inquiry_or_booking(): void
    {
        Sanctum::actingAs($this->client);
        $this->postJson('/api/v1/conversations', ['coachId' => $this->coach->id])->assertForbidden();
    }

    public function test_messages_unread_counts_and_one_email_per_burst(): void
    {
        $id = $this->open();
        $this->postJson("/api/v1/conversations/{$id}/messages", ['text' => 'Hi'])->assertCreated();
        $last = $this->postJson("/api/v1/conversations/{$id}/messages", ['text' => 'Still there?'])->json('data.id');
        Mail::assertSent(BookingMail::class, 1);

        Sanctum::actingAs($this->coachUser);
        $this->getJson('/api/v1/conversations?as=coach')->assertJsonPath('data.0.unread', 2);
        $this->getJson('/api/v1/conversations/unread')->assertJsonPath('data.coach', 2);
        $this->postJson("/api/v1/conversations/{$id}/read", ['upTo' => $last])->assertOk();
        $this->getJson("/api/v1/conversations/{$id}")->assertJsonPath('data.unread', 0)->assertJsonCount(2, 'messages');
    }

    public function test_outsiders_cannot_read_or_write(): void
    {
        $id = $this->open();
        Sanctum::actingAs(User::factory()->create());
        $this->getJson("/api/v1/conversations/{$id}")->assertNotFound();
        $this->postJson("/api/v1/conversations/{$id}/messages", ['text' => 'Hi'])->assertNotFound();
    }

    public function test_a_suspended_coach_chat_is_read_only(): void
    {
        $id = $this->open();
        $this->coach->forceFill(['status' => 'suspended'])->save();
        $this->getJson("/api/v1/conversations/{$id}")->assertOk();
        $this->postJson("/api/v1/conversations/{$id}/messages", ['text' => 'Hi'])->assertForbidden();
    }
}
