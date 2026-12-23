<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\Report;
use App\Services\Moderation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $status = $request->validate(['status' => ['nullable', 'in:open,resolved,dismissed']])['status'] ?? null;

        $page = Report::with(['coach:id,name,status', 'review.user:id,name', 'reporter:id,name,email'])
            ->when($status, fn ($q) => $q->where('status', $status))
            ->latest()
            ->paginate(25);

        return response()->json([
            'data' => $page->getCollection()->map(fn (Report $r) => [
                'id' => $r->id,
                'status' => $r->status,
                'reason' => $r->reason,
                'details' => $r->details,
                'createdAt' => $r->created_at->toIso8601String(),
                'reporter' => ['id' => $r->reporter_id, 'name' => $r->reporter?->name, 'email' => $r->reporter?->email],
                'coach' => ['id' => $r->coach_id, 'name' => $r->coach?->name, 'status' => $r->coach?->status],
                'review' => $r->review ? [
                    'id' => $r->review->id,
                    'rating' => $r->review->rating,
                    'body' => $r->review->body,
                    'status' => $r->review->status,
                    'author' => $r->review->user?->name,
                ] : null,
                'resolutionNote' => $r->resolution_note,
                'handledAt' => $r->handled_at?->toIso8601String(),
            ])->values(),
            'meta' => ['page' => $page->currentPage(), 'lastPage' => $page->lastPage(), 'total' => $page->total()],
            'counts' => Report::selectRaw('status, count(*) as n')->groupBy('status')->pluck('n', 'status'),
        ]);
    }

    /** Resolve a report, optionally acting on it: hide the reported review or suspend the coach. */
    public function resolve(Request $request, Report $report): JsonResponse
    {
        $data = $request->validate([
            'note' => ['nullable', 'string', 'max:500'],
            'action' => ['nullable', 'in:none,hide_review,suspend_coach'],
        ]);
        abort_unless($report->status === 'open', 409, 'This report is already closed.');

        $action = $data['action'] ?? 'none';
        $note = trim($data['note'] ?? '');
        abort_if($action !== 'none' && strlen($note) < 5, 422, 'Add a reason (at least 5 characters) when you hide or suspend.');
        abort_if($action === 'hide_review' && ! $report->review_id, 422, 'This report is not about a review.');

        DB::transaction(function () use ($report, $request, $action, $note) {
            $admin = $request->user();

            if ($action === 'hide_review') {
                Moderation::hideReview($report->review, $admin, $note);
            } elseif ($action === 'suspend_coach' && $report->coach->status === 'approved') {
                Moderation::suspendCoach($report->coach, $admin, $note);
            }

            $report->update(['status' => 'resolved', 'resolution_note' => $note ?: null, 'handled_by' => $admin->id, 'handled_at' => now()]);
            AdminAction::record($admin, 'report.resolve', 'report', $report->id, trim($action.' '.$note));
        });

        return response()->json(['data' => ['id' => $report->id, 'status' => 'resolved']]);
    }

    public function dismiss(Request $request, Report $report): JsonResponse
    {
        $data = $request->validate(['note' => ['nullable', 'string', 'max:500']]);
        abort_unless($report->status === 'open', 409, 'This report is already closed.');

        $report->update(['status' => 'dismissed', 'resolution_note' => $data['note'] ?? null, 'handled_by' => $request->user()->id, 'handled_at' => now()]);
        AdminAction::record($request->user(), 'report.dismiss', 'report', $report->id, $data['note'] ?? null);

        return response()->json(['data' => ['id' => $report->id, 'status' => 'dismissed']]);
    }
}