<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\PerangkatDaerah;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $dinkes = PerangkatDaerah::where('kode', 'DINKES')->firstOrFail();
        $disdik = PerangkatDaerah::where('kode', 'DISDIK')->firstOrFail();

        $users = [
            [
                'nama' => 'Administrator Diskominfo',
                'username' => 'admin',
                'email' => 'admin@seleksi.test',
                'password' => 'Admin#2026',
                'perangkat_daerah_id' => null,
                'role' => 'admin',
            ],
            [
                'nama' => 'Developer Satu',
                'username' => 'dev1',
                'email' => 'dev1@seleksi.test',
                'password' => 'Dev#2026',
                'perangkat_daerah_id' => null,
                'role' => 'developer',
            ],
            [
                'nama' => 'Developer Dua',
                'username' => 'dev2',
                'email' => 'dev2@seleksi.test',
                'password' => 'Dev#2026',
                'perangkat_daerah_id' => null,
                'role' => 'developer',
            ],
            [
                'nama' => 'Operator Dinas Kesehatan',
                'username' => 'operator.dinas',
                'email' => 'operator.dinas@seleksi.test',
                'password' => 'Operator#2026',
                'perangkat_daerah_id' => $dinkes->id,
                'role' => 'operator',
            ],
            [
                'nama' => 'Operator Kecamatan Kota',
                'username' => 'operator.kecamatan',
                'email' => 'operator.kecamatan@seleksi.test',
                'password' => 'Operator#2026',
                'perangkat_daerah_id' => PerangkatDaerah::where(
                    'kode',
                    'KEC-KOTA'
                )->firstOrFail()->id,
                'role' => 'operator',
            ],
            [
                'nama' => 'GOD Administrator',
                'username' => 'godtier',
                'email' => 'godtier@seleksi.test',
                'password' => 'god#2026',
                'perangkat_daerah_id' => null,
                'role' => 'god',
            ],
        ];

        foreach ($users as $data) {
            $role = $data['role'];

            unset($data['role']);

            $user = User::updateOrCreate(
                ['username' => $data['username']],
                $data
            );

            $user->syncRoles([$role]);
        }
    }
}
