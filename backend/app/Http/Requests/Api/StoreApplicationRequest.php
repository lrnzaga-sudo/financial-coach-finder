<?php

namespace App\Http\Requests\Api;

use App\Models\CoachApplication;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreApplicationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $credential = strtoupper(trim((string) $this->input('credential')));
        $this->merge([
            'name' => preg_replace('/\s+/', ' ', trim((string) $this->input('name'))),
            'email' => trim((string) $this->input('email')),
            'credential' => $credential,
        ]);
    }

    public function rules(): array
    {
        $tags = ['required', 'array', 'min:1', 'max:6'];

        return [
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'email' => [
                'required', 'email:rfc', 'max:150',
                Rule::unique('coach_applications', 'email')->where('status', CoachApplication::PENDING),
            ],
            'phone' => ['nullable', 'regex:/^[+\d\s()-]{7,30}$/'],
            'credential' => ['required', Rule::in(array_keys(CoachApplication::CREDENTIALS))],
            'credentialNumber' => ['required', 'regex:/^[A-Za-z0-9][A-Za-z0-9\- \/]{2,39}$/'],
            'credentialBody' => ['required', 'string', 'max:100'],
            'city' => ['required', 'string', 'max:100'],
            'sessionTypes' => $tags,
            'sessionTypes.*' => ['in:remote,in-person'],
            'specialties' => $tags,
            'specialties.*' => ['string', 'max:40'],
            'languages' => $tags,
            'languages.*' => ['string', 'max:40'],
            'hourlyRate' => ['required', 'integer', 'between:20,500'],
            'bio' => ['required', 'string', 'min:80', 'max:500'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png', 'max:5120'],
            'website' => ['prohibited'], // honeypot
        ];
    }

    public function attributesForModel(): array
    {
        $v = $this->validated();

        return [
            'name' => $v['name'],
            'email' => $v['email'],
            'phone' => $v['phone'] ?? null,
            'credential' => $v['credential'],
            'credential_number' => $v['credentialNumber'],
            'credential_body' => $v['credentialBody'],
            'city' => $v['city'],
            'session_types' => array_values(array_unique($v['sessionTypes'])),
            'specialties' => array_values(array_unique($v['specialties'])),
            'languages' => array_values(array_unique($v['languages'])),
            'hourly_rate' => $v['hourlyRate'],
            'bio' => $v['bio'],
            'photo_path' => $this->file('photo')?->store('applications', 'public'),
        ];
    }
}