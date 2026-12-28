<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\CoachApplicationResource;
use App\Models\AdminAction;
use App\Models\Coach;
use App\Models\CoachApplication;
use App\Models\CoachCredential;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ApplicationController extends Controller
{
    public function index(Request $request)
    {
        $status = $request->validate(['status' => ['nullable', 'in:pending,approved,rejected']])['status'] ?? null;

        $items = CoachApplication::query()
            ->when($status, fn ($q) => $q->where('status', $status))
            ->latest()
            ->paginate(25);

        return CoachApplicationResource::collection($items)->additional([
            'counts' => CoachApplication::query()->selectRaw('status, count(*) as n')->groupBy('status')->pluck('n', 'status'),
        ]);
    }

    public function show(CoachApplication $application): CoachApplicationResource
    {
        return new CoachApplicationResource($application);
    }

    /** Publishes the applicant as a coach. The credential stays "pending" unless the admin confirms it. */
    public function approve(Request $request, CoachApplication $application): JsonResponse
    {
        $verified = $request->boolean('credentialVerified');
        abort_unless($application->status === CoachApplication::PENDING, 409, 'Only pending applications can be approved.');

        DB::transaction(function () use ($application, $request, $verified) {
            $coach = Coach::create([
                'name' => $application->name,
                'email' => $application->email,
                'photo_url' => $application->photo_path ? Storage::disk('public')->url($application->photo_path) : null,
                'credentials' => $application->credentialLine(),
                'city' => $application->city,
                'hourly_rate' => $application->hourly_rate,
                'bio' => $application->bio,
                'offers_remote' => in_array('remote', $application->session_types, true),
                'offers_in_person' => in_array('in-person', $application->session_types, true),
                'status' => Coach::STATUS_APPROVED,
            ]);
            $coach->setTaxonomy($application->specialties, $application->languages);

            app(\App\Services\CoachLinker::class)->forCoach($coach);

            CoachCredential::create([
                'coach_id' => $coach->id,
                'type' => $application->credential,
                'label' => $application->credentialLabel(),
                'status' => $verified ? CoachCredential::VERIFIED : 'pending',
                'verified_at' => $verified ? now() : null,
                'certificate_number' => $application->credential_number,
                'issuing_body' => $application->credential_body,
                'reviewed_by' => $verified ? $request->user()->id : null,
                'reviewed_at' => $verified ? now() : null,
            ]);

            $application->update([
                'status' => CoachApplication::APPROVED,
                'coach_id' => $coach->id,
                'decision_reason' => null,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);
        });

        AdminAction::record($request->user(), 'application.approved', 'application', $application->id);

        return response()->json(['data' => new CoachApplicationResource($application->fresh())]);
    }

    public function reject(Request $request, CoachApplication $application): JsonResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:500']]);
        abort_unless($application->status === CoachApplication::PENDING, 409, 'Only pending applications can be rejected.');

        $application->update([
            'status' => CoachApplication::REJECTED,
            'decision_reason' => $data['reason'],
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        AdminAction::record($request->user(), 'application.rejected', 'application', $application->id, $data['reason']);

        return response()->json(['data' => new CoachApplicationResource($application)]);
    }

    public function reopen(Request $request, CoachApplication $application): JsonResponse
    {
        abort_unless($application->status === CoachApplication::REJECTED, 409, 'Only rejected applications can be reopened.');

        $application->update(['status' => CoachApplication::PENDING, 'decision_reason' => null, 'reviewed_by' => null, 'reviewed_at' => null]);

        AdminAction::record($request->user(), 'application.reopened', 'application', $application->id);

        return response()->json(['data' => new CoachApplicationResource($application)]);
    }
}