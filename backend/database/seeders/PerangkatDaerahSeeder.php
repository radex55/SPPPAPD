<?php

namespace Database\Seeders;

use App\Models\PerangkatDaerah;
use Illuminate\Database\Seeder;

class PerangkatDaerahSeeder extends Seeder
{
    public function run(): void
    {
        $data = [
            [
                'kode' => 'DINKES',
                'nama' => 'Dinas Kesehatan',
                'jenis' => 'dinas',
            ],
            [
                'kode' => 'DISDIK',
                'nama' => 'Dinas Pendidikan',
                'jenis' => 'dinas',
            ],
            [
                'kode' => 'DISHUB',
                'nama' => 'Dinas Perhubungan',
                'jenis' => 'dinas',
            ],
            [
                'kode' => 'BAPPEDA',
                'nama' => 'Badan Perencanaan Pembangunan Daerah',
                'jenis' => 'badan',
            ],
            [
                'kode' => 'KEC-KOTA',
                'nama' => 'Kecamatan Kota',
                'jenis' => 'kecamatan',
            ],
        ];

        foreach ($data as $item) {
            PerangkatDaerah::updateOrCreate(
                ['kode' => $item['kode']],
                $item
            );
        }
    }
}
