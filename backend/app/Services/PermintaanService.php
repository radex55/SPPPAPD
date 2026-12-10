<?php

namespace App\Services;

use App\Enums\PermintaanStatus;
use App\Models\Permintaan;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class PermintaanService
{
    /**
     * Operator membuat draft permintaan.
     * Satu operator hanya boleh memiliki satu draft aktif.
     */
    public function createDraft(
        array $data,
        User $actor,
        array $attachments = []
    ): Permintaan {
        $this->ensureOperator($actor);

        $permintaan = DB::transaction(function () use ($data, $actor): Permintaan {
            $lockedActor = User::query()
                ->whereKey($actor->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $this->ensureOperator($lockedActor);

            $existingDraft = Permintaan::query()
                ->where('pemohon_id', $lockedActor->id)
                ->where('status', PermintaanStatus::DRAFT->value)
                ->exists();

            if ($existingDraft) {
                throw ValidationException::withMessages([
                    'status' => 'Anda masih memiliki permintaan berstatus draft. Ajukan atau hapus draft tersebut sebelum membuat permintaan baru.',
                ]);
            }

            $permintaan = Permintaan::create([
                'nomor' => 'REQ-' . now()->format('Ymd') . '-' . Str::upper((string) Str::ulid()),
                'judul' => $data['judul'] ?? null,
                'jenis' => $data['jenis'] ?? null,
                'deskripsi' => $data['deskripsi'] ?? null,
                'target_tanggal' => $data['target_tanggal'] ?? null,
                'prioritas' => 'sedang',
                'status' => PermintaanStatus::DRAFT,
                'jumlah_pengajuan' => 0,
                'perangkat_daerah_id' => $lockedActor->perangkat_daerah_id,
                'pemohon_id' => $lockedActor->id,
                'developer_id' => null,
            ]);

            $this->recordHistory(
                $permintaan,
                null,
                PermintaanStatus::DRAFT,
                $lockedActor,
                'Draft permintaan dibuat.'
            );

            return $permintaan;
        });

        try {
            $this->addAttachments($permintaan, $attachments);
        } catch (Throwable $exception) {
            // Bersihkan lampiran yang mungkin sudah tersimpan sebagian.
            try {
                foreach ($permintaan->getMedia('lampiran') as $media) {
                    $media->delete();
                }
            } catch (Throwable $cleanupException) {
                Log::error('Gagal membersihkan lampiran draft setelah unggah gagal.', [
                    'permintaan_id' => $permintaan->id,
                    'error' => $cleanupException->getMessage(),
                ]);
            }

            // Draft dibatalkan menggunakan soft delete.
            try {
                DB::transaction(function () use ($permintaan): void {
                    $lockedPermintaan = $this->lockPermintaan($permintaan);
                    $lockedPermintaan->delete();
                });
            } catch (Throwable $cleanupException) {
                Log::error('Gagal membatalkan draft setelah unggah lampiran gagal.', [
                    'permintaan_id' => $permintaan->id,
                    'error' => $cleanupException->getMessage(),
                ]);
            }

            throw $exception;
        }

        return $permintaan->fresh();
    }

    /**
     * Kompatibilitas untuk pemanggil lama.
     * Pembuatan permintaan sekarang selalu menghasilkan draft.
     */
    public function create(array $data, User $actor): Permintaan
    {
        return $this->createDraft($data, $actor);
    }

    /**
     * Operator mengubah draft atau permintaan yang ditolak.
     */
    public function updateDraft(
        Permintaan $permintaan,
        array $data,
        User $actor,
        array $attachments = [],
        array $removeAttachmentIds = []
    ): Permintaan {
        $this->ensureOperator($actor);

        // Normalisasi ID lampiran yang akan dihapus.
        $removeAttachmentIds = array_values(array_unique(
            array_map('intval', $removeAttachmentIds)
        ));

        // Periksa kepemilikan dan status sebelum operasi file.
        $permintaan = DB::transaction(function () use (
            $permintaan,
            $actor
        ): Permintaan {
            $permintaan = $this->lockPermintaan($permintaan);

            $this->ensureOwnerOperator($permintaan, $actor);

            if (! in_array(
                $permintaan->status,
                [
                    PermintaanStatus::DRAFT,
                    PermintaanStatus::DITOLAK,
                ],
                true
            )) {
                throw ValidationException::withMessages([
                    'status' => 'Hanya draft atau permintaan yang ditolak yang dapat diubah.',
                ]);
            }

            return $permintaan;
        });

        // Validasi ID lampiran sebelum mengunggah file baru.
        if ($removeAttachmentIds !== []) {
            $existingMedia = $permintaan->getMedia('lampiran');

            $mediaToRemove = $existingMedia
                ->whereIn('id', $removeAttachmentIds);

            if ($mediaToRemove->count() !== count($removeAttachmentIds)) {
                throw ValidationException::withMessages([
                    'hapus_lampiran_ids' => 'Satu atau lebih lampiran tidak ditemukan atau bukan milik permintaan ini.',
                ]);
            }
        }

        // Unggah lampiran baru dan simpan ID untuk kompensasi jika gagal.
        $addedMediaIds = $this->addAttachments(
            $permintaan,
            $attachments
        );

        try {
            $permintaan = DB::transaction(function () use (
                $permintaan,
                $data,
                $actor,
                $removeAttachmentIds
            ): Permintaan {
                $permintaan = $this->lockPermintaan($permintaan);

                $this->ensureOwnerOperator($permintaan, $actor);

                if (! in_array(
                    $permintaan->status,
                    [
                        PermintaanStatus::DRAFT,
                        PermintaanStatus::DITOLAK,
                    ],
                    true
                )) {
                    throw ValidationException::withMessages([
                        'status' => 'Status permintaan telah berubah sehingga tidak dapat diperbarui.',
                    ]);
                }

                // Validasi ulang ID lampiran ketika permintaan terkunci.
                $mediaToRemove = collect();

                if ($removeAttachmentIds !== []) {
                    $mediaToRemove = $permintaan->media()
                        ->whereIn('id', $removeAttachmentIds)
                        ->where('collection_name', 'lampiran')
                        ->lockForUpdate()
                        ->get();

                    if ($mediaToRemove->count() !== count($removeAttachmentIds)) {
                        throw ValidationException::withMessages([
                            'hapus_lampiran_ids' => 'Satu atau lebih lampiran sudah tidak ditemukan atau bukan milik permintaan ini.',
                        ]);
                    }
                }

                // Perbarui data permintaan.
                $allowedFields = [
                    'judul',
                    'jenis',
                    'deskripsi',
                    'target_tanggal',
                ];

                $updates = [];

                foreach ($allowedFields as $field) {
                    if (array_key_exists($field, $data)) {
                        $updates[$field] = $data[$field];
                    }
                }

                if ($updates !== []) {
                    $permintaan->update($updates);
                }

                // Hapus file dan record media setelah transaksi database berhasil commit.
                DB::afterCommit(function () use (
                    $mediaToRemove,
                    $permintaan
                ): void {
                    foreach ($mediaToRemove as $media) {
                        try {
                            $media->delete();
                        } catch (Throwable $exception) {
                            Log::error('Gagal menghapus lampiran lama setelah pembaruan permintaan.', [
                                'permintaan_id' => $permintaan->id,
                                'media_id' => $media->id,
                                'error' => $exception->getMessage(),
                            ]);
                        }
                    }
                });

                return $permintaan;
            });
        } catch (Throwable $exception) {
            // Bersihkan lampiran baru jika pembaruan gagal.
            foreach ($addedMediaIds as $mediaId) {
                try {
                    $media = $permintaan->media()
                        ->whereKey($mediaId)
                        ->first();

                    $media?->delete();
                } catch (Throwable $cleanupException) {
                    Log::error('Gagal membersihkan lampiran baru setelah pembaruan permintaan gagal.', [
                        'permintaan_id' => $permintaan->id,
                        'media_id' => $mediaId,
                        'error' => $cleanupException->getMessage(),
                    ]);
                }
            }

            throw $exception;
        }

        return $permintaan->fresh();
    }

    /**
     * Operator mengajukan draft atau mengajukan ulang permintaan ditolak.
     */
    public function submit(
        Permintaan $permintaan,
        User $actor,
        ?string $note = null
    ): Permintaan {
        $this->ensureOperator($actor);

        return DB::transaction(function () use (
            $permintaan,
            $actor,
            $note
        ): Permintaan {
            $permintaan = $this->lockPermintaan($permintaan);

            $this->ensureOwnerOperator($permintaan, $actor);

            if (! in_array(
                $permintaan->status,
                [
                    PermintaanStatus::DRAFT,
                    PermintaanStatus::DITOLAK,
                ],
                true
            )) {
                throw ValidationException::withMessages([
                    'status' => 'Permintaan tidak dapat diajukan dari status saat ini.',
                ]);
            }

            $this->validateSubmission($permintaan);

            $oldStatus = $permintaan->status;

            $jumlahPengajuan = (int) $permintaan->jumlah_pengajuan + 1;

            $permintaan->update([
                'jumlah_pengajuan' => $jumlahPengajuan,
            ]);

            $this->changeStatus(
                $permintaan,
                PermintaanStatus::DIAJUKAN,
                $actor,
                $note ?: (
                    $oldStatus === PermintaanStatus::DRAFT
                        ? 'Pengajuan pertama dikirim.'
                        : 'Permintaan diajukan ulang setelah perbaikan.'
                )
            );

            return $permintaan->fresh();
        });
    }

    /**
     * Operator menghapus draft atau permintaan yang ditolak.
     * Penghapusan menggunakan soft delete.
     */
    public function deleteDraft(
        Permintaan $permintaan,
        User $actor
    ): void {
        $this->ensureOperator($actor);

        DB::transaction(function () use ($permintaan, $actor): void {
            $permintaan = $this->lockPermintaan($permintaan);

            $this->ensureOwnerOperator($permintaan, $actor);

            if (! in_array(
                $permintaan->status,
                [
                    PermintaanStatus::DRAFT,
                    PermintaanStatus::DITOLAK,
                ],
                true
            )) {
                throw ValidationException::withMessages([
                    'status' => 'Hanya draft atau permintaan yang ditolak yang dapat dihapus.',
                ]);
            }

            $permintaan->delete();
        });
    }

    /**
     * Admin memverifikasi permintaan.
     */
    public function verify(
        Permintaan $permintaan,
        User $actor,
        ?string $note = null
    ): Permintaan {
        $this->ensureAdmin($actor);

        return DB::transaction(function () use ($permintaan, $actor, $note): Permintaan {
            $permintaan = $this->lockPermintaan($permintaan);

            $this->ensureStatus(
                $permintaan,
                PermintaanStatus::DIAJUKAN
            );

            $this->changeStatus(
                $permintaan,
                PermintaanStatus::DIVERIFIKASI,
                $actor,
                $note
            );

            return $permintaan->fresh();
        });
    }

    /**
     * Admin menolak permintaan.
     * Alasan penolakan wajib diisi.
     */
    public function reject(
        Permintaan $permintaan,
        User $actor,
        string $reason
    ): Permintaan {
        $this->ensureAdmin($actor);

        $reason = trim($reason);

        if ($reason === '') {
            throw ValidationException::withMessages([
                'catatan' => 'Alasan penolakan wajib diisi.',
            ]);
        }

        return DB::transaction(function () use ($permintaan, $actor, $reason): Permintaan {
            $permintaan = $this->lockPermintaan($permintaan);

            $this->ensureStatus(
                $permintaan,
                PermintaanStatus::DIAJUKAN
            );

            $this->changeStatus(
                $permintaan,
                PermintaanStatus::DITOLAK,
                $actor,
                $reason
            );

            return $permintaan->fresh();
        });
    }

    /**
     * Admin mengatur prioritas permintaan yang telah diverifikasi.
     */
    public function setPriority(
        Permintaan $permintaan,
        string $priority,
        User $actor
    ): Permintaan {
        $this->ensureAdmin($actor);

        $priority = strtolower(trim($priority));

        if (! in_array($priority, ['rendah', 'sedang', 'tinggi'], true)) {
            throw ValidationException::withMessages([
                'prioritas' => 'Prioritas harus rendah, sedang, atau tinggi.',
            ]);
        }

        return DB::transaction(function () use (
            $permintaan,
            $priority
        ): Permintaan {
            $permintaan = $this->lockPermintaan($permintaan);

            $this->ensureStatus(
                $permintaan,
                PermintaanStatus::DIVERIFIKASI
            );

            $permintaan->update([
                'prioritas' => $priority,
            ]);

            return $permintaan->fresh();
        });
    }

    /**
     * Admin menetapkan developer.
     * Penetapan developer sekaligus mengubah status menjadi DISETUJUI.
     */
    public function assignDeveloper(
        Permintaan $permintaan,
        int $developerId,
        User $actor,
        ?string $note = null
    ): Permintaan {
        $this->ensureAdmin($actor);

        return DB::transaction(function () use (
            $permintaan,
            $developerId,
            $actor,
            $note
        ): Permintaan {
            $permintaan = $this->lockPermintaan($permintaan);

            $this->ensureStatus(
                $permintaan,
                PermintaanStatus::DIVERIFIKASI
            );

            $developer = User::query()
                ->lockForUpdate()
                ->findOrFail($developerId);

            if (
                ! $developer->hasRole('developer')
                || ! $developer->is_active
            ) {
                throw ValidationException::withMessages([
                    'developer_id' => 'Developer tidak valid atau akun tidak aktif.',
                ]);
            }

            $permintaan->update([
                'developer_id' => $developer->id,
            ]);

            $this->changeStatus(
                $permintaan,
                PermintaanStatus::DISETUJUI,
                $actor,
                $note
            );

            return $permintaan->fresh();
        });
    }

    /**
     * Developer memulai pekerjaan.
     */
    public function startWork(
        Permintaan $permintaan,
        User $actor,
        ?string $note = null
    ): Permintaan {
        return DB::transaction(function () use ($permintaan, $actor, $note): Permintaan {
            $permintaan = $this->lockPermintaan($permintaan);

            $this->ensureAssignedDeveloper($permintaan, $actor);
            $this->ensureStatus(
                $permintaan,
                PermintaanStatus::DISETUJUI
            );

            $this->changeStatus(
                $permintaan,
                PermintaanStatus::DIKERJAKAN,
                $actor,
                $note
            );

            return $permintaan->fresh();
        });
    }

    /**
     * Developer menyelesaikan pekerjaan.
     * Catatan penyelesaian wajib diisi.
     */
    public function complete(
        Permintaan $permintaan,
        User $actor,
        string $note
    ): Permintaan {
        $note = trim($note);

        if ($note === '') {
            throw ValidationException::withMessages([
                'catatan' => 'Catatan penyelesaian wajib diisi.',
            ]);
        }

        return DB::transaction(function () use ($permintaan, $actor, $note): Permintaan {
            $permintaan = $this->lockPermintaan($permintaan);

            $this->ensureAssignedDeveloper($permintaan, $actor);
            $this->ensureStatus(
                $permintaan,
                PermintaanStatus::DIKERJAKAN
            );

            $this->changeStatus(
                $permintaan,
                PermintaanStatus::SELESAI,
                $actor,
                $note
            );

            return $permintaan->fresh();
        });
    }

    /**
     * Developer menambahkan catatan perkembangan.
     */
    public function addProgressNote(
        Permintaan $permintaan,
        User $actor,
        string $note
    ): void {
        $note = trim($note);

        if ($note === '') {
            throw ValidationException::withMessages([
                'catatan' => 'Catatan perkembangan wajib diisi.',
            ]);
        }

        DB::transaction(function () use ($permintaan, $actor, $note): void {
            $permintaan = $this->lockPermintaan($permintaan);

            $this->ensureAssignedDeveloper($permintaan, $actor);
            $this->ensureStatus(
                $permintaan,
                PermintaanStatus::DIKERJAKAN
            );

            $this->recordHistory(
                $permintaan,
                PermintaanStatus::DIKERJAKAN,
                PermintaanStatus::DIKERJAKAN,
                $actor,
                $note
            );
        });
    }

    /**
     * Validasi kelengkapan sebelum pengajuan.
     */
    private function validateSubmission(Permintaan $permintaan): void
    {
        $errors = [];

        if (blank($permintaan->judul)) {
            $errors['judul'] = 'Judul permintaan wajib diisi sebelum diajukan.';
        } elseif (mb_strlen($permintaan->judul) > 200) {
            $errors['judul'] = 'Judul maksimal 200 karakter.';
        }

        if (blank($permintaan->jenis)) {
            $errors['jenis'] = 'Jenis permintaan wajib dipilih.';
        } elseif (mb_strlen($permintaan->jenis) > 50) {
            $errors['jenis'] = 'Jenis permintaan maksimal 50 karakter.';
        }

        if (blank($permintaan->deskripsi)) {
            $errors['deskripsi'] = 'Deskripsi permintaan wajib diisi sebelum diajukan.';
        }

        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }
    }

    /**
     * Memastikan aktor adalah operator aktif dengan perangkat daerah.
     */
    private function ensureOperator(User $actor): void
    {
        if (
            ! $actor->is_active
            || ! $actor->hasRole('operator')
            || $actor->perangkat_daerah_id === null
        ) {
            throw ValidationException::withMessages([
                'user' => 'Hanya operator aktif yang terhubung dengan perangkat daerah yang dapat melakukan tindakan ini.',
            ]);
        }
    }

    /**
     * Memastikan aktor adalah admin aktif.
     */
    private function ensureAdmin(User $actor): void
    {
        if (! $actor->is_active || ! $actor->hasRole('admin')) {
            throw ValidationException::withMessages([
                'user' => 'Hanya admin aktif yang dapat melakukan tindakan ini.',
            ]);
        }
    }

    /**
     * Memastikan permintaan milik operator yang sedang bertindak.
     */
    private function ensureOwnerOperator(
        Permintaan $permintaan,
        User $actor
    ): void {
        if (
            $permintaan->pemohon_id !== $actor->id
            || $permintaan->perangkat_daerah_id !== $actor->perangkat_daerah_id
        ) {
            throw ValidationException::withMessages([
                'permintaan' => 'Anda tidak berhak mengubah permintaan ini.',
            ]);
        }
    }

    /**
     * Menambahkan banyak lampiran dan mengembalikan ID media yang tersimpan.
     *
     * Jika salah satu unggahan gagal, lampiran yang sudah berhasil
     * ditambahkan dalam proses ini akan dibersihkan.
     *
     * @return array<int, int>
     */
    private function addAttachments(
        Permintaan $permintaan,
        array $attachments
    ): array {
        $addedMedia = [];

        try {
            foreach ($attachments as $attachment) {
                if (! $attachment instanceof UploadedFile) {
                    throw ValidationException::withMessages([
                        'lampiran' => 'Format lampiran tidak valid.',
                    ]);
                }

                $media = $permintaan
                    ->addMedia($attachment)
                    ->toMediaCollection('lampiran');

                $addedMedia[] = $media;
            }
        } catch (Throwable $exception) {
            foreach ($addedMedia as $media) {
                try {
                    $media->delete();
                } catch (Throwable $cleanupException) {
                    Log::error('Gagal membersihkan lampiran setelah proses unggah gagal.', [
                        'permintaan_id' => $permintaan->id,
                        'media_id' => $media->id,
                        'error' => $cleanupException->getMessage(),
                    ]);
                }
            }

            throw $exception;
        }

        return array_map(
            fn ($media): int => (int) $media->id,
            $addedMedia
        );
    }

    /**
     * Mengunci permintaan selama transaksi berlangsung.
     */
    private function lockPermintaan(Permintaan $permintaan): Permintaan
    {
        return Permintaan::query()
            ->whereKey($permintaan->getKey())
            ->lockForUpdate()
            ->firstOrFail();
    }

    /**
     * Memastikan status saat ini sesuai tahapan yang diizinkan.
     */
    private function ensureStatus(
        Permintaan $permintaan,
        PermintaanStatus $expected
    ): void {
        if ($permintaan->status !== $expected) {
            throw ValidationException::withMessages([
                'status' => 'Perubahan tidak dapat dilakukan karena status permintaan tidak sesuai.',
            ]);
        }
    }

    /**
     * Memastikan aktor adalah developer aktif yang ditugaskan.
     */
    private function ensureAssignedDeveloper(
        Permintaan $permintaan,
        User $actor
    ): void {
        if (
            ! $actor->is_active
            || ! $actor->hasRole('developer')
            || $permintaan->developer_id !== $actor->id
        ) {
            throw ValidationException::withMessages([
                'developer_id' => 'Anda bukan developer aktif yang ditugaskan pada permintaan ini.',
            ]);
        }
    }

    /**
     * Mengubah status dan mencatat riwayat dalam transaksi yang sama.
     */
    private function changeStatus(
        Permintaan $permintaan,
        PermintaanStatus $newStatus,
        User $actor,
        ?string $note = null
    ): void {
        $oldStatus = $permintaan->status;

        $permintaan->update([
            'status' => $newStatus,
        ]);

        $this->recordHistory(
            $permintaan,
            $oldStatus,
            $newStatus,
            $actor,
            $note
        );
    }

    /**
     * Mencatat perubahan status atau catatan perkembangan.
     */
    private function recordHistory(
        Permintaan $permintaan,
        ?PermintaanStatus $oldStatus,
        PermintaanStatus $newStatus,
        User $actor,
        ?string $note = null
    ): void {
        $permintaan->riwayatStatus()->create([
            'status_dari' => $oldStatus?->value,
            'status_ke' => $newStatus->value,
            'user_id' => $actor->id,
            'catatan' => $note,
            'waktu' => now(),
        ]);
    }
}
