<?php

use App\Http\Controllers\Api\V1\CoachController;
use App\Http\Controllers\Api\V1\LandingController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('landing', [LandingController::class, 'show'])
        ->middleware('throttle:60,1')
        ->name('api.v1.landing');

    Route::get('coaches', [CoachController::class, 'index'])
        ->middleware('throttle:120,1')
        ->name('api.v1.coaches.index');

    Route::get('coaches/filters', [CoachController::class, 'filters'])
        ->middleware('throttle:60,1')
        ->name('api.v1.coaches.filters');

    Route::get('coaches/{id}', [CoachController::class, 'show'])
        ->whereNumber('id')
        ->middleware('throttle:120,1')
        ->name('api.v1.coaches.show');
});
