<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\CoachCardResource;
use App\Models\Coach;
use App\Models\Favorite;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    public function index(Request $request)
    {
        $rows = Favorite::where('user_id', $request->user()->id)->latest()->get(['coach_id', 'created_at']);
        $ids = $rows->pluck('coach_id');

        $coaches = Coach::approved()->with(['specialties', 'languages'])->whereIn('id', $ids)->get()->keyBy('id');
        $ordered = $ids->map(fn ($id) => $coaches->get($id))->filter()->values();

        return CoachCardResource::collection($ordered)->additional(['meta' => [
            'ids' => $ordered->pluck('id'),
            'savedAt' => $rows->mapWithKeys(fn ($r) => [$r->coach_id => $r->created_at->toIso8601String()]),
        ]]);
    }

    public function store(Request $request, int $id): JsonResponse
    {
        Coach::approved()->findOrFail($id);
        Favorite::firstOrCreate(['user_id' => $request->user()->id, 'coach_id' => $id]);

        return response()->json(['data' => ['coachId' => $id, 'saved' => true]]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        Favorite::where(['user_id' => $request->user()->id, 'coach_id' => $id])->delete();

        return response()->json(['data' => ['coachId' => $id, 'saved' => false]]);
    }

    /** Adds favorites saved in the browser before sign-in. Never removes existing ones. */
    public function merge(Request $request): JsonResponse
    {
        $data = $request->validate(['coachIds' => ['required', 'array', 'max:100'], 'coachIds.*' => ['integer']]);

        Coach::approved()->whereIn('id', $data['coachIds'])->pluck('id')->each(
            fn ($id) => Favorite::firstOrCreate(['user_id' => $request->user()->id, 'coach_id' => $id])
        );

        return $this->index($request)->response();
    }
}