<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    /**
     * Melihat daftar pengguna.
     */
    public function viewAny(User $user): bool
    {
        return $user->hasRole('admin')
            && $user->can('view users');
    }

    /**
     * Melihat detail pengguna.
     */
    public function view(User $user, User $target): bool
    {
        return $user->hasRole('admin')
            && $user->can('view users')
            && ! $target->hasRole('god');
    }

    /**
     * Membuat pengguna.
     */
    public function create(User $user): bool
    {
        return $user->hasRole('admin')
            && $user->can('create users');
    }

    /**
     * Mengubah data umum pengguna.
     */
    public function update(User $user, User $target): bool
    {
        return $user->hasRole('admin')
            && $user->can('update users')
            && ! $target->hasRole('god');
    }

    /**
     * Menghapus pengguna.
     */
    public function delete(User $user, User $target): bool
    {
        return $user->hasRole('admin')
            && $user->can('delete users')
            && ! $target->hasRole('god')
            && $target->id !== $user->id;
    }

    /**
     * Menonaktifkan atau mengaktifkan pengguna.
     */
    public function updateStatus(User $user, User $target): bool
    {
        return $user->hasRole('admin')
            && $user->can('update users')
            && ! $target->hasRole('god')
            && $target->id !== $user->id;
    }

    /**
     * Mengubah role pengguna.
     */
    public function updateRole(User $user, User $target): bool
    {
        return $user->hasRole('admin')
            && $user->can('update users')
            && ! $target->hasRole('god')
            && $target->id !== $user->id;
    }

    /**
     * Mereset password pengguna.
     */
    public function resetPassword(User $user, User $target): bool
    {
        return $user->hasRole('admin')
            && $user->can('update users')
            && ! $target->hasRole('god')
            && $target->id !== $user->id;
    }

    /**
     * Menonaktifkan penghapusan massal oleh admin.
     */
    public function deleteAny(User $user): bool
    {
        return false;
    }
}
