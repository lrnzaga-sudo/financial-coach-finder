<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\Coach;
use App\Models\CoachApplication;
use App\Models\CoachCredential;
use App\Models\Report;
use App\Models\Review;
use Illuminate\Http\JsonResponse;

class OverviewController extends Controller
{
    /** Pending counts for the admin hub chips. */
    public function overview(): JsonResponse
    {
        return response()->json(['data' => [
            'pendingApplications' => CoachApplication::where('status', 'pending')->count(),
            'pendingCredentials' => CoachCredential::where('status', 'pending')->count(),
            'openReports' => Report::where('status', 'open')->count(),
            'hiddenReviews' => Review::where('status', 'hidden')->count(),
            'suspendedCoaches' => Coach::where('status', 'suspended')->count(),
        ]]);
    }

    /** Recent admin decisions. */
    public function activity(): JsonResponse
    {
        $page = AdminAction::with('admin:id,name')->latest('created_at')->latest('id')->paginate(30);

        return response()->json([
            'data' => $page->getCollection()->map(fn (AdminAction $a) => [
                'id' => $a->id,
                'action' => $a->action,
                'subject' => ['type' => $a->subject_type, 'id' => $a->subject_id],
                'note' => $a->note,
                'admin' => $a->admin?->name,
                'at' => $a->created_at->toIso8601String(),
            ])->values(),
            'meta' => ['page' => $page->currentPage(), 'lastPage' => $page->lastPage(), 'total' => $page->total()],
        ]);
    }
}