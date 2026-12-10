<?php

namespace App\Filament\Resources\Users\Pages;

use App\Filament\Resources\Users\UserResource;
use App\Models\User;
use Filament\Resources\Pages\CreateRecord;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CreateUser extends CreateRecord
{
    protected static string $resource = UserResource::class;

    protected function handleRecordCreation(array $data): Model
    {
        return DB::transaction(function () use ($data): User {
            $role = $data['role'] ?? null;

            if (! in_array($role, ['admin', 'developer', 'operator'], true)) {
                throw ValidationException::withMessages([
                    'role' => 'Role pengguna tidak valid.',
                ]);
            }

            unset($data['role']);

            if ($role !== 'operator') {
                $data['perangkat_daerah_id'] = null;
            } elseif (empty($data['perangkat_daerah_id'])) {
                throw ValidationException::withMessages([
                    'perangkat_daerah_id' => 'Perangkat daerah wajib dipilih untuk operator.',
                ]);
            }

            $user = User::create($data);

            $user->syncRoles([$role]);

            return $user;
        });
    }
}
