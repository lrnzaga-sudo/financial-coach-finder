<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Coach;
use App\Models\Inquiry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CoachInquiryController extends Controller
{
    /** Inquiries sent to the coach linked to this account. */
    public function index(Request $request): JsonResponse
    {
        $coachId = Coach::where('user_id', $request->user()->id)->value('id');
        abort_unless($coachId, 403, 'This account is not linked to a coach.');

        $items = Inquiry::where('coach_id', $coachId)->latest()->paginate(25);

        return response()->json([
            'data' => $items->getCollection()->map(fn (Inquiry $i) => [
                'id' => $i->id,
                'name' => $i->name,
                'email' => $i->email,
                'message' => $i->message,
                'createdAt' => $i->created_at->toIso8601String(),
            ])->values(),
            'meta' => ['lastPage' => $items->lastPage(), 'total' => $items->total()],
        ]);
    }
}