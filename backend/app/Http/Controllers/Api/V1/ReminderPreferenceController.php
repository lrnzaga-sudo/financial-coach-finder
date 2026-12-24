<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\ReminderPreference;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReminderPreferenceController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json(['data' => ReminderPreference::forUser($request->user()->id)->toApi()]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'emailEnabled' => ['sometimes', 'boolean'],
            'inAppEnabled' => ['sometimes', 'boolean'],
            'browserEnabled' => ['sometimes', 'boolean'],
            'remind24h' => ['sometimes', 'boolean'],
            'remind1h' => ['sometimes', 'boolean'],
        ]);

        $prefs = ReminderPreference::forUser($request->user()->id);
        $prefs->fill([
            'email_enabled' => $data['emailEnabled'] ?? $prefs->email_enabled,
            'in_app_enabled' => $data['inAppEnabled'] ?? $prefs->in_app_enabled,
            'browser_enabled' => $data['browserEnabled'] ?? $prefs->browser_enabled,
            'remind_24h' => $data['remind24h'] ?? $prefs->remind_24h,
            'remind_1h' => $data['remind1h'] ?? $prefs->remind_1h,
        ])->save();

        return response()->json(['data' => $prefs->toApi()]);
    }
}