<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Admin-only: includes the private certificate number. */
class AdminCredentialResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status,
            'type' => $this->type,
            'label' => $this->label,
            'certificateNumber' => $this->makeVisible('certificate_number')->certificate_number,
            'issuingBody' => $this->issuing_body,
            'coach' => ['id' => $this->coach_id, 'name' => $this->coach?->name, 'city' => $this->coach?->city],
            'submittedAt' => $this->created_at->toIso8601String(),
            'verifiedAt' => $this->verified_at?->toIso8601String(),
            'expiresOn' => $this->expires_on?->toDateString(),
            'decisionReason' => $this->decision_reason,
            'reviewedAt' => $this->reviewed_at?->toIso8601String(),
        ];
    }
}