<?php

namespace App\Http\Middleware;

use App\Models\ApiClient;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ValidateTenantToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $plainToken = $request->header('X-Tenant-Token');

        if (
            ! is_string($plainToken)
            || $plainToken === ''
            || strlen($plainToken) > 512
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Tenant token tidak valid atau tidak tersedia.',
            ], 401);
        }

        $tokenHash = hash('sha256', $plainToken);

        $client = ApiClient::query()
            ->where('token_hash', $tokenHash)
            ->first();

        if (
            ! $client
            || ! hash_equals($client->token_hash, $tokenHash)
            || ! $client->isValid()
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Tenant token tidak valid atau tidak tersedia.',
            ], 401);
        }

        $client->forceFill([
            'last_used_at' => now(),
        ])->saveQuietly();

        $request->attributes->set('tenantClient', $client);

        return $next($request);
    }
}
