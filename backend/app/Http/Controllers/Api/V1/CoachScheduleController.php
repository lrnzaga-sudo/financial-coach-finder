<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\SaveAvailabilityRequest;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use App\Models\Coach;
use App\Models\CoachAvailability;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** A coach manages their own hours and bookings. The account must be linked to a coach by an admin. */
class CoachScheduleController extends Controller
{
    private function coach(Request $request): Coach
    {
        $coach = Coach::where('user_id', $request->user()->id)->first();
        abort_unless($coach, 403, 'No coach profile is linked to this account.');

        return $coach;
    }

    public function showAvailability(Request $request): JsonResponse
    {
        $rules = CoachAvailability::where('coach_id', $this->coach($request)->id)->first();

        return response()->json(['data' => $rules?->toRules()]);
    }

    public function saveAvailability(SaveAvailabilityRequest $request): JsonResponse
    {
        $rules = CoachAvailability::updateOrCreate(['coach_id' => $this->coach($request)->id], $request->attributesForModel());

        return response()->json(['data' => $rules->toRules()]);
    }

    public function bookings(Request $request): JsonResponse
    {
        $items = Booking::with('coach:id,name,photo_url', 'client:id,name')
            ->where('coach_id', $this->coach($request)->id)
            ->orderByDesc('starts_at')->limit(200)->get();

        return response()->json(['data' => BookingResource::collection($items)]);
    }

    /** Refunds the coach owes or has sent, with totals. Payment itself happens outside the platform. */
    public function refunds(Request $request): JsonResponse
    {
        $query = Booking::where('coach_id', $this->coach($request)->id)->whereIn('refund_status', ['owed', 'refunded']);
        $items = (clone $query)->with('coach:id,name,photo_url', 'client:id,name')->orderByDesc('cancelled_at')->limit(200)->get();

        return response()->json([
            'data' => BookingResource::collection($items),
            'totals' => [
                'owed' => round((float) (clone $query)->where('refund_status', 'owed')->sum('refund_amount'), 2),
                'refunded' => round((float) (clone $query)->where('refund_status', 'refunded')->sum('refund_amount'), 2),
            ],
        ]);
    }

    public function cancel(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:500']]);
        $booking = Booking::where('coach_id', $this->coach($request)->id)->findOrFail($id);

        return response()->json(['data' => new BookingResource(BookingController::cancelBooking($booking, 'coach', trim($data['reason'])))]);
    }

    public function markRefunded(Request $request, int $id): JsonResponse
    {
        $booking = Booking::where('coach_id', $this->coach($request)->id)->findOrFail($id);
        abort_unless($booking->refund_status === 'owed', 409, 'No refund is owed for this booking.');

        $booking->update(['refund_status' => 'refunded', 'refunded_at' => now()]);

        return response()->json(['data' => new BookingResource($booking->load('coach', 'client'))]);
    }
}