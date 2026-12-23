<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminCredentialResource;
use App\Models\AdminAction;
use App\Models\CoachCredential;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CredentialController extends Controller
{
    public function index(Request $request)
    {
        $status = $request->validate(['status' => ['nullable', 'in:pending,verified,rejected']])['status'] ?? null;

        $items = CoachCredential::with('coach:id,name,city')
            ->when($status, fn ($q) => $q->where('status', $status))
            ->latest()
            ->paginate(25);

        return AdminCredentialResource::collection($items)->additional([
            'counts' => CoachCredential::query()->selectRaw('status, count(*) as n')->groupBy('status')->pluck('n', 'status'),
        ]);
    }

    /** Shows the badge on the coach's public profile. An expiry date hides it again automatically. */
    public function verify(Request $request, CoachCredential $credential): JsonResponse
    {
        $data = $request->validate(['expiresOn' => ['nullable', 'date', 'after:today']]);
        abort_if($credential->status === CoachCredential::VERIFIED, 409, 'Already verified.');

        return $this->decide($request, $credential, [
            'status' => CoachCredential::VERIFIED,
            'verified_at' => now(),
            'expires_on' => $data['expiresOn'] ?? null,
            'decision_reason' => null,
        ]);
    }

    /** Rejects a pending credential, or revokes a verified one. The reason is for admins only. */
    public function reject(Request $request, CoachCredential $credential): JsonResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:500']]);
        abort_if($credential->status === CoachCredential::REJECTED, 409, 'Already rejected.');

        return $this->decide($request, $credential, [
            'status' => CoachCredential::REJECTED,
            'verified_at' => null,
            'expires_on' => null,
            'decision_reason' => $data['reason'],
        ]);
    }

    public function reset(Request $request, CoachCredential $credential): JsonResponse
    {
        abort_if($credential->status === CoachCredential::PENDING, 409, 'Already pending.');

        return $this->decide($request, $credential, [
            'status' => CoachCredential::PENDING,
            'verified_at' => null,
            'expires_on' => null,
            'decision_reason' => null,
        ]);
    }

    private function decide(Request $request, CoachCredential $credential, array $changes): JsonResponse
    {
        $credential->update($changes + ['reviewed_by' => $request->user()->id, 'reviewed_at' => now()]);

        $action = ['verified' => 'credential.verified', 'rejected' => 'credential.rejected', 'pending' => 'credential.cleared'][$credential->status];
        AdminAction::record($request->user(), $action, 'credential', $credential->id, $credential->decision_reason);

        return response()->json(['data' => new AdminCredentialResource($credential->load('coach:id,name,city'))]);
    }
}