<?php

namespace App\Filament\Resources\ApiClients\Schemas;

use Filament\Forms\Components\DateTimePicker;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Schemas\Schema;

class ApiClientForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('name')
                    ->label('Nama Aplikasi')
                    ->required()
                    ->maxLength(255),

                Toggle::make('is_active')
                    ->label('Status Aktif')
                    ->default(true)
                    ->required(),

                DateTimePicker::make('expires_at')
                    ->label('Berlaku Sampai')
                    ->seconds(false)
                    ->native(false)
                    ->helperText('Kosongkan jika token tidak memiliki tanggal kedaluwarsa.'),
            ]);
    }
}
