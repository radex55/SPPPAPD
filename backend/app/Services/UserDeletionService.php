<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class UserDeletionService
{
    /**
     * Hapus pengguna jika tidak memiliki data terkait.
     *
     * @return bool True jika berhasil dihapus, false jika masih memiliki relasi.
     */
    public function delete(User $user): bool
    {
        return DB::transaction(function () use ($user): bool {
            // Kunci record untuk mencegah penghapusan bersamaan.
            $user = User::query()
                ->whereKey($user->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            // Periksa seluruh relasi yang melarang penghapusan.
            $hasRelatedData =
                $user->permintaanDibuat()->exists()
                || $user->permintaanDitangani()->exists()
                || $user->riwayatStatus()->exists();

            if ($hasRelatedData) {
                return false;
            }

            // Cabut seluruh token Sanctum.
            $user->tokens()->delete();

            // Hapus pengguna.
            $user->delete();

            return true;
        });
    }
}
