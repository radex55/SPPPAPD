<?php

namespace App\Filament\Resources\PerangkatDaerahs\Schemas;

use Filament\Forms\Components\TextInput;
use Filament\Schemas\Schema;

class PerangkatDaerahForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('nama')
                    ->label('Nama Perangkat Daerah')
                    ->required()
                    ->maxLength(150),

                TextInput::make('kode')
                    ->label('Kode Perangkat Daerah')
                    ->required()
                    ->maxLength(50)
                    ->unique(ignoreRecord: true),

                TextInput::make('jenis')
                    ->label('Jenis Perangkat Daerah')
                    ->required()
                    ->maxLength(50),
            ]);
    }
}
