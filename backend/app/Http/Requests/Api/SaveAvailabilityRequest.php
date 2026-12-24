<?php

namespace App\Http\Requests\Api;

use App\Models\CoachAvailability;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class SaveAvailabilityRequest extends FormRequest
{
    private const DAYS = [1 => 'Monday', 2 => 'Tuesday', 3 => 'Wednesday', 4 => 'Thursday', 5 => 'Friday', 6 => 'Saturday', 0 => 'Sunday'];

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'enabled' => ['required', 'boolean'],
            'timezone' => ['required', 'timezone:all'],
            'durationMin' => ['required', Rule::in(CoachAvailability::DURATIONS)],
            'noticeHours' => ['required', 'integer', 'between:0,168'],
            'horizonDays' => ['required', 'integer', 'between:7,60'],
            'weekly' => ['required', 'array'],
            'weekly.*' => ['nullable', 'array', 'max:4'],
            'weekly.*.*.start' => ['required', 'regex:/^([01]\d|2[0-3]):[0-5]\d$/'],
            'weekly.*.*.end' => ['required', 'regex:/^([01]\d|2[0-3]):[0-5]\d$/'],
            'blockedDates' => ['nullable', 'array', 'max:366'],
            'blockedDates.*' => ['date_format:Y-m-d'],
            'policy.freeCancelHours' => ['required', Rule::in(CoachAvailability::FREE_CANCEL_OPTIONS)],
            'policy.lateRefundPercent' => ['required', Rule::in(CoachAvailability::LATE_REFUND_OPTIONS)],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            if ($v->errors()->isNotEmpty()) {
                return;
            }
            $duration = (int) $this->input('durationMin');
            $any = false;

            foreach ((array) $this->input('weekly') as $day => $windows) {
                if (! array_key_exists((int) $day, self::DAYS) || ! is_numeric($day)) {
                    $v->errors()->add('weekly', 'Unknown day of the week.');

                    return;
                }
                $label = self::DAYS[(int) $day];
                $sorted = collect($windows ?? [])->sortBy('start')->values();
                foreach ($sorted as $i => $w) {
                    $any = true;
                    [$s, $e] = [self::minutes($w['start']), self::minutes($w['end'])];
                    if ($e <= $s) {
                        $v->errors()->add("weekly.$day", "$label: end time must be after start time.");
                    } elseif ($e - $s < $duration) {
                        $v->errors()->add("weekly.$day", "$label: each range must fit at least one $duration-minute session.");
                    } elseif ($i > 0 && $s < self::minutes($sorted[$i - 1]['end'])) {
                        $v->errors()->add("weekly.$day", "$label: time ranges overlap.");
                    }
                }
            }

            if ($this->boolean('enabled') && ! $any) {
                $v->errors()->add('weekly', 'Add at least one time range, or turn bookings off.');
            }
        });
    }

    /** Cleaned values in database column form. */
    public function attributesForModel(): array
    {
        $v = $this->validated();
        $weekly = [];
        foreach (range(0, 6) as $day) {
            $weekly[(string) $day] = collect($v['weekly'][$day] ?? $v['weekly'][(string) $day] ?? [])
                ->map(fn ($w) => ['start' => $w['start'], 'end' => $w['end']])
                ->sortBy('start')->values()->all();
        }

        return [
            'enabled' => (bool) $v['enabled'],
            'timezone' => $v['timezone'],
            'duration_min' => (int) $v['durationMin'],
            'notice_hours' => (int) $v['noticeHours'],
            'horizon_days' => (int) $v['horizonDays'],
            'weekly' => $weekly,
            'blocked_dates' => collect($v['blockedDates'] ?? [])->unique()->sort()->values()->all(),
            'free_cancel_hours' => (int) $v['policy']['freeCancelHours'],
            'late_refund_percent' => (int) $v['policy']['lateRefundPercent'],
        ];
    }

    private static function minutes(string $hhmm): int
    {
        [$h, $m] = array_map('intval', explode(':', $hhmm));

        return $h * 60 + $m;
    }
}