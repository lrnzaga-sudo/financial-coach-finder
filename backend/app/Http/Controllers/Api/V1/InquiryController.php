<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\StoreInquiryRequest;
use App\Mail\CoachInquiryMail;
use App\Models\Coach;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class InquiryController extends Controller
{
    public function store(StoreInquiryRequest $request, int $id): JsonResponse
    {
        $coach = Coach::approved()->findOrFail($id);

        $inquiry = $coach->inquiries()->create(
            $request->safe()->only(['name', 'email', 'message']) + ['user_id' => Auth::guard('sanctum')->id()]
        );

        $status = 'failed';
        if ($coach->email) {
            try {
                Mail::to($coach->email)->send(new CoachInquiryMail($inquiry->setRelation('coach', $coach)));
                $status = 'sent';
            } catch (Throwable $e) {
                Log::error('Inquiry email failed', ['inquiry' => $inquiry->id, 'error' => $e->getMessage()]);
            }
        }

        $inquiry->update(['status' => $status, 'emailed_at' => $status === 'sent' ? now() : null]);

        // The message is saved either way, so the visitor is never asked to resend it.
        return response()->json(['data' => [
            'id' => $inquiry->id,
            'coachId' => $coach->id,
            'status' => $status,
            'createdAt' => $inquiry->created_at->toIso8601String(),
        ]], 201);
    }
}