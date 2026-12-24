<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Mail\BookingMail;
use App\Models\Booking;
use App\Models\Coach;
use App\Models\Conversation;
use App\Models\Inquiry;
use App\Models\Message;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

/** Client-coach chat. Every read and write is authorized from the signed-in account. */
class ConversationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $role = $request->validate(['as' => ['sometimes', 'in:client,coach']])['as'] ?? 'client';

        $items = $this->mine($request, $role)
            ->with('coach:id,name,photo_url', 'client:id,name')
            ->withCount(['messages as unread' => fn ($q) => $this->unreadFor($q, $role)])
            // A coach only sees chats that have something in them.
            ->when($role === 'coach', fn ($q) => $q->whereNotNull('last_message_at'))
            ->orderByRaw('COALESCE(last_message_at, created_at) DESC')
            ->limit(100)->get();

        return response()->json(['data' => $items->map(fn ($c) => $this->present($c))]);
    }

    /** Header badge: unread messages on both sides of this account. */
    public function unread(Request $request): JsonResponse
    {
        $count = fn (string $role) => Message::whereHas('conversation', function ($q) use ($request, $role) {
            $this->scopeToUser($q, $request, $role);
        })->where('sender_role', $role === 'client' ? 'coach' : 'client')
            ->whereRaw("messages.id > (select {$role}_read_id from conversations where conversations.id = messages.conversation_id)")
            ->count();

        return response()->json(['data' => ['client' => $count('client'), 'coach' => $count('coach')]]);
    }

    /** A client sends coachId. A linked coach sends clientId. Returns the existing chat if there is one. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'coachId' => ['required_without:clientId', 'prohibits:clientId', 'integer'],
            'clientId' => ['required_without:coachId', 'integer'],
        ]);
        $user = $request->user();

        if (isset($data['coachId'])) {
            $coach = Coach::approved()->findOrFail($data['coachId']);
            $clientId = $user->id;
        } else {
            $coach = Coach::approved()->where('user_id', $user->id)->first();
            abort_unless($coach, 403, 'No active coach profile is linked to this account.');
            $clientId = (int) $data['clientId'];
        }

        $conversation = Conversation::where(['coach_id' => $coach->id, 'client_id' => $clientId])->first();

        if (! $conversation) {
            abort_unless($coach->user_id, 409, 'This coach is not set up for messaging yet.');
            abort_if((int) $coach->user_id === $clientId, 422, 'You cannot message yourself.');

            $hasContact = Inquiry::where(['coach_id' => $coach->id, 'user_id' => $clientId])->exists()
                || Booking::where(['coach_id' => $coach->id, 'client_id' => $clientId])->exists();
            abort_unless($hasContact, 403, 'Messaging opens after an inquiry or a booking.');

            $conversation = Conversation::createOrFirst(['coach_id' => $coach->id, 'client_id' => $clientId]);
        }

        return response()->json(
            ['data' => $this->present($conversation->load('coach', 'client'))],
            $conversation->wasRecentlyCreated ? 201 : 200
        );
    }

    /** Latest 100 messages. ?after=id polls for new ones, ?before=id loads older ones. */
    public function show(Request $request, int $id): JsonResponse
    {
        [$conversation, $role] = $this->find($request, $id);
        $cursor = $request->validate(['after' => ['sometimes', 'integer'], 'before' => ['sometimes', 'integer']]);

        $query = $conversation->messages();
        if (isset($cursor['after'])) {
            $messages = $query->where('id', '>', $cursor['after'])->orderBy('id')->limit(100)->get();
        } else {
            $messages = $query->when(isset($cursor['before']), fn ($q) => $q->where('id', '<', $cursor['before']))
                ->orderByDesc('id')->limit(100)->get()->reverse()->values();
        }

        $conversation->unread = $this->unreadFor($conversation->messages(), $role)->count();

        return response()->json([
            'data' => $this->present($conversation),
            'messages' => $messages->map->toApi(),
        ]);
    }

    public function send(Request $request, int $id): JsonResponse
    {
        [$conversation, $role] = $this->find($request, $id);
        abort_unless($conversation->coach->status === Coach::STATUS_APPROVED, 403, 'This chat is closed.');
        $body = trim($request->validate(['text' => ['required', 'string', 'max:2000']])['text']);

        [$message, $notify] = DB::transaction(function () use ($conversation, $role, $body) {
            // Lock the chat so two quick messages cannot both trigger an email.
            $locked = Conversation::lockForUpdate()->findOrFail($conversation->id);
            $recipient = $role === 'client' ? 'coach' : 'client';
            $alreadyWaiting = $this->unreadFor($locked->messages(), $recipient, $locked)->exists();

            $message = $locked->messages()->create(['sender_role' => $role, 'body' => $body]);
            $locked->update([
                'last_message_at' => $message->created_at,
                'last_preview' => mb_substr(preg_replace('/\s+/u', ' ', $body), 0, 80),
                'last_sender' => $role,
                "{$role}_read_id" => $message->id,
            ]);

            return [$message, ! $alreadyWaiting];
        });

        if ($notify) {
            $this->email($conversation, $role);
        }

        return response()->json(['data' => $message->toApi()], 201);
    }

    /** upTo is the newest message the screen has shown. The marker never moves backwards. */
    public function read(Request $request, int $id): JsonResponse
    {
        [$conversation, $role] = $this->find($request, $id);
        $upTo = $request->validate(['upTo' => ['required', 'integer', 'min:1']])['upTo'];
        $upTo = min($upTo, (int) $conversation->messages()->max('id'));

        Conversation::whereKey($conversation->id)->where("{$role}_read_id", '<', $upTo)
            ->update(["{$role}_read_id" => $upTo]);

        return response()->json(['data' => ['ok' => true]]);
    }

    /** Unknown and other people's chats both answer 404, so ids reveal nothing. */
    private function find(Request $request, int $id): array
    {
        $conversation = Conversation::with('coach', 'client')->find($id);
        $role = $conversation?->roleOf($request->user());
        abort_unless($role, 404);

        return [$conversation, $role];
    }

    private function mine(Request $request, string $role): Builder
    {
        return tap(Conversation::query(), fn ($q) => $this->scopeToUser($q, $request, $role));
    }

    private function scopeToUser($query, Request $request, string $role): void
    {
        $role === 'client'
            ? $query->where('client_id', $request->user()->id)
            : $query->whereHas('coach', fn ($q) => $q->where('user_id', $request->user()->id));
    }

    /** Messages from the other side that $role has not read. Without $c, compares to the outer query's row. */
    private function unreadFor($query, string $role, ?Conversation $c = null)
    {
        $query->where('sender_role', $role === 'client' ? 'coach' : 'client');

        return $c
            ? $query->where('messages.id', '>', $c->{"{$role}_read_id"})
            : $query->whereRaw("messages.id > (select {$role}_read_id from conversations as c where c.id = messages.conversation_id)");
    }

    private function present(Conversation $c): array
    {
        return [
            'id' => $c->id,
            'coachId' => (int) $c->coach_id,
            'coachName' => $c->coach->name,
            'coachPhoto' => $c->coach->photo_url,
            'clientId' => (int) $c->client_id,
            'clientName' => $c->client->name,
            'createdAt' => $c->created_at->toIso8601String(),
            'lastMessageAt' => $c->last_message_at?->toIso8601String(),
            'lastPreview' => $c->last_preview ?? '',
            'lastSender' => $c->last_sender,
            'unread' => (int) ($c->unread ?? 0),
        ];
    }

    /** A mail failure is logged and never blocks the message. */
    private function email(Conversation $c, string $from): void
    {
        $to = $from === 'client' ? $c->coach->user?->email : $c->client->email;
        $name = $from === 'client' ? $c->client->name : $c->coach->name;
        if (! $to) {
            return;
        }

        try {
            Mail::to($to)->send(new BookingMail("New message from {$name}", [
                'You have a new message. Open Messages to read and reply.',
            ]));
        } catch (Throwable $e) {
            Log::error('Message email failed', ['conversation' => $c->id, 'error' => $e->getMessage()]);
        }
    }
}
