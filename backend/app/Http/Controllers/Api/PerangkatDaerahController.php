<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PerangkatDaerah;
use App\Models\Permintaan;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class PerangkatDaerahController extends Controller
{
    /**
     * Menampilkan daftar perangkat daerah.
     */
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', PerangkatDaerah::class);

        $validated = $request->validate([
            'search' => ['sometimes', 'nullable', 'string', 'max:150'],
            'jenis' => ['sometimes', 'nullable', 'string', 'max:50'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $perPage = (int) ($validated['per_page'] ?? 15);

        $query = PerangkatDaerah::query()
            ->withCount(['users', 'permintaan'])
            ->when(
                $validated['search'] ?? null,
                function ($query, $search) {
                    $query->where(function ($query) use ($search) {
                        $query->where('nama', 'like', "%{$search}%")
                            ->orWhere('kode', 'like', "%{$search}%");
                    });
                }
            )
            ->when(
                $validated['jenis'] ?? null,
                fn ($query, $jenis) => $query->where('jenis', $jenis)
            )
            ->orderBy('nama');

        $perangkatDaerah = $query->paginate($perPage);

        return ApiResponse::success(
            'Daftar perangkat daerah berhasil diambil.',
            [
                'items' => collect($perangkatDaerah->items())
                    ->map(fn (PerangkatDaerah $item) => $this->formatPerangkatDaerah($item))
                    ->values(),
            ],
            [
                'current_page' => $perangkatDaerah->currentPage(),
                'last_page' => $perangkatDaerah->lastPage(),
                'per_page' => $perangkatDaerah->perPage(),
                'total' => $perangkatDaerah->total(),
            ]
        );
    }

    /**
     * Menyimpan perangkat daerah baru.
     */
    public function store(Request $request): JsonResponse
    {
        Gate::authorize('create', PerangkatDaerah::class);

        $validated = $request->validate([
            'nama' => ['required', 'string', 'max:150'],
            'kode' => [
                'required',
                'string',
                'max:50',
                Rule::unique('perangkat_daerah', 'kode'),
            ],
            'jenis' => ['required', 'string', 'max:50'],
        ]);

        $perangkatDaerah = PerangkatDaerah::create($validated);

        $perangkatDaerah->loadCount(['users', 'permintaan']);

        return ApiResponse::success(
            'Perangkat daerah berhasil ditambahkan.',
            $this->formatPerangkatDaerah($perangkatDaerah),
            null,
            201
        );
    }

    /**
     * Menampilkan detail perangkat daerah.
     */
    public function show(PerangkatDaerah $perangkatDaerah): JsonResponse
    {
        Gate::authorize('view', $perangkatDaerah);

        $perangkatDaerah->loadCount(['users', 'permintaan']);

        return ApiResponse::success(
            'Detail perangkat daerah berhasil diambil.',
            $this->formatPerangkatDaerah($perangkatDaerah)
        );
    }

    /**
     * Memperbarui perangkat daerah.
     */
    public function update(
        Request $request,
        PerangkatDaerah $perangkatDaerah
    ): JsonResponse {
        Gate::authorize('update', $perangkatDaerah);

        $validated = $request->validate([
            'nama' => ['sometimes', 'required', 'string', 'max:150'],
            'kode' => [
                'sometimes',
                'required',
                'string',
                'max:50',
                Rule::unique('perangkat_daerah', 'kode')
                    ->ignore($perangkatDaerah->id),
            ],
            'jenis' => ['sometimes', 'required', 'string', 'max:50'],
        ]);

        if ($validated === []) {
            return ApiResponse::error(
                'Tidak ada perubahan data yang dikirim.',
                null,
                422
            );
        }

        $perangkatDaerah->update($validated);

        $perangkatDaerah->refresh()
            ->loadCount(['users', 'permintaan']);

        return ApiResponse::success(
            'Perangkat daerah berhasil diperbarui.',
            $this->formatPerangkatDaerah($perangkatDaerah)
        );
    }

    /**
     * Menghapus perangkat daerah.
     */
    public function destroy(
        PerangkatDaerah $perangkatDaerah
    ): JsonResponse {
        Gate::authorize('delete', $perangkatDaerah);

        $hasUsers = $perangkatDaerah->users()->exists();

        // Periksa juga permintaan yang sudah soft delete.
        $hasPermintaan = Permintaan::withTrashed()
            ->where('perangkat_daerah_id', $perangkatDaerah->id)
            ->exists();

        if ($hasUsers || $hasPermintaan) {
            return ApiResponse::error(
                'Perangkat daerah tidak dapat dihapus karena masih memiliki pengguna atau riwayat permintaan.',
                [
                    'perangkat_daerah' => [
                        'Hapus atau pindahkan data terkait terlebih dahulu.',
                    ],
                ],
                409
            );
        }

        $perangkatDaerah->delete();

        return ApiResponse::success(
            'Perangkat daerah berhasil dihapus.'
        );
    }

    /**
     * Memformat data perangkat daerah untuk response API.
     */
    private function formatPerangkatDaerah(
        PerangkatDaerah $perangkatDaerah
    ): array {
        return [
            'id' => $perangkatDaerah->id,
            'nama' => $perangkatDaerah->nama,
            'kode' => $perangkatDaerah->kode,
            'jenis' => $perangkatDaerah->jenis,
            'users_count' => $perangkatDaerah->users_count,
            'permintaan_count' => $perangkatDaerah->permintaan_count,
            'created_at' => $perangkatDaerah->created_at?->toISOString(),
            'updated_at' => $perangkatDaerah->updated_at?->toISOString(),
        ];
    }
}
