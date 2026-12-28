<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ReviewResource;
use App\Models\Coach;
use App\Models\Review;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReviewController extends Controller
{
    /** Public: published reviews plus the rating summary. */
    public function index(int $id): JsonResponse
    {
        Coach::approved()->findOrFail($id);
        $published = Review::where(['coach_id' => $id, 'status' => Review::PUBLISHED]);

        $counts = (clone $published)->selectRaw('rating, count(*) as n')->groupBy('rating')->pluck('n', 'rating');
        $total = $counts->sum();
        $page = (clone $published)->with('user:id,name')->latest()->paginate(10);

        return response()->json([
            'data' => ReviewResource::collection($page->getCollection()),
            'summary' => [
                'average' => $total ? round((float) (clone $published)->avg('rating'), 1) : 0,
                'count' => $total,
                'distribution' => collect([5, 4, 3, 2, 1])->mapWithKeys(fn ($r) => [$r => (int) ($counts[$r] ?? 0)]),
            ],
            'meta' => ['page' => $page->currentPage(), 'lastPage' => $page->lastPage(), 'total' => $page->total()],
        ]);
    }

    /** Signed in: may I review this coach, and what did I write already? */
    public function show(Request $request, int $id): JsonResponse
    {
        Coach::approved()->findOrFail($id);
        $e = Review::eligibility($request->user()->id, $id);

        return response()->json(['data' => [
            'canReview' => $e['canReview'],
            'reason' => $e['reason'], // no_contact | too_soon | null
            'eligibleAt' => isset($e['eligibleAt']) ? $e['eligibleAt']->toIso8601String() : null,
            'review' => $e['existing'] ? new ReviewResource($e['existing']->load('user:id,name')) : null,
        ]]);
    }

    /** Create or edit my review (one per coach). */
    public function upsert(Request $request, int $id): JsonResponse
    {
        Coach::approved()->findOrFail($id);
        $data = $request->validate([
            'rating' => ['required', 'integer', 'between:1,5'],
            'body' => ['nullable', 'string', 'max:1000'],
        ]);

        $e = Review::eligibility($request->user()->id, $id);
        if (! $e['canReview']) {
            return response()->json([
                'message' => $e['reason'] === 'not_completed'
                    ? 'You can rate this coach after your session ends.'
                    : 'You can rate a coach only after a session with them.',
                'code' => $e['reason'],
            ], 403);
        }

        $review = DB::transaction(function () use ($request, $id, $data, $e) {
            $review = Review::updateOrCreate(
                ['coach_id' => $id, 'user_id' => $request->user()->id],
                ['rating' => $data['rating'], 'body' => filled($data['body'] ?? null) ? trim($data['body']) : null]
                    + ($e['existing'] ? [] : ['booking_id' => $e['bookingId'], 'status' => Review::PUBLISHED])
            );
            Review::syncCoach($id);

            return $review;
        });

        return response()->json(['data' => new ReviewResource($review->load('user:id,name'))], $review->wasRecentlyCreated ? 201 : 200);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        DB::transaction(function () use ($request, $id) {
            Review::where(['coach_id' => $id, 'user_id' => $request->user()->id])->delete();
            Review::syncCoach($id);
        });

        return response()->json(['data' => ['ok' => true]]);
    }
}