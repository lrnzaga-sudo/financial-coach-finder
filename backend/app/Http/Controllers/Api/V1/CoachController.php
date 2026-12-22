<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\IndexCoachesRequest;
use App\Http\Resources\CoachCardResource;
use App\Http\Resources\CoachProfileResource;
use App\Models\Coach;
use App\Services\CoachDirectory;
use Illuminate\Http\JsonResponse;

class CoachController extends Controller
{
    public function index(IndexCoachesRequest $request, CoachDirectory $directory): JsonResponse
    {
        return CoachCardResource::collection($directory->paginate($request->filters()))
            ->response()
            ->header('Cache-Control', 'public, max-age=30');
    }

    public function filters(CoachDirectory $directory): JsonResponse
    {
        return response()
            ->json(['data' => $directory->filterOptions()])
            ->header('Cache-Control', 'public, max-age=60');
    }

    public function show(int $id): JsonResponse
    {
        $coach = Coach::approved()
            ->with(['specialties', 'languages', 'verifiedCredentials'])
            ->findOrFail($id);

        return (new CoachProfileResource($coach))
            ->response()
            ->header('Cache-Control', 'public, max-age=30');
    }
}
