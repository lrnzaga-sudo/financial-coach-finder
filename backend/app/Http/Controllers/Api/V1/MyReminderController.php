<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Coach;
use App\Models\ReminderPreference;
use App\Services\SlotGenerator;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MyReminderController extends Controller
{
    /** Sessions starting within 24 hours, for in-app banners. Follows the user's reminder choices. */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $prefs = ReminderPreference::forUser($user->id);
        if (! $prefs->in_app_enabled) {
            return response()->json(['data' => []]);
        }

        $now = now('UTC')->toImmutable();
        $coachId = Coach::where('user_id', $user->id)->value('id');

        $items = Booking::with('coach:id,name', 'client:id,name')
            ->where('status', Booking::CONFIRMED)
            ->where('starts_at', '>', $now)->where('starts_at', '<=', $now->addHours(24))
            ->where(fn ($q) => $q->where('client_id', $user->id)->when($coachId, fn ($q) => $q->orWhere('coach_id', $coachId)))
            ->orderBy('starts_at')->get();

        $data = $items->map(function (Booking $b) use ($now, $user, $prefs) {
            $kind = $b->starts_at->lte($now->addMinutes(60)) ? '1h' : '24h';
            $asClient = $b->client_id === $user->id;

            return $prefs->wants($kind) ? [
                'bookingId' => $b->id,
                'kind' => $kind,
                'role' => $asClient ? 'client' : 'coach',
                'with' => $asClient ? $b->coach->name : $b->client?->name,
                'startsAt' => SlotGenerator::iso(CarbonImmutable::instance($b->starts_at)),
                'timezone' => $asClient ? $b->client_timezone : $b->coach_timezone,
            ] : null;
        })->filter()->values();

        return response()->json(['data' => $data]);
    }
}