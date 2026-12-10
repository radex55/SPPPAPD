<?php

namespace App\Http\Controllers\Api;

use App\Enums\PermintaanStatus;
use App\Http\Controllers\Controller;
use App\Models\Permintaan;
use App\Models\User;
use App\Services\PermintaanService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class PermintaanController extends Controller
{
    public function __construct(
        private readonly PermintaanService $permintaanService
    ) {
    }

    /**
     * Daftar permintaan sesuai hak akses pengguna.
     */
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Permintaan::class);

        $validated = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'search' => ['nullable', 'string', 'max:100'],
            'status' => [
                'nullable',
                'string',
                Rule::in(array_column(PermintaanStatus::cases(), 'value')),
            ],
            'prioritas' => [
                'nullable',
                'string',
                Rule::in(['rendah', 'sedang', 'tinggi']),
            ],
        ]);

        $user = $request->user();

        $query = Permintaan::query()
            ->visibleTo($user)
            ->with([
                'perangkatDaerah',
                'pemohon',
                'developer',
                'media',
            ]);

        // Draft tidak ditampilkan dalam daftar permintaan admin.
        if ($user->hasRole('admin')) {
            $query->where(
                'status',
                '!=',
                PermintaanStatus::DRAFT->value
            );
        }

        if (! empty($validated['search'])) {
            $search = trim($validated['search']);

            $query->where(function ($builder) use ($search) {
                $builder
                    ->where('nomor', 'like', "%{$search}%")
                    ->orWhere('judul', 'like', "%{$search}%")
                    ->orWhere('deskripsi', 'like', "%{$search}%");
            });
        }

        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        if (! empty($validated['prioritas'])) {
            $query->where('prioritas', $validated['prioritas']);
        }

        $perPage = (int) ($validated['per_page'] ?? 15);

        $permintaan = $query
            ->latest('created_at')
            ->paginate($perPage);

        return ApiResponse::success(
            'Daftar permintaan berhasil diambil.',
            [
                'items' => collect($permintaan->items())
                    ->map(fn (Permintaan $item) => $this->formatPermintaan($item))
                    ->values(),
            ],
            [
                'current_page' => $permintaan->currentPage(),
                'last_page' => $permintaan->lastPage(),
                'per_page' => $permintaan->perPage(),
                'total' => $permintaan->total(),
            ]
        );
    }

    /**
     * Operator membuat draft permintaan.
     */
    public function store(Request $request): JsonResponse
    {
        Gate::authorize('create', Permintaan::class);

        $validated = $request->validate([
            'judul' => ['nullable', 'string', 'max:200'],
            'jenis' => ['nullable', 'string', 'max:50'],
            'deskripsi' => ['nullable', 'string'],
            'target_tanggal' => ['nullable', 'date'],
            'lampiran' => ['sometimes', 'array', 'max:10'],
            'lampiran.*' => [
                'file',
                'mimes:pdf,jpg,jpeg,png',
                'max:2048',
            ],
        ]);

        $attachments = $request->file('lampiran', []);

        unset($validated['lampiran']);

        $permintaan = $this->permintaanService->createDraft(
            $validated,
            $request->user(),
            $attachments
        );

        $permintaan->load([
            'perangkatDaerah',
            'pemohon',
            'developer',
            'media',
        ]);

        return ApiResponse::success(
            'Draft permintaan berhasil dibuat.',
            $this->formatPermintaan($permintaan),
            null,
            201
        );
    }

    /**
     * Detail permintaan.
     */
    public function show(Permintaan $permintaan): JsonResponse
    {
        Gate::authorize('view', $permintaan);

        $permintaan->load([
            'perangkatDaerah',
            'pemohon',
            'developer',
            'media',
        ]);

        return ApiResponse::success(
            'Detail permintaan berhasil diambil.',
            $this->formatPermintaan($permintaan)
        );
    }

    /**
     * Operator memperbarui draft atau permintaan yang ditolak.
     */
    public function update(
        Request $request,
        Permintaan $permintaan
    ): JsonResponse {
        Gate::authorize('update', $permintaan);

        $validated = $request->validate([
            'judul' => ['sometimes', 'nullable', 'string', 'max:200'],
            'jenis' => ['sometimes', 'nullable', 'string', 'max:50'],
            'deskripsi' => ['sometimes', 'nullable', 'string'],
            'target_tanggal' => ['sometimes', 'nullable', 'date'],
            'lampiran' => ['sometimes', 'array', 'max:10'],
            'lampiran.*' => [
                'file',
                'mimes:pdf,jpg,jpeg,png',
                'max:2048',
            ],
            'hapus_lampiran_ids' => ['sometimes', 'array', 'max:50'],
            'hapus_lampiran_ids.*' => [
                'integer',
                'min:1',
                'distinct',
            ],
        ]);

        $attachments = $request->file('lampiran', []);
        $removeAttachmentIds = $validated['hapus_lampiran_ids'] ?? [];

        unset(
            $validated['lampiran'],
            $validated['hapus_lampiran_ids']
        );

        if (
            $validated === []
            && $attachments === []
            && $removeAttachmentIds === []
        ) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'permintaan' => 'Tidak ada perubahan data atau lampiran yang dikirim.',
            ]);
        }

        $updated = $this->permintaanService->updateDraft(
            $permintaan,
            $validated,
            $request->user(),
            $attachments,
            $removeAttachmentIds
        );

        $updated->load([
            'perangkatDaerah',
            'pemohon',
            'developer',
            'media',
        ]);

        return ApiResponse::success(
            'Permintaan berhasil diperbarui.',
            $this->formatPermintaan($updated)
        );
    }

    /**
     * Operator menghapus draft atau permintaan yang ditolak.
     */
    public function destroy(Permintaan $permintaan): JsonResponse
    {
        Gate::authorize('delete', $permintaan);

        $this->permintaanService->deleteDraft(
            $permintaan,
            request()->user()
        );

        return ApiResponse::success(
            'Permintaan berhasil dihapus.'
        );
    }

    /**
     * Operator mengajukan atau mengajukan ulang permintaan.
     */
    public function submit(
        Request $request,
        Permintaan $permintaan
    ): JsonResponse {
        Gate::authorize('submit', $permintaan);

        $validated = $request->validate([
            'catatan' => ['nullable', 'string', 'max:2000'],
        ]);

        $updated = $this->permintaanService->submit(
            $permintaan,
            $request->user(),
            $validated['catatan'] ?? null
        );

        return ApiResponse::success(
            'Permintaan berhasil diajukan.',
            $this->formatPermintaan($updated)
        );
    }

    /**
     * Admin memverifikasi permintaan.
     */
    public function verify(
        Request $request,
        Permintaan $permintaan
    ): JsonResponse {
        Gate::authorize('verify', $permintaan);

        $validated = $request->validate([
            'catatan' => ['nullable', 'string', 'max:2000'],
        ]);

        $updated = $this->permintaanService->verify(
            $permintaan,
            $request->user(),
            $validated['catatan'] ?? null
        );

        return ApiResponse::success(
            'Permintaan berhasil diverifikasi.',
            $this->formatPermintaan($updated)
        );
    }

    /**
     * Admin menolak permintaan.
     */
    public function reject(
        Request $request,
        Permintaan $permintaan
    ): JsonResponse {
        Gate::authorize('reject', $permintaan);

        $validated = $request->validate([
            'catatan' => ['required', 'string', 'min:3', 'max:2000'],
        ]);

        $updated = $this->permintaanService->reject(
            $permintaan,
            $request->user(),
            $validated['catatan']
        );

        return ApiResponse::success(
            'Permintaan berhasil ditolak.',
            $this->formatPermintaan($updated)
        );
    }

    /**
     * Admin mengubah prioritas.
     */
    public function updatePriority(
        Request $request,
        Permintaan $permintaan
    ): JsonResponse {
        Gate::authorize('setPriority', $permintaan);

        $validated = $request->validate([
            'prioritas' => [
                'required',
                'string',
                Rule::in(['rendah', 'sedang', 'tinggi']),
            ],
        ]);

        $updated = $this->permintaanService->setPriority(
            $permintaan,
            $validated['prioritas'],
            $request->user()
        );

        return ApiResponse::success(
            'Prioritas permintaan berhasil diperbarui.',
            $this->formatPermintaan($updated)
        );
    }

    /**
     * Admin menetapkan developer.
     */
    public function assignDeveloper(
        Request $request,
        Permintaan $permintaan
    ): JsonResponse {
        Gate::authorize('assignDeveloper', $permintaan);

        $validated = $request->validate([
            'developer_id' => [
                'required',
                'integer',
                'exists:users,id',
            ],
            'catatan' => ['nullable', 'string', 'max:2000'],
        ]);

        $updated = $this->permintaanService->assignDeveloper(
            $permintaan,
            (int) $validated['developer_id'],
            $request->user(),
            $validated['catatan'] ?? null
        );

        return ApiResponse::success(
            'Developer berhasil ditetapkan dan permintaan disetujui.',
            $this->formatPermintaan($updated)
        );
    }

    /**
     * Developer memulai pekerjaan.
     */
    public function start(
        Request $request,
        Permintaan $permintaan
    ): JsonResponse {
        Gate::authorize('updateStatus', $permintaan);

        $validated = $request->validate([
            'catatan' => ['nullable', 'string', 'max:2000'],
        ]);

        $updated = $this->permintaanService->startWork(
            $permintaan,
            $request->user(),
            $validated['catatan'] ?? null
        );

        return ApiResponse::success(
            'Pekerjaan berhasil dimulai.',
            $this->formatPermintaan($updated)
        );
    }

    /**
     * Developer menyelesaikan pekerjaan.
     */
    public function complete(
        Request $request,
        Permintaan $permintaan
    ): JsonResponse {
        Gate::authorize('updateStatus', $permintaan);

        $validated = $request->validate([
            'catatan' => ['required', 'string', 'min:3', 'max:2000'],
        ]);

        $updated = $this->permintaanService->complete(
            $permintaan,
            $request->user(),
            $validated['catatan']
        );

        return ApiResponse::success(
            'Pekerjaan berhasil diselesaikan.',
            $this->formatPermintaan($updated)
        );
    }

    /**
     * Developer menambahkan catatan perkembangan.
     */
    public function addProgressNote(
        Request $request,
        Permintaan $permintaan
    ): JsonResponse {
        Gate::authorize('addProgressNote', $permintaan);

        $validated = $request->validate([
            'catatan' => ['required', 'string', 'min:3', 'max:2000'],
        ]);

        $this->permintaanService->addProgressNote(
            $permintaan,
            $request->user(),
            $validated['catatan']
        );

        return ApiResponse::success(
            'Catatan perkembangan berhasil ditambahkan.'
        );
    }

    /**
     * Melihat riwayat status dan catatan perkembangan.
     */
    public function history(Permintaan $permintaan): JsonResponse
    {
        Gate::authorize('viewHistory', $permintaan);

        $history = $permintaan->riwayatStatus()->get();

        $userIds = $history
            ->pluck('user_id')
            ->filter()
            ->unique()
            ->values();

        $users = User::query()
            ->whereIn('id', $userIds)
            ->get(['id', 'nama', 'username'])
            ->keyBy('id');

        $items = $history->map(function ($item) use ($users) {
            $actor = $users->get($item->user_id);

            return [
                'id' => $item->id,
                'status_dari' => $item->status_dari,
                'status_ke' => $item->status_ke,
                'catatan' => $item->catatan,
                'waktu' => $item->waktu,
                'aktor' => $actor ? [
                    'id' => $actor->id,
                    'nama' => $actor->nama,
                    'username' => $actor->username,
                ] : null,
            ];
        })->values();

        return ApiResponse::success(
            'Riwayat permintaan berhasil diambil.',
            [
                'items' => $items,
            ]
        );
    }

    /**
     * Mengunduh lampiran secara privat.
     */
    public function downloadAttachment(
        Permintaan $permintaan,
        int $mediaId
    ) {
        Gate::authorize('view', $permintaan);

        $media = $permintaan->getMedia('lampiran')
            ->firstWhere('id', $mediaId);

        abort_if($media === null, 404, 'Lampiran tidak ditemukan.');

        $path = $media->getPath();

        abort_unless(
            is_file($path),
            404,
            'File lampiran tidak ditemukan.'
        );

        return response()->download(
            $path,
            $media->file_name
        );
    }

    /**
     * Format data permintaan untuk respons API.
     */
    private function formatPermintaan(Permintaan $permintaan): array
    {
        $status = $permintaan->status instanceof PermintaanStatus
            ? $permintaan->status->value
            : $permintaan->status;

        return [
            'id' => $permintaan->id,
            'nomor' => $permintaan->nomor,
            'judul' => $permintaan->judul,
            'jenis' => $permintaan->jenis,
            'deskripsi' => $permintaan->deskripsi,
            'target_tanggal' => $permintaan->target_tanggal?->format('Y-m-d'),
            'prioritas' => $permintaan->prioritas,
            'status' => $status,
            'status_label' => $permintaan->status instanceof PermintaanStatus
                ? $permintaan->status->label()
                : $permintaan->status,
            'jumlah_pengajuan' => $permintaan->jumlah_pengajuan,

            'perangkat_daerah' => $permintaan->perangkatDaerah ? [
                'id' => $permintaan->perangkatDaerah->id,
                'nama' => $permintaan->perangkatDaerah->nama,
                'kode' => $permintaan->perangkatDaerah->kode,
            ] : null,

            'pemohon' => $permintaan->pemohon ? [
                'id' => $permintaan->pemohon->id,
                'nama' => $permintaan->pemohon->nama,
                'username' => $permintaan->pemohon->username,
            ] : null,

            'developer' => $permintaan->developer ? [
                'id' => $permintaan->developer->id,
                'nama' => $permintaan->developer->nama,
                'username' => $permintaan->developer->username,
            ] : null,

            'lampiran' => $permintaan->getMedia('lampiran')
                ->map(fn ($media) => [
                    'id' => $media->id,
                    'nama_file' => $media->file_name,
                    'mime_type' => $media->mime_type,
                    'ukuran_byte' => $media->size,
                    'download_url' => route(
                        'api.permintaan.attachments.download',
                        [
                            'permintaan' => $permintaan->id,
                            'mediaId' => $media->id,
                        ]
                    ),
                ])
                ->values(),

            'created_at' => $permintaan->created_at,
            'updated_at' => $permintaan->updated_at,
        ];
    }
}
