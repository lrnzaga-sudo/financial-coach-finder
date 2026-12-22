<?php

use App\Http\Controllers\Api\V1\CoachController;
use App\Http\Controllers\Api\V1\Admin\ApplicationController as AdminApplicationController;
use App\Http\Controllers\Api\V1\Admin\CredentialController as AdminCredentialController;
use App\Http\Controllers\Api\V1\ApplicationController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\FavoriteController;
use App\Http\Controllers\Api\V1\InquiryController;
use App\Http\Controllers\Api\V1\MyInquiryController;
use App\Http\Controllers\Api\V1\ReviewController;
use App\Http\Middleware\EnsureAdmin;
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

    Route::post('coaches/{id}/inquiries', [InquiryController::class, 'store'])
        ->whereNumber('id')
        ->middleware('throttle:5,10')
        ->name('api.v1.coaches.inquiries.store');

    Route::get('coaches/{id}/reviews', [ReviewController::class, 'index'])
        ->whereNumber('id')
        ->middleware('throttle:60,1');

    Route::post('applications', [ApplicationController::class, 'store'])
        ->middleware('throttle:3,60')
        ->name('api.v1.applications.store');

    Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
    Route::post('auth/register', [AuthController::class, 'register'])->middleware('throttle:5,10');

    Route::middleware(['auth:sanctum', 'throttle:120,1'])->group(function () {
        Route::post('auth/logout', [AuthController::class, 'logout']);

        Route::middleware('throttle:20,1')->prefix('coaches/{id}/review')->whereNumber('id')->group(function () {
            Route::get('/', [ReviewController::class, 'show']);
            Route::put('/', [ReviewController::class, 'upsert']);
            Route::delete('/', [ReviewController::class, 'destroy']);
        });

        Route::prefix('me')->group(function () {
            Route::get('/', [AuthController::class, 'me']);
            Route::patch('/', [AuthController::class, 'update']);
            Route::delete('/', [AuthController::class, 'destroy']);

            Route::get('favorites', [FavoriteController::class, 'index']);
            Route::post('favorites/merge', [FavoriteController::class, 'merge']);
            Route::put('favorites/{id}', [FavoriteController::class, 'store'])->whereNumber('id');
            Route::delete('favorites/{id}', [FavoriteController::class, 'destroy'])->whereNumber('id');

            Route::get('inquiries', [MyInquiryController::class, 'index']);
            Route::delete('inquiries/{id}', [MyInquiryController::class, 'destroy'])->whereNumber('id');
        });
    });

    Route::middleware(['auth:sanctum', EnsureAdmin::class, 'throttle:120,1'])->group(function () {
        Route::prefix('admin/credentials')->group(function () {
            Route::get('/', [AdminCredentialController::class, 'index']);
            Route::post('{credential}/verify', [AdminCredentialController::class, 'verify']);
            Route::post('{credential}/reject', [AdminCredentialController::class, 'reject']);
            Route::post('{credential}/reset', [AdminCredentialController::class, 'reset']);
        });

        Route::prefix('admin/applications')->group(function () {
            Route::get('/', [AdminApplicationController::class, 'index']);
            Route::get('{application}', [AdminApplicationController::class, 'show'])->whereNumber('application');
            Route::post('{application}/approve', [AdminApplicationController::class, 'approve'])->whereNumber('application');
            Route::post('{application}/reject', [AdminApplicationController::class, 'reject'])->whereNumber('application');
            Route::post('{application}/reopen', [AdminApplicationController::class, 'reopen'])->whereNumber('application');
        });
    });
});