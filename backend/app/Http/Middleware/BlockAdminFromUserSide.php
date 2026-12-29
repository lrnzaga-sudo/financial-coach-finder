<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class BlockAdminFromUserSide
{
    public function handle(Request $request, Closure $next)
    {
        $allowed = $request->is('api/v1/admin/*', 'api/v1/auth/*')
            || ($request->isMethod('GET') && $request->is('api/v1/me'));

        abort_if(! $allowed && $request->user('sanctum')?->is_admin, 403, 'Admin accounts can only use the admin area.');

        return $next($request);
    }
}