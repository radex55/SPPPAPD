<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LoginThrottle;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class AuthController extends Controller
{
    private const MAX_FAILED_ATTEMPTS = 5;

    private const LOCK_MINUTES = 1440;

    private const TOKEN_VALID_DAYS = 30;

    public function login(Request $request): JsonResponse
    {
        $validator = Validator::make(
            $request->all(),
            [
                'username' => ['required', 'string', 'max:255'],
                'password' => ['required', 'string', 'max:255'],
                'device_id' => ['required', 'uuid'],
                'device_name' => ['nullable', 'string', 'max:100'],
            ],
            [
                'username.required' => 'Kolom username wajib diisi.',
                'username.string' => 'Kolom username harus berupa teks.',
                'username.max' => 'Kolom username maksimal 255 karakter.',
                'password.required' => 'Kolom password wajib diisi.',
                'password.string' => 'Kolom password harus berupa teks.',
                'password.max' => 'Kolom password maksimal 255 karakter.',
                'device_id.required' => 'Identitas perangkat wajib diisi.',
                'device_id.uuid' => 'Identitas perangkat harus berupa UUID yang valid.',
                'device_name.string' => 'Nama perangkat harus berupa teks.',
                'device_name.max' => 'Nama perangkat maksimal 100 karakter.',
            ]
        );

        if ($validator->fails()) {
            return ApiResponse::error(
                implode(' ', $validator->errors()->all()),
                $validator->errors()->toArray(),
                422
            );
        }

        $credentials = $validator->validated();

        $username = mb_strtolower(trim($credentials['username']));

        $tenantClient = $request->attributes->get('tenantClient');

        if (! $tenantClient) {
            return ApiResponse::error(
                'Tenant tidak valid.',
                null,
                401
            );
        }

        // Cari akun terlebih dahulu agar login dengan username
        // dan email untuk akun yang sama menggunakan penghitung yang sama.
        $user = User::query()
            ->where(function ($query) use ($username) {
                $query
                    ->whereRaw('LOWER(username) = ?', [$username])
                    ->orWhereRaw('LOWER(email) = ?', [$username]);
            })
            ->first();

        $throttleIdentity = $user
            ? 'user:'.$user->getKey()
            : 'identifier:'.$username;

        $usernameHash = hash('sha256', $throttleIdentity);

        // Membuat record menggunakan Eloquent.
        // Unique index pada username_hash melindungi dari duplikasi.
        LoginThrottle::query()->firstOrCreate(
            ['username_hash' => $usernameHash],
            ['failed_attempts' => 0]
        );

        $result = DB::transaction(function () use (
            $user,
            $usernameHash,
            $credentials,
            $tenantClient
        ) {
            // Kunci record selama proses pemeriksaan dan perubahan counter.
            $throttle = LoginThrottle::query()
                ->where('username_hash', $usernameHash)
                ->lockForUpdate()
                ->firstOrFail();

            $now = now();

            if (
                $throttle->locked_until !== null
                && $now->lt($throttle->locked_until)
            ) {
                return [
                    'status' => 'locked',
                    'locked_until' => $throttle->locked_until,
                ];
            }

            // Reset penghitung jika masa blokir telah berakhir.
            if (
                $throttle->locked_until !== null
                && $now->gte($throttle->locked_until)
            ) {
                $throttle->failed_attempts = 0;
                $throttle->locked_until = null;
            }

            if (
                ! $user
                || ! Hash::check($credentials['password'], $user->password)
            ) {
                $failedAttempts = $throttle->failed_attempts + 1;

                $lockedUntil = $failedAttempts >= self::MAX_FAILED_ATTEMPTS
                    ? $now->copy()->addMinutes(self::LOCK_MINUTES)
                    : null;

                $throttle->failed_attempts = $failedAttempts;
                $throttle->locked_until = $lockedUntil;
                $throttle->last_attempt_at = $now;
                $throttle->save();

                return [
                    'status' => $lockedUntil ? 'locked' : 'invalid',
                    'locked_until' => $lockedUntil,
                ];
            }

            // Akun GOD tidak diperbolehkan menggunakan REST API.
            if ($user->hasRole('god')) {
                return [
                    'status' => 'forbidden',
                ];
            }

            // Akun nonaktif tidak diperbolehkan menggunakan REST API.
            if (! $user->is_active) {
                $throttle->failed_attempts = 0;
                $throttle->locked_until = null;
                $throttle->last_attempt_at = $now;
                $throttle->save();

                return [
                    'status' => 'inactive',
                ];
            }

            // Login berhasil: reset penghitung, tetapi pertahankan record.
            $throttle->failed_attempts = 0;
            $throttle->locked_until = null;
            $throttle->last_attempt_at = $now;
            $throttle->save();

            // Satu identitas token untuk satu tenant dan satu perangkat.
            $tokenName = sprintf(
                'tenant:%s:device:%s',
                $tenantClient->getKey(),
                $credentials['device_id']
            );

            // Cabut token lama dari perangkat yang sama saja.
            $user->tokens()
                ->where('name', $tokenName)
                ->delete();

            // Buat token baru dengan masa berlaku 30 hari.
            $token = $user->createToken(
                $tokenName,
                ['*'],
                $now->copy()->addDays(self::TOKEN_VALID_DAYS)
            );

            return [
                'status' => 'success',
                'user' => $user,
                'access_token' => $token->plainTextToken,
                'device_name' => $credentials['device_name'] ?? null,
                'expires_at' => $now->copy()->addDays(self::TOKEN_VALID_DAYS),
            ];
        });

        if ($result['status'] === 'locked') {
            $retryAfter = max(
                1,
                (int) ceil(
                    now()->diffInSeconds($result['locked_until'], false)
                )
            );

            return ApiResponse::error(
                'Username diblokir sementara karena lima kali gagal login. Silakan coba kembali setelah 24 jam.',
                null,
                401,
                ['Retry-After' => (string) $retryAfter]
            );
        }

        if ($result['status'] === 'invalid') {
            return ApiResponse::error(
                'Username atau password salah.',
                null,
                401
            );
        }

        if ($result['status'] === 'forbidden') {
            return ApiResponse::error(
                'Akun ini tidak diizinkan menggunakan REST API.',
                null,
                403
            );
        }

        if ($result['status'] === 'inactive') {
            return ApiResponse::error(
                'Akun Anda telah dinonaktifkan. Silakan hubungi administrator.',
                null,
                403
            );
        }

        return ApiResponse::success(
            'Login berhasil.',
            [
                'access_token' => $result['access_token'],
                'token_type' => 'Bearer',
                'expires_at' => $result['expires_at']->toIso8601String(),
                'device' => [
                    'id' => $credentials['device_id'],
                    'name' => $result['device_name'],
                ],
                'user' => $this->userData($result['user']),
            ]
        );
    }

    public function me(Request $request): JsonResponse
    {
        return ApiResponse::success(
            'Data pengguna berhasil diambil.',
            $this->userData($request->user())
        );
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return ApiResponse::success('Logout berhasil.');
    }

    private function userData(User $user): array
    {
        return [
            'id' => $user->id,
            'nama' => $user->nama,
            'username' => $user->username,
            'email' => $user->email,
            'perangkat_daerah_id' => $user->perangkat_daerah_id,
            'roles' => $user->getRoleNames()->values()->all(),
        ];
    }
}
