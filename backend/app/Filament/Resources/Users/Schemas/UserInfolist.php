<?php

namespace App\Filament\Resources\Users\Schemas;

use App\Models\User;
use Filament\Infolists\Components\IconEntry;
use Filament\Infolists\Components\TextEntry;
use Filament\Schemas\Schema;

class UserInfolist
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextEntry::make('nama')
                    ->label('Nama Lengkap'),

                TextEntry::make('username')
                    ->label('Username')
                    ->placeholder('-'),

                TextEntry::make('email')
                    ->label('Email'),

                TextEntry::make('role')
                    ->label('Role')
                    ->state(fn (User $record): string => $record->getRoleNames()->map(
                        fn (string $role): string => match ($role) {
                            'god' => 'GOD',
                            'admin' => 'Admin',
                            'developer' => 'Developer',
                            'operator' => 'Operator',
                            default => $role,
                        }
                    )->implode(', ')),

                TextEntry::make('perangkatDaerah.nama')
                    ->label('Perangkat Daerah')
                    ->placeholder('-'),

                IconEntry::make('is_active')
                    ->label('Status Aktif')
                    ->boolean(),

                TextEntry::make('created_at')
                    ->label('Dibuat')
                    ->dateTime('d M Y H:i')
                    ->placeholder('-'),

                TextEntry::make('updated_at')
                    ->label('Terakhir Diperbarui')
                    ->dateTime('d M Y H:i')
                    ->placeholder('-'),
            ]);
    }
}
