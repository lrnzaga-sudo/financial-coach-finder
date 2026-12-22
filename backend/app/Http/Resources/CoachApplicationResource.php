<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Admin-only: includes private contact and certificate details. */
class CoachApplicationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status,
            'submittedAt' => $this->created_at->toIso8601String(),
            'name' => $this->name,
            'email' => $this->makeVisible(['email', 'phone', 'credential_number'])->email,
            'phone' => $this->phone,
            'credential' => $this->credential,
            'credentialNumber' => $this->credential_number,
            'credentialBody' => $this->credential_body,
            'city' => $this->city,
            'sessionTypes' => $this->session_types,
            'specialties' => $this->specialties,
            'languages' => $this->languages,
            'hourlyRate' => $this->hourly_rate,
            'bio' => $this->bio,
            'photoUrl' => $this->photoUrl(),
            'decisionReason' => $this->decision_reason,
            'reviewedAt' => $this->reviewed_at?->toIso8601String(),
            'coachId' => $this->coach_id,
        ];
    }
}