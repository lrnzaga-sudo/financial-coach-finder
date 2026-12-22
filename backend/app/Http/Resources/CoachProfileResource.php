<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/** Card fields plus what only the profile page shows. */
class CoachProfileResource extends CoachCardResource
{
    public function toArray(Request $request): array
    {
        return parent::toArray($request) + [
            'bio' => $this->bio,
            'verifiedCredentials' => $this->verifiedCredentials->map(fn ($c) => [
                'type' => $c->type,
                'label' => $c->label,
                'verifiedAt' => $c->verified_at?->toIso8601String(),
            ])->values()->all(),
        ];
    }
}
