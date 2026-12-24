<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use App\Models\Coach;
use App\Services\BookingNotifier;
use App\Services\PolicyService;
use App\Services\SlotGenerator;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BookingController extends Controller
{
    /** A signed-in client books one open slot. Checking the slot and saving happen in one transaction. */
    public function store(Request $request, int $id): JsonResponse
    {
        $coach = Coach::approved()->with('availability')->findOrFail($id);
        $data = $request->validate([
            'startsAt' => ['required', 'date'],
            'clientTimezone' => ['nullable', 'timezone:all'],
            'note' => ['nullable', 'string', 'max:300'],
        ]);
        $user = $request->user();
        abort_if($coach->user_id === $user->id, 403, 'You cannot book your own sessions.');

        $rules = $coach->availability;
        if (! $rules || ! $rules->enabled) {
            throw ValidationException::withMessages(['startsAt' => 'This coach is not taking online bookings.']);
        }

        $start = CarbonImmutable::parse($data['startsAt'])->utc();
        $unavailable = fn (string $msg = 'That time is no longer available. Please pick another.') => ValidationException::withMessages(['startsAt' => $msg]);

        try {
            $booking = DB::transaction(function () use ($coach, $rules, $user, $start, $data, $unavailable) {
                $now = now('UTC')->toImmutable();

                $booked = Booking::where(['coach_id' => $coach->id, 'status' => Booking::CONFIRMED])
                    ->where('ends_at', '>', $now)->lockForUpdate()->get(['starts_at', 'ends_at'])
                    ->map(fn ($b) => [CarbonImmutable::instance($b->starts_at), CarbonImmutable::instance($b->ends_at)])->all();

                $slot = collect(SlotGenerator::generate($rules, $booked, $now))->first(fn ($s) => $s['start']->equalTo($start));
                if (! $slot) {
                    throw $unavailable();
                }

                $clash = Booking::where(['client_id' => $user->id, 'status' => Booking::CONFIRMED])
                    ->where('starts_at', '<', $slot['end'])->where('ends_at', '>', $slot['start'])->exists();
                if ($clash) {
                    throw $unavailable('You already have a session at that time.');
                }

                return Booking::create([
                    'coach_id' => $coach->id,
                    'client_id' => $user->id,
                    'starts_at' => $slot['start'],
                    'ends_at' => $slot['end'],
                    'duration_min' => $rules->duration_min,
                    'coach_timezone' => $rules->timezone,
                    'client_timezone' => $data['clientTimezone'] ?? 'UTC',
                    'note' => filled($data['note'] ?? null) ? trim($data['note']) : null,
                    'price' => round($coach->hourly_rate * $rules->duration_min / 60, 2),
                    'free_cancel_hours' => $rules->free_cancel_hours,
                    'late_refund_percent' => $rules->late_refund_percent,
                    'active_slot' => Booking::slotKey($coach->id, $slot['start']),
                ]);
            });
        } catch (UniqueConstraintViolationException) {
            throw $unavailable();
        }

        BookingNotifier::confirmed($booking);

        return response()->json(['data' => new BookingResource($booking->load('coach', 'client'))], 201);
    }

    public function mine(Request $request): JsonResponse
    {
        $items = Booking::with('coach:id,name,photo_url', 'client:id,name')
            ->where('client_id', $request->user()->id)
            ->orderByDesc('starts_at')->limit(100)->get();

        return response()->json(['data' => BookingResource::collection($items)]);
    }

    public function cancel(Request $request, int $id): JsonResponse
    {
        $booking = Booking::where('client_id', $request->user()->id)->findOrFail($id);

        return response()->json(['data' => new BookingResource(self::cancelBooking($booking, 'client', null))]);
    }

    /** What would the client get back if they cancelled right now? Lets the app show the refund before they confirm. */
    public function cancelPreview(Request $request, int $id): JsonResponse
    {
        $booking = Booking::where('client_id', $request->user()->id)->findOrFail($id);
        $now = now('UTC')->toImmutable();
        abort_unless($booking->status === Booking::CONFIRMED, 409, 'This booking is already cancelled.');
        abort_if($booking->starts_at->lte($now), 409, 'This session has already started.');

        [$percent, $amount] = $booking->refundOutcome('client', $now);
        $hoursLeft = $now->diffInMinutes($booking->starts_at, false) / 60;

        return response()->json(['data' => [
            'isFree' => $hoursLeft >= $booking->free_cancel_hours,
            'refundPercent' => $percent,
            'refundAmount' => $amount,
            'hoursLeft' => round($hoursLeft, 1),
            'freeUntil' => SlotGenerator::iso(CarbonImmutable::instance($booking->starts_at)->subHours($booking->free_cancel_hours)),
            'summary' => PolicyService::summary($booking->free_cancel_hours, $booking->late_refund_percent),
        ]]);
    }

    /** Shared by the client and coach endpoints. Refunds are only tracked: payment happens outside the platform. */
    public static function cancelBooking(Booking $booking, string $by, ?string $reason): Booking
    {
        $now = now('UTC')->toImmutable();
        abort_unless($booking->status === Booking::CONFIRMED, 409, 'This booking is already cancelled.');
        abort_if($booking->starts_at->lte($now), 409, 'This session has already started.');

        [$percent, $amount] = $booking->refundOutcome($by, $now);

        $booking->update([
            'status' => Booking::CANCELLED,
            'cancelled_at' => $now,
            'cancelled_by' => $by,
            'cancel_reason' => $by === 'coach' ? $reason : null,
            'refund_percent' => $percent,
            'refund_amount' => $amount,
            'refund_status' => $amount > 0 ? 'owed' : 'none',
            'active_slot' => null, // frees the slot
        ]);

        BookingNotifier::cancelled($booking);

        return $booking->load('coach', 'client');
    }
}