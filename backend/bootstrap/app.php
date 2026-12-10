<?php

use App\Http\Middleware\RejectGodFromApi;
use App\Http\Middleware\ValidateTenantToken;
use App\Support\ApiResponse;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->trustProxies(at: '*');

        $middleware->alias([
            'tenant' => ValidateTenantToken::class,
            'reject.god' => RejectGodFromApi::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        $exceptions->render(function (
            Throwable $exception,
            Request $request
        ) {
            if (! $request->is('api/*')) {
                return null;
            }

            if ($exception instanceof ValidationException) {
                return ApiResponse::error(
                    implode(' ', $exception->validator->errors()->all()),
                    $exception->errors(),
                    422
                );
            }

            if ($exception instanceof AuthenticationException) {
                return ApiResponse::error(
                    'Autentikasi diperlukan atau token tidak valid.',
                    null,
                    401
                );
            }

            if ($exception instanceof AuthorizationException) {
                return ApiResponse::error(
                    'Anda tidak memiliki hak akses untuk melakukan tindakan ini.',
                    null,
                    403
                );
            }

            if (
                $exception instanceof ModelNotFoundException
                || $exception instanceof NotFoundHttpException
            ) {
                return ApiResponse::error(
                    'Data atau endpoint tidak ditemukan.',
                    null,
                    404
                );
            }

            if ($exception instanceof HttpExceptionInterface) {
                $status = $exception->getStatusCode();

                $message = match ($status) {
                    401 => 'Autentikasi diperlukan atau token tidak valid.',
                    403 => 'Anda tidak memiliki hak akses.',
                    404 => 'Data atau endpoint tidak ditemukan.',
                    405 => 'Metode HTTP tidak diizinkan.',
                    429 => 'Terlalu banyak permintaan. Silakan coba kembali nanti.',
                    default => 'Permintaan tidak dapat diproses.',
                };

                return ApiResponse::error(
                    $message,
                    null,
                    $status
                );
            }

            report($exception);

            return ApiResponse::error(
                'Terjadi kesalahan pada server.',
                null,
                500
            );
        });
    })->create();
