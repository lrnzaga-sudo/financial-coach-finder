<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Coach;
use App\Models\CoachCredential;
use Illuminate\Http\Request;

class CoachCredentialController extends Controller
{
    public function index(Request $request)
    {
        $items = CoachCredential::where('coach_id', $this->coach($request)->id)->latest()->get();

        return response()->json(['data' => $items->map(fn ($c) => $this->present($c))]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'type' => ['required', 'in:CFP,CFA,AFC,CRPC,CDFA,EA,OTHER'],
            'otherName' => ['nullable', 'required_if:type,OTHER', 'string', 'min:3', 'max:40'],
            'number' => ['required', 'regex:/^[A-Za-z0-9][A-Za-z0-9\- \/]{2,39}$/'],
            'issuingBody' => ['nullable', 'required_if:type,OTHER', 'string', 'max:100'],
        ]);
        $coach = $this->coach($request);
        $label = $data['type'] === 'OTHER' ? trim($data['otherName']) : $data['type'];
        $mine = CoachCredential::where('coach_id', $coach->id)->get();

        abort_if($mine->count() >= 20, 422, 'Credential limit reached.');
        abort_if($mine->contains(fn ($c) => strcasecmp($c->label, $label) === 0 && $c->status !== CoachCredential::REJECTED), 422, "You already submitted {$label}.");

        $credential = CoachCredential::create([
            'coach_id' => $coach->id,
            'type' => $data['type'],
            'label' => $label,
            'status' => CoachCredential::PENDING,
            'certificate_number' => $data['number'],
            'issuing_body' => $data['issuingBody'] ?? null,
        ]);

        return response()->json(['data' => $this->present($credential)], 201);
    }

    public function destroy(Request $request, int $id)
    {
        CoachCredential::where('coach_id', $this->coach($request)->id)->findOrFail($id)->delete();

        return response()->json(['data' => ['ok' => true]]);
    }

    private function coach(Request $request): Coach
    {
        $coach = Coach::where('user_id', $request->user()->id)->first();
        abort_unless($coach, 403, 'No coach profile is linked to this account.');

        return $coach;
    }

    private function present(CoachCredential $c): array
    {
        return [
            'id' => $c->id,
            'coachId' => $c->coach_id,
            'type' => $c->type,
            'label' => $c->label,
            'status' => $c->status,
            'submittedAt' => $c->created_at->toIso8601String(),
            'reviewedAt' => $c->reviewed_at?->toIso8601String(),
            'reason' => $c->decision_reason ?? '',
            'link' => '',
        ];
    }
}