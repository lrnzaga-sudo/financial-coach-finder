<?php

use App\Http\Controllers\Api\V1\CoachController;
use App\Http\Controllers\Api\V1\Admin\ApplicationController as AdminApplicationController;
use App\Http\Controllers\Api\V1\Admin\CoachController as AdminCoachController;
use App\Http\Controllers\Api\V1\Admin\CredentialController as AdminCredentialController;
use App\Http\Controllers\Api\V1\Admin\OverviewController as AdminOverviewController;
use App\Http\Controllers\Api\V1\Admin\ReportController as AdminReportController;
use App\Http\Controllers\Api\V1\Admin\ReviewController as AdminReviewController;
use App\Http\Controllers\Api\V1\ApplicationController;
use App\Http\Controllers\Api\V1\AvailabilityController;
use App\Http\Controllers\Api\V1\BookingController;
use App\Http\Controllers\Api\V1\ConversationController;
use App\Http\Controllers\Api\V1\CoachScheduleController;
use App\Http\Controllers\Api\V1\AnalyticsController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\SubscriptionController;
use App\Http\Controllers\Api\V1\FavoriteController;
use App\Http\Controllers\Api\V1\InquiryController;
use App\Http\Controllers\Api\V1\MyInquiryController;
use App\Http\Controllers\Api\V1\MyReminderController;
use App\Http\Controllers\Api\V1\ReminderPreferenceController;
use App\Http\Controllers\Api\V1\ReportController;
use App\Http\Controllers\Api\V1\ReviewController;
use App\Http\Middleware\EnsureAdmin;
use App\Http\Controllers\Api\V1\LandingController;
use App\Http\Controllers\Api\V1\NotificationController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('landing', [LandingController::class, 'show'])
        ->middleware('throttle:60,1,landing')
        ->name('api.v1.landing');

    Route::get('coaches', [CoachController::class, 'index'])
        ->middleware('throttle:120,1,directory')
        ->name('api.v1.coaches.index');

    Route::get('coaches/filters', [CoachController::class, 'filters'])
        ->middleware('throttle:60,1,filters')
        ->name('api.v1.coaches.filters');

    Route::get('coaches/{id}', [CoachController::class, 'show'])
        ->whereNumber('id')
        ->middleware('throttle:120,1,coach-show')
        ->name('api.v1.coaches.show');

    Route::post('coaches/{id}/inquiries', [InquiryController::class, 'store'])
        ->whereNumber('id')
        ->middleware('throttle:5,10,inquiries')
        ->name('api.v1.coaches.inquiries.store');

    Route::get('coaches/{id}/reviews', [ReviewController::class, 'index'])
        ->whereNumber('id')
        ->middleware('throttle:60,1,reviews-list');

    Route::get('coaches/{id}/availability', [AvailabilityController::class, 'show'])
        ->whereNumber('id')
        ->middleware('throttle:60,1,availability');

    Route::post('coaches/events', [AnalyticsController::class, 'track'])
        ->middleware('throttle:60,1,events');

    Route::post('applications', [ApplicationController::class, 'store'])
        ->middleware(app()->isLocal() ? 'throttle:60,1,applications' : 'throttle:3,60,applications')
        ->name('api.v1.applications.store');

    Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:5,1,login');
    Route::post('auth/google', [AuthController::class, 'google'])->middleware('throttle:10,1,google');
    Route::post('auth/admin/login', [AuthController::class, 'adminLogin'])->middleware('throttle:5,1,admin-login');
    Route::post('auth/register', [AuthController::class, 'register'])->middleware('throttle:5,10,register');
    Route::post('auth/register/verify', [AuthController::class, 'verifySignup'])->middleware('throttle:10,1,signup-verify');
    Route::post('auth/register/resend', [AuthController::class, 'resendSignup'])->middleware('throttle:3,10,signup-resend');
    Route::get('auth/email/verify/{id}/{hash}', [AuthController::class, 'verify'])->middleware('throttle:10,1,verify')->name('verification.verify');
    Route::post('auth/email/verify-code', [AuthController::class, 'verifyCode'])->middleware('throttle:10,1,verify');
    Route::post('auth/forgot-password', [AuthController::class, 'forgot'])->middleware('throttle:3,10,forgot');
    Route::post('auth/reset-password', [AuthController::class, 'reset'])->middleware('throttle:5,10,reset');

    Route::middleware(['auth:sanctum', 'throttle:120,1,client'])->group(function () {
        Route::post('auth/logout', [AuthController::class, 'logout']);

        Route::middleware('throttle:5,60,reports')->whereNumber('id')->group(function () {
            Route::post('coaches/{id}/reports', [ReportController::class, 'storeForCoach']);
            Route::post('reviews/{id}/reports', [ReportController::class, 'storeForReview']);
        });

        Route::post('coaches/{id}/bookings', [BookingController::class, 'store'])
            ->whereNumber('id')
            ->middleware('throttle:10,60,book');
        Route::get('me/bookings', [BookingController::class, 'mine']);
        Route::post('me/bookings/{id}/cancel', [BookingController::class, 'cancel'])->whereNumber('id');
        Route::get('me/bookings/{id}/cancel-preview', [BookingController::class, 'cancelPreview'])->whereNumber('id');
        Route::get('me/reminders', [MyReminderController::class, 'index']);
        Route::get('me/reminder-preferences', [ReminderPreferenceController::class, 'show']);
        Route::put('me/reminder-preferences', [ReminderPreferenceController::class, 'update']);

        Route::get('me/notifications', [NotificationController::class, 'index']);
        Route::post('me/notifications/read', [NotificationController::class, 'read']);

        Route::prefix('conversations')->controller(ConversationController::class)->group(function () {
            Route::get('/', 'index');
            Route::get('unread', 'unread');
            Route::post('/', 'store')->middleware('throttle:20,60,conversation-start');
            Route::get('{id}', 'show')->whereNumber('id');
            Route::post('{id}/messages', 'send')->whereNumber('id')->middleware('throttle:10,1,message-send');
            Route::post('{id}/read', 'read')->whereNumber('id');
        });

        Route::prefix('coach')->group(function () {
            Route::get('availability', [CoachScheduleController::class, 'showAvailability']);
            Route::put('availability', [CoachScheduleController::class, 'saveAvailability']);
            Route::get('bookings', [CoachScheduleController::class, 'bookings']);
            Route::post('bookings/{id}/cancel', [CoachScheduleController::class, 'cancel'])->whereNumber('id');
            Route::post('bookings/{id}/refunded', [CoachScheduleController::class, 'markRefunded'])->whereNumber('id');
            Route::get('refunds', [CoachScheduleController::class, 'refunds']);

            Route::get('analytics', [AnalyticsController::class, 'show']);
            Route::get('subscription', [SubscriptionController::class, 'show']);
            Route::post('subscription', [SubscriptionController::class, 'change']);
            Route::post('subscription/cancel', [SubscriptionController::class, 'cancel']);
            Route::post('subscription/resume', [SubscriptionController::class, 'resume']);
            Route::delete('subscription/pending', [SubscriptionController::class, 'clearPending']);
            
            Route::get('credentials', [\App\Http\Controllers\Api\V1\CoachCredentialController::class, 'index']);
            Route::post('credentials', [\App\Http\Controllers\Api\V1\CoachCredentialController::class, 'store']);
            Route::delete('credentials/{id}', [\App\Http\Controllers\Api\V1\CoachCredentialController::class, 'destroy'])->whereNumber('id');

            Route::get('inquiries', [\App\Http\Controllers\Api\V1\CoachInquiryController::class, 'index']);
        });

        Route::middleware('throttle:20,1,review-write')->prefix('coaches/{id}/review')->whereNumber('id')->group(function () {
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

            Route::post('avatar', [AuthController::class, 'updateAvatar']);
            Route::delete('avatar', [AuthController::class, 'removeAvatar']);
        });
    });

        Route::middleware(['auth:sanctum', EnsureAdmin::class, app()->isLocal() ? 'throttle:1000,1,admin' : 'throttle:120,1,admin'])->group(function () {
        Route::prefix('admin/credentials')->group(function () {
            Route::get('/', [AdminCredentialController::class, 'index']);
            Route::post('{credential}/verify', [AdminCredentialController::class, 'verify']);
            Route::post('{credential}/reject', [AdminCredentialController::class, 'reject']);
            Route::post('{credential}/reset', [AdminCredentialController::class, 'reset']);
        });

        Route::get('admin/overview', [AdminOverviewController::class, 'overview']);
        Route::get('admin/activity', [AdminOverviewController::class, 'activity']);

        Route::get('admin/reports', [AdminReportController::class, 'index']);
        Route::post('admin/reports/{report}/resolve', [AdminReportController::class, 'resolve']);
        Route::post('admin/reports/{report}/dismiss', [AdminReportController::class, 'dismiss']);

        Route::get('admin/reviews', [AdminReviewController::class, 'index']);
        Route::post('admin/reviews/{review}/hide', [AdminReviewController::class, 'hide']);
        Route::post('admin/reviews/{review}/restore', [AdminReviewController::class, 'restore']);

        Route::get('admin/coaches', [AdminCoachController::class, 'index']);
        Route::post('admin/coaches/{coach}/suspend', [AdminCoachController::class, 'suspend']);
        Route::post('admin/coaches/{coach}/reinstate', [AdminCoachController::class, 'reinstate']);
        Route::post('admin/coaches/{coach}/link-user', [AdminCoachController::class, 'linkUser']);

        Route::prefix('admin/applications')->group(function () {
            Route::get('/', [AdminApplicationController::class, 'index']);
            Route::get('{application}', [AdminApplicationController::class, 'show'])->whereNumber('application');
            Route::post('{application}/approve', [AdminApplicationController::class, 'approve'])->whereNumber('application');
            Route::post('{application}/reject', [AdminApplicationController::class, 'reject'])->whereNumber('application');
            Route::post('{application}/reopen', [AdminApplicationController::class, 'reopen'])->whereNumber('application');
        });
    });
});