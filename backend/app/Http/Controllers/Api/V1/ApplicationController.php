<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\StoreApplicationRequest;
use App\Models\CoachApplication;
use Illuminate\Http\JsonResponse;

class ApplicationController extends Controller
{
    /** Public coach onboarding form. Nothing is published until an admin approves it. */
    public function store(StoreApplicationRequest $request): JsonResponse
    {
        $application = CoachApplication::create($request->attributesForModel());

        return response()->json(['data' => [
            'id' => $application->id,
            'status' => $application->status,
            'submittedAt' => $application->created_at->toIso8601String(),
        ]], 201);
    }
}