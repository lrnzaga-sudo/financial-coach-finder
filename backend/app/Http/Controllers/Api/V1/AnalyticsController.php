<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Coach;
use App\Services\Subscriptions;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class AnalyticsController extends Controller
{
    private const COLUMNS = ['impression' => 'impressions', 'view' => 'views', 'save' => 'saves'];

    /** Public. Counts each visitor once per coach and metric every 30 minutes. Stores totals only. */
    public function track(Request $request): JsonResponse
    {
        $data = $request->validate([
            'metric' => ['required', 'in:impression,view,save'],
            'ids' => ['required', 'array', 'max:50'],
            'ids.*' => ['integer', 'distinct'],
        ]);
        $column = self::COLUMNS[$data['metric']];

        foreach (Coach::approved()->whereIn('id', $data['ids'])->get() as $coach) {
            if (! Cache::add('seen:'.sha1("{$request->ip()}|{$coach->id}|{$column}"), 1, 1800)) {
                continue;
            }
            $key = ['coach_id' => $coach->id, 'day' => now($this->zone($coach))->toDateString()];
            DB::table('analytics_daily')->insertOrIgnore($key);
            DB::table('analytics_daily')->where($key)->increment($column);
        }

        return response()->json(['data' => ['ok' => true]]);
    }

    public function show(Request $request, Subscriptions $subs): JsonResponse
    {
        $days = (int) ($request->validate(['days' => ['sometimes', 'in:7,30,90']])['days'] ?? 7);
        $coach = Coach::where('user_id', $request->user()->id)->first();
        abort_unless($coach, 403, 'No coach profile is linked to this account.');
        $full = ($subs->settle($coach)->tier ?? 'free') !== 'free';
        abort_if(! $full && $days > 7, 403, 'Upgrade to Pro for 30 and 90 day analytics.');

        $zone = $this->zone($coach);
        $today = CarbonImmutable::now($zone)->startOfDay();
        $since = $today->subDays($days * 2 - 1);
        $blank = ['impressions' => 0, 'views' => 0, 'saves' => 0, 'inquiries' => 0, 'chats' => 0, 'bookings' => 0, 'value' => 0];
        $by = [];
        $add = function (string $day, string $field, $n) use (&$by, $blank) {
            $by[$day] ??= $blank;
            $by[$day][$field] += $n;
        };
        $local = fn ($utc) => CarbonImmutable::parse($utc, 'UTC')->setTimezone($zone)->toDateString();

        foreach (DB::table('analytics_daily')->where('coach_id', $coach->id)->where('day', '>=', $since->toDateString())->get() as $row) {
            foreach (self::COLUMNS as $column) {
                $add(substr($row->day, 0, 10), $column, (int) $row->$column);
            }
        }
        // The rest comes from real records, so nothing can be inflated from the browser.
        $from = $since->utc();
        foreach (DB::table('inquiries')->where('coach_id', $coach->id)->where('created_at', '>=', $from)->pluck('created_at') as $at) {
            $add($local($at), 'inquiries', 1);
        }
        $chats = DB::table('messages')->join('conversations', 'conversations.id', '=', 'messages.conversation_id')
            ->where('conversations.coach_id', $coach->id)
            ->whereRaw('messages.id = (select min(m.id) from messages m where m.conversation_id = conversations.id)')
            ->where('messages.sender_role', 'client')->where('messages.created_at', '>=', $from)
            ->pluck('messages.created_at');
        foreach ($chats as $at) {
            $add($local($at), 'chats', 1);
        }
        foreach (DB::table('bookings')->where('coach_id', $coach->id)->where('status', '!=', 'cancelled')->where('created_at', '>=', $from)->get(['created_at', 'price']) as $b) {
            $add($local($b->created_at), 'bookings', 1);
            $add($local($b->created_at), 'value', (float) $b->price);
        }

        $window = fn (int $skip) => collect(range($days - 1 + $skip, $skip))->map(function ($i) use ($today, $by, $blank) {
            $key = $today->subDays($i)->toDateString();
            $d = $by[$key] ?? $blank;

            return ['key' => $key] + $d + ['contacts' => $d['inquiries'] + $d['chats']];
        });
        $sum = fn ($series) => collect(array_keys($blank))->push('contacts')->mapWithKeys(fn ($f) => [$f => $series->sum($f)])->all();

        $series = $window(0);
        $totals = $sum($series);
        $previous = $sum($window($days));
        $deltas = collect(['views', 'impressions', 'saves', 'contacts', 'bookings', 'value'])->mapWithKeys(fn ($f) => [
            $f => $previous[$f] == 0 ? ($totals[$f] == 0 ? 0 : null) : (int) round(($totals[$f] - $previous[$f]) / $previous[$f] * 100),
        ])->all();

        if (! $full) { // booked value and trends are paid features
            $series = $series->map(fn ($d) => ['value' => 0] + $d);
            $totals['value'] = 0;
            $previous = $deltas = null;
        }

        return response()->json(['data' => compact('series', 'totals', 'previous', 'deltas')]);
    }

    private function zone(Coach $coach): string
    {
        return DB::table('coach_availabilities')->where('coach_id', $coach->id)->value('timezone') ?: 'UTC';
    }
}
