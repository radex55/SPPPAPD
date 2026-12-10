<?php

namespace App\Filament\Resources\Users\Schemas;

use App\Models\User;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;

class UserForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('nama')
                    ->label('Nama Lengkap')
                    ->required()
                    ->maxLength(255),

                TextInput::make('username')
                    ->label('Username')
                    ->nullable()
                    ->maxLength(50)
                    ->unique(ignoreRecord: true),

                TextInput::make('email')
                    ->label('Email')
                    ->email()
                    ->required()
                    ->maxLength(255)
                    ->unique(ignoreRecord: true),

                Select::make('role')
                    ->label('Role')
                    ->options([
                        'admin' => 'Admin',
                        'developer' => 'Developer',
                        'operator' => 'Operator',
                    ])
                    ->required()
                    ->default('operator')
                    ->visible(fn (?User $record): bool => $record === null)
                    ->live(),

                Select::make('perangkat_daerah_id')
                    ->label('Perangkat Daerah')
                    ->relationship('perangkatDaerah', 'nama')
                    ->searchable()
                    ->preload()
                    ->required(fn (Get $get, ?User $record): bool => $record
                        ? $record->hasRole('operator')
                        : $get('role') === 'operator')
                    ->visible(fn (Get $get, ?User $record): bool => $record
                        ? $record->hasRole('operator')
                        : $get('role') === 'operator'),

                TextInput::make('password')
                    ->label('Password')
                    ->password()
                    ->revealable()
                    ->required(fn (?User $record): bool => $record === null)
                    ->minLength(8)
                    ->dehydrated(fn (?string $state): bool => filled($state))
                    ->visible(fn (?User $record): bool => $record === null),
            ]);
    }
}
