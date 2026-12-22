<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\LandingService;
use Illuminate\Http\JsonResponse;

class LandingController extends Controller
{
    public function show(LandingService $landing): JsonResponse
    {
        return response()
            ->json(['data' => $landing->payload()])
            ->header('Cache-Control', 'public, max-age=60');
    }
}