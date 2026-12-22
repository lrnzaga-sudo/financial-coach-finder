<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Query parameters use the same names as the frontend's URL (spec, lang, type, min, max, loc). */
class IndexCoachesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:100'],
            'spec' => ['nullable', 'string', 'max:300'],
            'lang' => ['nullable', 'string', 'max:300'],
            'type' => ['nullable', Rule::in(['remote', 'in-person'])],
            'min' => ['nullable', 'integer', 'min:0', 'max:10000'],
            'max' => array_merge(['nullable', 'integer', 'min:0', 'max:10000'], $this->filled('min') ? ['gte:min'] : []),
            'loc' => ['nullable', 'string', 'max:100'],
            'sort' => ['nullable', Rule::in(['rating', 'price-asc', 'price-desc'])],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ];
    }

    /** Validated input in the shape CoachDirectory expects. */
    public function filters(): array
    {
        $v = $this->validated();

        $list = fn (?string $value) => collect(explode(',', (string) $value))
            ->map(fn (string $item) => mb_substr(trim($item), 0, 50))
            ->filter()
            ->unique()
            ->take(10)
            ->values()
            ->all();

        return [
            'q' => trim((string) ($v['q'] ?? '')),
            'specialties' => $list($v['spec'] ?? null),
            'languages' => $list($v['lang'] ?? null),
            'type' => $v['type'] ?? null,
            'min' => isset($v['min']) ? (int) $v['min'] : null,
            'max' => isset($v['max']) ? (int) $v['max'] : null,
            'location' => trim((string) ($v['loc'] ?? '')),
            'sort' => $v['sort'] ?? 'rating',
            'page' => (int) ($v['page'] ?? 1),
            'per_page' => (int) ($v['per_page'] ?? 12),
        ];
    }
}