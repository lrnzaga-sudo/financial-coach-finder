<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Inquiry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MyInquiryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $items = Inquiry::with('coach:id,name,photo_url')
            ->where('user_id', $request->user()->id)
            ->latest()
            ->paginate(25);

        return response()->json([
            'data' => $items->getCollection()->map(fn (Inquiry $i) => [
                'id' => $i->id,
                'coach' => ['id' => $i->coach_id, 'name' => $i->coach?->name, 'photoUrl' => $i->coach?->photo_url],
                'name' => $i->name,
                'email' => $i->email,
                'message' => $i->message,
                'status' => $i->status,
                'createdAt' => $i->created_at->toIso8601String(),
                'emailedAt' => $i->emailed_at?->toIso8601String(),
            ])->values(),
            'meta' => ['page' => $items->currentPage(), 'lastPage' => $items->lastPage(), 'total' => $items->total()],
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        Inquiry::where(['user_id' => $request->user()->id, 'id' => $id])->delete();

        return response()->json(['data' => ['ok' => true]]);
    }
}