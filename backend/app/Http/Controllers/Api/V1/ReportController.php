<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Coach;
use App\Models\Report;
use App\Models\Review;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** "Report" buttons for signed-in clients. */
class ReportController extends Controller
{
    public function storeForCoach(Request $request, int $id): JsonResponse
    {
        Coach::approved()->findOrFail($id);

        return $this->store($request, $id, null);
    }

    public function storeForReview(Request $request, int $id): JsonResponse
    {
        $review = Review::where('status', Review::PUBLISHED)->findOrFail($id);

        return $this->store($request, $review->coach_id, $review->id);
    }

    private function store(Request $request, int $coachId, ?int $reviewId): JsonResponse
    {
        $data = $request->validate([
            'reason' => ['required', Rule::in(Report::REASONS)],
            'details' => ['nullable', 'string', 'max:500'],
        ]);

        $already = Report::where(['reporter_id' => $request->user()->id, 'coach_id' => $coachId, 'review_id' => $reviewId, 'status' => 'open'])->exists();
        if ($already) {
            throw ValidationException::withMessages(['reason' => 'You have already reported this. We are looking into it.']);
        }

        $report = Report::create([
            'reporter_id' => $request->user()->id,
            'coach_id' => $coachId,
            'review_id' => $reviewId,
            'reason' => $data['reason'],
            'details' => filled($data['details'] ?? null) ? trim($data['details']) : null,
        ]);

        return response()->json(['data' => ['id' => $report->id, 'status' => $report->status]], 201);
    }
}