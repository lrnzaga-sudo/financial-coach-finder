<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class NotificationController extends Controller
{
    public function index(Request $request)
    {
        $mine = DB::table('user_notifications')->where('user_id', $request->user()->id);

        return response()->json([
            'unread' => (clone $mine)->whereNull('read_at')->count(),
            'data' => $mine->orderByDesc('updated_at')->orderByDesc('id')->limit(50)->get()->map(fn ($n) => [
                'id' => $n->id,
                'type' => $n->type,
                'title' => $n->title,
                'link' => $n->link,
                'read' => $n->read_at !== null,
                'at' => CarbonImmutable::parse($n->updated_at, 'UTC')->toIso8601String(),
            ]),
        ]);
    }

    /** Send id for one notification, or nothing to mark all. */
    public function read(Request $request)
    {
        $id = $request->validate(['id' => ['sometimes', 'integer']])['id'] ?? null;
        DB::table('user_notifications')->where('user_id', $request->user()->id)->whereNull('read_at')
            ->when($id, fn ($q) => $q->where('id', $id))
            ->update(['read_at' => now()]);

        return response()->json(['data' => ['ok' => true]]);
    }
}