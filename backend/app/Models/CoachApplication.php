<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CoachApplication extends Model
{
    public const PENDING = 'pending';
    public const APPROVED = 'approved';
    public const REJECTED = 'rejected';

    public const CREDENTIALS = [
        'CFP' => 'Certified Financial Planner',
        'CFA' => 'Chartered Financial Analyst',
        'AFC' => 'Accredited Financial Counselor',
        'CRPC' => 'Chartered Retirement Planning Counselor',
        'CDFA' => 'Certified Divorce Financial Analyst',
        'EA' => 'Enrolled Agent',
        'OTHER' => 'Other certification',
    ];

    protected $guarded = [];

    protected $attributes = ['status' => self::PENDING];

    protected $hidden = ['email', 'phone', 'credential_number'];

    protected $casts = [
        'session_types' => 'array',
        'specialties' => 'array',
        'languages' => 'array',
        'hourly_rate' => 'integer',
        'reviewed_at' => 'datetime',
    ];

    public function photoUrl(): ?string
    {
        return $this->photo_path ? asset('storage/'.$this->photo_path) : null;
    }

    /** "CFP, Certified Financial Planner", the format the frontend splits on. */
    public function credentialLine(): string
    {
        if ($this->credential === 'OTHER') {
            return 'Other certification, '.$this->credential_body;
        }

        return $this->credential.', '.self::CREDENTIALS[$this->credential];
    }

    /** Short label for the credential badge. */
    public function credentialLabel(): string
    {
        return $this->credential === 'OTHER' ? mb_substr($this->credential_body, 0, 40) : $this->credential;
    }
}