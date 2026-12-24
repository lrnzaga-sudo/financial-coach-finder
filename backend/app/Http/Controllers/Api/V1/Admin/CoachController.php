<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\Coach;
use App\Models\User;
use App\Services\Moderation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CoachController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate(['status' => ['nullable', 'in:pending,approved,suspended'], 'q' => ['nullable', 'string', 'max:100']]);

        $page = Coach::query()->with('user:id,email')
            ->when($data['status'] ?? null, fn ($q, $s) => $q->where('status', $s))
            ->when($data['q'] ?? null, fn ($q, $term) => $q->where('name', 'like', '%'.addcslashes($term, '%_\\').'%'))
            ->orderBy('name')
            ->paginate(25);

        return response()->json([
            'data' => $page->getCollection()->map(fn (Coach $c) => $this->present($c))->values(),
            'meta' => ['page' => $page->currentPage(), 'lastPage' => $page->lastPage(), 'total' => $page->total()],
            'counts' => Coach::selectRaw('status, count(*) as n')->groupBy('status')->pluck('n', 'status'),
        ]);
    }

    public function suspend(Request $request, Coach $coach): JsonResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:500']]);
        abort_unless($coach->status === 'approved', 409, 'Only approved coaches can be suspended.');

        Moderation::suspendCoach($coach, $request->user(), $data['reason']);

        return response()->json(['data' => $this->present($coach->fresh())]);
    }

    public function reinstate(Request $request, Coach $coach): JsonResponse
    {
        abort_unless($coach->status === 'suspended', 409, 'This coach is not suspended.');

        Moderation::reinstateCoach($coach, $request->user());

        return response()->json(['data' => $this->present($coach->fresh())]);
    }

    /** Lets a user account manage this coach's schedule. Done by hand so an unverified email can't claim a profile. */
    public function linkUser(Request $request, Coach $coach): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email', 'exists:users,email']]);
        $user = User::where('email', $data['email'])->firstOrFail();

        if (Coach::where('user_id', $user->id)->where('id', '!=', $coach->id)->exists()) {
            abort(422, 'That account already manages another coach.');
        }

        $coach->user_id = $user->id;
        $coach->save();
        AdminAction::record($request->user(), 'coach.link_user', 'coach', $coach->id, $user->email);

        return response()->json(['data' => $this->present($coach->load('user:id,email'))]);
    }

    private function present(Coach $c): array
    {
        return [
            'id' => $c->id,
            'name' => $c->name,
            'email' => $c->email,
            'city' => $c->city,
            'status' => $c->status,
            'linkedUserEmail' => $c->user?->email,
            'rating' => $c->rating,
            'reviewCount' => $c->review_count,
            'suspensionReason' => $c->suspension_reason,
            'suspendedAt' => $c->suspended_at?->toIso8601String(),
        ];
    }
}