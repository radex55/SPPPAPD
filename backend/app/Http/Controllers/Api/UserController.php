<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\UserDeletionService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    private const ALLOWED_ROLES = [
        'admin',
        'developer',
        'operator',
    ];

    /**
     * Daftar pengguna.
     */
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', User::class);

        // Ambil parameter query secara langsung.
        $filters = $request->query();

        // Normalisasi parameter kosong dan spasi.
        foreach (['search', 'role', 'is_active'] as $field) {
            if (
                isset($filters[$field])
                && is_string($filters[$field])
                && trim($filters[$field]) === ''
            ) {
                $filters[$field] = null;
            }
        }

        // Normalisasi search dan role.
        if (isset($filters['search'])) {
            $filters['search'] = trim($filters['search']);
        }

        if (isset($filters['role'])) {
            $filters['role'] = strtolower(trim($filters['role']));
        }

        // Normalisasi boolean agar TRUE/FALSE juga diterima.
        if (isset($filters['is_active']) && is_string($filters['is_active'])) {
            $filters['is_active'] = match (strtolower(trim($filters['is_active']))) {
                'true', '1' => true,
                'false', '0' => false,
                default => $filters['is_active'],
            };
        }

        // Validasi parameter query.
        $validated = Validator::make($filters, [
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'search' => ['nullable', 'string', 'max:100'],
            'role' => ['nullable', 'string', Rule::in(self::ALLOWED_ROLES)],
            'is_active' => ['nullable', 'boolean'],
        ])->validate();

        $perPage = (int) ($validated['per_page'] ?? 15);

        $query = User::query()
            ->whereDoesntHave('roles', function ($builder) {
                $builder->where('name', 'god')
                    ->where('guard_name', 'web');
            })
            ->with(['roles', 'perangkatDaerah']);

        // Filter pencarian.
        $search = $validated['search'] ?? null;

        if ($search !== null) {
            $query->where(function ($builder) use ($search) {
                $builder
                    ->where('nama', 'like', "%{$search}%")
                    ->orWhere('username', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        // Filter role.
        $role = $validated['role'] ?? null;

        if ($role !== null) {
            $query->whereHas('roles', function ($builder) use ($role) {
                $builder->where('name', $role)
                    ->where('guard_name', 'web');
            });
        }

        // Filter status aktif.
        if (
            array_key_exists('is_active', $validated)
            && $validated['is_active'] !== null
        ) {
            $query->where('is_active', $validated['is_active']);
        }

        $users = $query
            ->orderBy('nama')
            ->paginate($perPage);

        return ApiResponse::success(
            'Daftar pengguna berhasil diambil.',
            [
                'items' => collect($users->items())
                    ->map(fn (User $user) => $this->formatUser($user))
                    ->values(),
            ],
            [
                'current_page' => $users->currentPage(),
                'last_page' => $users->lastPage(),
                'per_page' => $users->perPage(),
                'total' => $users->total(),
            ]
        );
    }

    /**
     * Membuat pengguna.
     */
    public function store(Request $request): JsonResponse
    {
        Gate::authorize('create', User::class);

        $validated = $request->validate([
            'nama' => ['required', 'string', 'max:255'],
            'username' => [
                'required',
                'string',
                'max:50',
                'alpha_dash',
                'unique:users,username',
            ],
            'email' => [
                'required',
                'email',
                'max:255',
                'unique:users,email',
            ],
            'password' => [
                'required',
                'string',
                'min:12',
                'confirmed',
            ],
            'role' => [
                'required',
                'string',
                Rule::in(self::ALLOWED_ROLES),
            ],
            'perangkat_daerah_id' => [
                Rule::requiredIf(
                    fn () => $request->input('role') === 'operator'
                ),
                'nullable',
                'integer',
                'exists:perangkat_daerah,id',
            ],
        ]);

        $user = DB::transaction(function () use ($validated) {
            $user = User::create([
                'nama' => $validated['nama'],
                'username' => $validated['username'],
                'email' => $validated['email'],
                'password' => $validated['password'],
                'perangkat_daerah_id' =>
                    $validated['perangkat_daerah_id'] ?? null,
            ]);

            $user->syncRoles($validated['role']);

            return $user;
        });

        $user->load(['roles', 'perangkatDaerah']);

        return ApiResponse::success(
            'Pengguna berhasil dibuat.',
            $this->formatUser($user),
            null,
            201
        );
    }

    /**
     * Detail pengguna.
     */
    public function show(User $user): JsonResponse
    {
        Gate::authorize('view', $user);

        $user->load(['roles', 'perangkatDaerah']);

        return ApiResponse::success(
            'Detail pengguna berhasil diambil.',
            $this->formatUser($user)
        );
    }

    /**
     * Mengubah data umum pengguna.
     *
     * Role, password, dan status hanya boleh diubah
     * melalui endpoint khusus masing-masing.
     */
    public function update(Request $request, User $user): JsonResponse
    {
        Gate::authorize('update', $user);

        // Pastikan field khusus tidak dikirim melalui endpoint ini.
        $forbiddenFields = [
            'status',
            'is_active',
            'role',
            'password',
        ];

        $rules = [
            'nama' => [
                'sometimes',
                'required',
                'string',
                'max:255',
            ],
            'username' => [
                'sometimes',
                'required',
                'string',
                'max:50',
                'alpha_dash',
                Rule::unique('users', 'username')->ignore($user->id),
            ],
            'email' => [
                'sometimes',
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
        ];

        // Periksa role pengguna saat ini.
        $isOperator = $user->hasRole('operator');

        if ($isOperator) {
            // Jika dikirim, perangkat_daerah_id wajib valid.
            // Jika tidak dikirim, gunakan perangkat daerah yang sudah tersimpan.
            $rules['perangkat_daerah_id'] = [
                'sometimes',
                'required',
                'integer',
                'exists:perangkat_daerah,id',
            ];
        } else {
            // Role selain operator tidak boleh mengirim perangkat_daerah_id.
            $rules['perangkat_daerah_id'] = [
                'prohibited',
            ];
        }

        // Field khusus wajib tidak ada dalam request.
        foreach ($forbiddenFields as $field) {
            $rules[$field] = ['missing'];
        }

        $validated = $request->validate($rules);

        // Pastikan akun non-operator tidak memiliki perangkat daerah.
        if (! $isOperator) {
            $user->perangkat_daerah_id = null;
        }

        $user->fill(
            collect($validated)
                ->only(['nama', 'username', 'email', 'perangkat_daerah_id'])
                ->all()
        );

        $user->save();

        $user->load(['roles', 'perangkatDaerah']);

        return ApiResponse::success(
            'Data pengguna berhasil diperbarui.',
            $this->formatUser($user)
        );
    }

    /**
     * Menghapus pengguna.
     *
     * Pengguna yang memiliki relasi data tidak boleh dihapus.
     */
    public function destroy(
        UserDeletionService $deletionService,
        User $user
    ): JsonResponse {
        Gate::authorize('delete', $user);

        $deleted = $deletionService->delete($user);

        if (! $deleted) {
            return ApiResponse::error(
                'Pengguna tidak dapat dihapus karena masih memiliki data permintaan atau riwayat. Nonaktifkan akun sebagai gantinya.',
                null,
                409
            );
        }

        return ApiResponse::success(
            'Pengguna berhasil dihapus.'
        );
    }

    /**
     * Mengaktifkan atau menonaktifkan pengguna.
     */
    public function updateStatus(
        Request $request,
        User $user
    ): JsonResponse {
        Gate::authorize('updateStatus', $user);

        $validated = $request->validate([
            'is_active' => ['required', 'boolean'],
        ]);

        $user->is_active = $validated['is_active'];
        $user->save();

        if (! $user->is_active) {
            $user->tokens()->delete();
        }

        $user->load(['roles', 'perangkatDaerah']);

        return ApiResponse::success(
            $user->is_active
                ? 'Akun pengguna berhasil diaktifkan.'
                : 'Akun pengguna berhasil dinonaktifkan. Seluruh token pengguna telah dicabut.',
            $this->formatUser($user)
        );
    }
    
    /**
     * Mengubah role pengguna.
     */
    public function updateRole(
        Request $request,
        User $user
    ): JsonResponse {
        Gate::authorize('updateRole', $user);

        $role = $request->input('role');

        $rules = [
            'role' => [
                'required',
                'string',
                Rule::in(self::ALLOWED_ROLES),
            ],
            'nama' => ['missing'],
            'username' => ['missing'],
            'email' => ['missing'],
            'password' => ['missing'],
            'status' => ['missing'],
            'is_active' => ['missing'],
        ];

        if ($role === 'operator') {
            $rules['perangkat_daerah_id'] = [
                'required',
                'integer',
                'exists:perangkat_daerah,id',
            ];
        } else {
            $rules['perangkat_daerah_id'] = [
                'missing',
            ];
        }

        $validated = $request->validate($rules);

        DB::transaction(function () use ($user, $validated) {
            $user->syncRoles($validated['role']);

            if ($validated['role'] === 'operator') {
                $user->perangkat_daerah_id =
                    $validated['perangkat_daerah_id'];
            } else {
                $user->perangkat_daerah_id = null;
            }

            $user->save();

            // Cabut token lama setelah perubahan role.
            $user->tokens()->delete();
        });

        $user->load(['roles', 'perangkatDaerah']);

        return ApiResponse::success(
            'Role pengguna berhasil diperbarui. Pengguna harus login kembali.',
            $this->formatUser($user)
        );
    }

    /**
     * Reset password pengguna.
     */
    public function resetPassword(
        Request $request,
        User $user
    ): JsonResponse {
        Gate::authorize('resetPassword', $user);

        $validated = $request->validate([
            'password' => [
                'required',
                'string',
                'min:12',
                'confirmed',
            ],
        ]);

        $user->password = $validated['password'];
        $user->save();

        // Cabut semua token setelah password direset.
        $user->tokens()->delete();

        return ApiResponse::success(
            'Password berhasil direset. Seluruh token pengguna telah dicabut.'
        );
    }

    /**
     * Format data pengguna yang aman untuk respons API.
     */
    private function formatUser(User $user): array
    {
        return [
            'id' => $user->id,
            'nama' => $user->nama,
            'username' => $user->username,
            'email' => $user->email,
            'is_active' => $user->is_active,
            'roles' => $user->getRoleNames()->values(),
            'perangkat_daerah' => $user->perangkatDaerah
                ? [
                    'id' => $user->perangkatDaerah->id,
                    'nama' => $user->perangkatDaerah->nama,
                    'kode' => $user->perangkatDaerah->kode,
                ]
                : null,
            'created_at' => $user->created_at,
            'updated_at' => $user->updated_at,
        ];
    }
}
