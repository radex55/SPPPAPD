<?php

namespace App\Policies;

use App\Enums\PermintaanStatus;
use App\Models\Permintaan;
use App\Models\User;

class PermintaanPolicy
{
    public function viewAny(User $user): bool
    {
        if (! $user->is_active) {
            return false;
        }

        if ($user->hasRole('admin')) {
            return $user->can('view all permintaan');
        }

        if ($user->hasRole('developer')) {
            return $user->can('view assigned permintaan');
        }

        if ($user->hasRole('operator')) {
            return $user->can('view own permintaan')
                && $user->perangkat_daerah_id !== null;
        }

        return false;
    }

    public function view(User $user, Permintaan $permintaan): bool
    {
        if (! $user->is_active) {
            return false;
        }

        if ($user->hasRole('admin')) {
            return $user->can('view all permintaan');
        }

        if ($user->hasRole('developer')) {
            return $user->can('view assigned permintaan')
                && $permintaan->developer_id === $user->id;
        }

        if ($user->hasRole('operator')) {
            return $user->can('view own permintaan')
                && $user->perangkat_daerah_id !== null
                && $permintaan->pemohon_id === $user->id
                && $permintaan->perangkat_daerah_id === $user->perangkat_daerah_id;
        }

        return false;
    }

    public function create(User $user): bool
    {
        return $user->is_active
            && $user->hasRole('operator')
            && $user->can('create permintaan')
            && $user->perangkat_daerah_id !== null;
    }

    public function update(User $user, Permintaan $permintaan): bool
    {
        return $user->is_active
            && $user->hasRole('operator')
            && $user->can('update own permintaan')
            && $permintaan->pemohon_id === $user->id
            && $permintaan->perangkat_daerah_id === $user->perangkat_daerah_id
            && in_array(
                $permintaan->status,
                [
                    PermintaanStatus::DRAFT,
                    PermintaanStatus::DITOLAK,
                ],
                true
            );
    }

    public function delete(User $user, Permintaan $permintaan): bool
    {
        return $user->is_active
            && $user->hasRole('operator')
            && $user->can('delete own permintaan')
            && $permintaan->pemohon_id === $user->id
            && $permintaan->perangkat_daerah_id === $user->perangkat_daerah_id
            && in_array(
                $permintaan->status,
                [
                    PermintaanStatus::DRAFT,
                    PermintaanStatus::DITOLAK,
                ],
                true
            );
    }

    public function submit(User $user, Permintaan $permintaan): bool
    {
        if (
            ! $user->is_active
            || ! $user->hasRole('operator')
            || $user->perangkat_daerah_id === null
            || $permintaan->pemohon_id !== $user->id
            || $permintaan->perangkat_daerah_id !== $user->perangkat_daerah_id
        ) {
            return false;
        }

        if ($permintaan->status === PermintaanStatus::DRAFT) {
            return $user->can('create permintaan');
        }

        if ($permintaan->status === PermintaanStatus::DITOLAK) {
            return $user->can('update own permintaan');
        }

        return false;
    }

    public function verify(User $user, Permintaan $permintaan): bool
    {
        return $user->is_active
            && $user->hasRole('admin')
            && $user->can('verify permintaan')
            && $permintaan->status === PermintaanStatus::DIAJUKAN;
    }

    public function reject(User $user, Permintaan $permintaan): bool
    {
        return $user->is_active
            && $user->hasRole('admin')
            && $user->can('reject permintaan')
            && $permintaan->status === PermintaanStatus::DIAJUKAN;
    }

    public function setPriority(User $user, Permintaan $permintaan): bool
    {
        return $user->is_active
            && $user->hasRole('admin')
            && $user->can('set priority')
            && $permintaan->status === PermintaanStatus::DIVERIFIKASI;
    }

    public function assignDeveloper(User $user, Permintaan $permintaan): bool
    {
        return $user->is_active
            && $user->hasRole('admin')
            && $user->can('assign developer')
            && $permintaan->status === PermintaanStatus::DIVERIFIKASI;
    }

    public function updateStatus(User $user, Permintaan $permintaan): bool
    {
        return $user->is_active
            && $user->hasRole('developer')
            && $user->can('update assigned status')
            && $permintaan->developer_id === $user->id
            && in_array(
                $permintaan->status,
                [
                    PermintaanStatus::DISETUJUI,
                    PermintaanStatus::DIKERJAKAN,
                ],
                true
            );
    }

    public function addProgressNote(User $user, Permintaan $permintaan): bool
    {
        return $user->is_active
            && $user->hasRole('developer')
            && $user->can('add progress note')
            && $permintaan->developer_id === $user->id
            && $permintaan->status === PermintaanStatus::DIKERJAKAN;
    }

    public function viewHistory(User $user, Permintaan $permintaan): bool
    {
        return $user->is_active
            && $user->can('view riwayat status')
            && $this->view($user, $permintaan);
    }
}
