<?php

namespace App\Policies;

use App\Models\PerangkatDaerah;
use App\Models\User;

class PerangkatDaerahPolicy
{
    /**
     * Melihat daftar perangkat daerah.
     */
    public function viewAny(User $user): bool
    {
        return $user->hasAnyRole(['god', 'admin'])
            && (
                $user->hasRole('god')
                || $user->can('view perangkat daerah')
            );
    }

    /**
     * Melihat detail perangkat daerah.
     */
    public function view(User $user, PerangkatDaerah $perangkatDaerah): bool
    {
        return $user->hasRole('god')
            || (
                $user->hasRole('admin')
                && $user->can('view perangkat daerah')
            );
    }

    /**
     * Membuat perangkat daerah.
     */
    public function create(User $user): bool
    {
        return $user->hasRole('god')
            || (
                $user->hasRole('admin')
                && $user->can('create perangkat daerah')
            );
    }

    /**
     * Mengubah perangkat daerah.
     */
    public function update(User $user, PerangkatDaerah $perangkatDaerah): bool
    {
        return $user->hasRole('god')
            || (
                $user->hasRole('admin')
                && $user->can('update perangkat daerah')
            );
    }

    /**
     * Menghapus perangkat daerah.
     */
    public function delete(User $user, PerangkatDaerah $perangkatDaerah): bool
    {
        return $user->hasRole('god')
            || (
                $user->hasRole('admin')
                && $user->can('delete perangkat daerah')
            );
    }

    /**
     * Menghapus banyak perangkat daerah.
     */
    public function deleteAny(User $user): bool
    {
        return $user->hasRole('god')
            || (
                $user->hasRole('admin')
                && $user->can('delete perangkat daerah')
            );
    }
}
