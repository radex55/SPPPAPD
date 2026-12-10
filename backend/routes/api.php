<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PerangkatDaerahController;
use App\Http\Controllers\Api\PermintaanController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Authentication
|--------------------------------------------------------------------------
*/

Route::middleware(['tenant', 'throttle:10,1'])->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
});

/*
|--------------------------------------------------------------------------
| Authenticated API
|--------------------------------------------------------------------------
*/

Route::middleware([
    'tenant',
    'auth:sanctum',
    'reject.god',
])->group(function () {

    // Authentication
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/user', [AuthController::class, 'me']);

    /*
    |--------------------------------------------------------------------------
    | User Management
    |--------------------------------------------------------------------------
    */

    Route::get('/users', [UserController::class, 'index']);
    Route::post('/users', [UserController::class, 'store']);
    Route::get('/users/{user}', [UserController::class, 'show']);
    Route::put('/users/{user}', [UserController::class, 'update']);
    Route::patch('/users/{user}', [UserController::class, 'update']);
    Route::delete('/users/{user}', [UserController::class, 'destroy']);

    Route::patch(
        '/users/{user}/status',
        [UserController::class, 'updateStatus']
    );

    Route::patch(
        '/users/{user}/role',
        [UserController::class, 'updateRole']
    );

    Route::patch(
        '/users/{user}/password',
        [UserController::class, 'resetPassword']
    );

    /*
    |--------------------------------------------------------------------------
    | Perangkat Daerah
    |--------------------------------------------------------------------------
    */
    
    Route::get('/perangkat-daerah', [PerangkatDaerahController::class, 'index']);
    Route::post('/perangkat-daerah', [PerangkatDaerahController::class, 'store']);
    Route::get('/perangkat-daerah/{perangkatDaerah}', [PerangkatDaerahController::class, 'show']);
    Route::put('/perangkat-daerah/{perangkatDaerah}', [PerangkatDaerahController::class, 'update']);
    Route::patch('/perangkat-daerah/{perangkatDaerah}', [PerangkatDaerahController::class, 'update']);
    Route::delete('/perangkat-daerah/{perangkatDaerah}', [PerangkatDaerahController::class, 'destroy']);

    /*
    |--------------------------------------------------------------------------
    | Permintaan
    |--------------------------------------------------------------------------
    */

    Route::get(
        '/permintaan',
        [PermintaanController::class, 'index']
    );

    Route::post(
        '/permintaan',
        [PermintaanController::class, 'store']
    );

    Route::get(
        '/permintaan/{permintaan}',
        [PermintaanController::class, 'show']
    );

    Route::put(
        '/permintaan/{permintaan}',
        [PermintaanController::class, 'update']
    );

    Route::patch(
        '/permintaan/{permintaan}',
        [PermintaanController::class, 'update']
    );

    Route::delete(
        '/permintaan/{permintaan}',
        [PermintaanController::class, 'destroy']
    );

    // Operator: submit atau resubmit
    Route::post(
        '/permintaan/{permintaan}/submit',
        [PermintaanController::class, 'submit']
    );

    // Admin: verifikasi dan penolakan
    Route::post(
        '/permintaan/{permintaan}/verify',
        [PermintaanController::class, 'verify']
    );

    Route::post(
        '/permintaan/{permintaan}/reject',
        [PermintaanController::class, 'reject']
    );

    // Admin: administrasi permintaan
    Route::patch(
        '/permintaan/{permintaan}/priority',
        [PermintaanController::class, 'updatePriority']
    );

    Route::patch(
        '/permintaan/{permintaan}/developer',
        [PermintaanController::class, 'assignDeveloper']
    );

    // Developer: pelaksanaan pekerjaan
    Route::post(
        '/permintaan/{permintaan}/start',
        [PermintaanController::class, 'start']
    );

    Route::post(
        '/permintaan/{permintaan}/complete',
        [PermintaanController::class, 'complete']
    );

    Route::post(
        '/permintaan/{permintaan}/progress-notes',
        [PermintaanController::class, 'addProgressNote']
    );

    // Riwayat dan lampiran
    Route::get(
        '/permintaan/{permintaan}/history',
        [PermintaanController::class, 'history']
    );

    Route::get(
        '/permintaan/{permintaan}/attachments/{mediaId}/download',
        [PermintaanController::class, 'downloadAttachment']
    )->whereNumber('mediaId')
        ->name('api.permintaan.attachments.download');

});
