<?php

namespace App\Enums;

enum PermintaanStatus: string
{
    case DRAFT = 'draft';
    case DIAJUKAN = 'diajukan';
    case DIVERIFIKASI = 'diverifikasi';
    case DITOLAK = 'ditolak';
    case DISETUJUI = 'disetujui';
    case DIKERJAKAN = 'dikerjakan';
    case SELESAI = 'selesai';

    public function label(): string
    {
        return match ($this) {
            self::DRAFT => 'Draft',
            self::DIAJUKAN => 'Diajukan',
            self::DIVERIFIKASI => 'Diverifikasi',
            self::DITOLAK => 'Ditolak',
            self::DISETUJUI => 'Disetujui',
            self::DIKERJAKAN => 'Dikerjakan',
            self::SELESAI => 'Selesai',
        };
    }
}
