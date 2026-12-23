<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Review;
use App\Services\Moderation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $status = $request->validate(['status' => ['nullable', 'in:published,hidden']])['status'] ?? null;

        $page = Review::with(['coach:id,name', 'user:id,name,email'])
            ->when($status, fn ($q) => $q->where('status', $status))
            ->latest()
            ->paginate(25);

        return response()->json([
            'data' => $page->getCollection()->map(fn (Review $r) => $this->present($r))->values(),
            'meta' => ['page' => $page->currentPage(), 'lastPage' => $page->lastPage(), 'total' => $page->total()],
            'counts' => Review::selectRaw('status, count(*) as n')->groupBy('status')->pluck('n', 'status'),
        ]);
    }

    public function hide(Request $request, Review $review): JsonResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:500']]);
        abort_if($review->status === Review::HIDDEN, 409, 'Already hidden.');

        Moderation::hideReview($review, $request->user(), $data['reason']);

        return response()->json(['data' => $this->present($review->fresh(['coach', 'user']))]);
    }

    public function restore(Request $request, Review $review): JsonResponse
    {
        abort_if($review->status === Review::PUBLISHED, 409, 'Already published.');

        Moderation::restoreReview($review, $request->user());

        return response()->json(['data' => $this->present($review->fresh(['coach', 'user']))]);
    }

    private function present(Review $r): array
    {
        return [
            'id' => $r->id,
            'status' => $r->status,
            'rating' => $r->rating,
            'body' => $r->body,
            'author' => ['id' => $r->user_id, 'name' => $r->user?->name, 'email' => $r->user?->email],
            'coach' => ['id' => $r->coach_id, 'name' => $r->coach?->name],
            'moderationReason' => $r->moderation_reason,
            'moderatedAt' => $r->moderated_at?->toIso8601String(),
            'createdAt' => $r->created_at->toIso8601String(),
        ];
    }
}