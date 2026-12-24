<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Coach;
use App\Services\Subscriptions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SubscriptionController extends Controller
{
    public function __construct(private Subscriptions $subs) {}

    public function show(Request $request): JsonResponse
    {
        return $this->respond($this->coach($request));
    }

    public function change(Request $request): JsonResponse
    {
        $data = $request->validate(['tier' => ['required', 'in:pro,featured'], 'interval' => ['required', 'in:month,year']]);
        $coach = $this->coach($request);
        abort_unless($coach->status === Coach::STATUS_APPROVED, 403, 'Your listing is not active.');
        $this->subs->change($coach, $data['tier'], $data['interval']);

        return $this->respond($coach);
    }

    public function cancel(Request $request): JsonResponse
    {
        return $this->apply($request, ['cancel_at_period_end' => true, 'pending_tier' => null, 'pending_interval' => null]);
    }

    public function resume(Request $request): JsonResponse
    {
        return $this->apply($request, ['cancel_at_period_end' => false]);
    }

    public function clearPending(Request $request): JsonResponse
    {
        return $this->apply($request, ['pending_tier' => null, 'pending_interval' => null]);
    }

    private function apply(Request $request, array $values): JsonResponse
    {
        $coach = $this->coach($request);
        $this->subs->update($coach, $values);

        return $this->respond($coach);
    }

    private function coach(Request $request): Coach
    {
        $coach = Coach::where('user_id', $request->user()->id)->first();
        abort_unless($coach, 403, 'No coach profile is linked to this account.');

        return $coach;
    }

    private function respond(Coach $coach): JsonResponse
    {
        return response()->json(['data' => $this->subs->view($coach)]);
    }
}
