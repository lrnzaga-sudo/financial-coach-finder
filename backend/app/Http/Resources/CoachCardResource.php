<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Public fields for a coach card. Field names match the frontend's coach objects. */
class CoachCardResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'photo' => $this->photo_url,
            'credentials' => $this->credentials,
            'specialties' => $this->specialties->pluck('name')->values()->all(),
            'languages' => $this->languages->pluck('name')->values()->all(),
            'sessionTypes' => $this->session_types,
            'city' => $this->city,
            'hourlyRate' => $this->hourly_rate,
            'rating' => $this->rating,
            'reviewCount' => $this->review_count,
            'replyTime' => $this->reply_time,
            'isFeatured' => $this->is_featured,
        ];
    }
}