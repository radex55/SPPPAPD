<?php

namespace App\Filament\Resources\PerangkatDaerahs\Schemas;

use Filament\Infolists\Components\TextEntry;
use Filament\Schemas\Schema;

class PerangkatDaerahInfolist
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextEntry::make('nama')
                    ->label('Nama Perangkat Daerah'),

                TextEntry::make('kode')
                    ->label('Kode'),

                TextEntry::make('jenis')
                    ->label('Jenis'),

                TextEntry::make('users_count')
                    ->label('Jumlah Pengguna')
                    ->numeric(),

                TextEntry::make('permintaan_count')
                    ->label('Jumlah Permintaan')
                    ->numeric(),

                TextEntry::make('created_at')
                    ->label('Dibuat')
                    ->dateTime('d/m/Y H:i'),

                TextEntry::make('updated_at')
                    ->label('Terakhir Diperbarui')
                    ->dateTime('d/m/Y H:i'),
            ]);
    }
}
