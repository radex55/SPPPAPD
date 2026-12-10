<?php

namespace App\Filament\Resources\Users\Tables;

use App\Models\PerangkatDaerah;
use App\Models\User;
use App\Services\UserDeletionService;
use Filament\Actions\Action;
use Filament\Actions\EditAction;
use Filament\Actions\ViewAction;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Notifications\Notification;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Tables\Columns\IconColumn;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Filters\TernaryFilter;
use Filament\Tables\Table;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class UsersTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('nama')
                    ->label('Nama')
                    ->searchable()
                    ->sortable(),

                TextColumn::make('username')
                    ->label('Username')
                    ->searchable()
                    ->placeholder('-'),

                TextColumn::make('email')
                    ->label('Email')
                    ->searchable(),

                TextColumn::make('roles.name')
                    ->label('Role')
                    ->badge()
                    ->separator(',')
                    ->formatStateUsing(fn ($state): string => match ($state) {
                        'god' => 'GOD',
                        'admin' => 'Admin',
                        'developer' => 'Developer',
                        'operator' => 'Operator',
                        default => (string) $state,
                    }),

                TextColumn::make('perangkatDaerah.nama')
                    ->label('Perangkat Daerah')
                    ->placeholder('-')
                    ->searchable(),

                IconColumn::make('is_active')
                    ->label('Status')
                    ->boolean()
                    ->trueColor('success')
                    ->falseColor('danger'),

                TextColumn::make('created_at')
                    ->label('Dibuat')
                    ->dateTime('d M Y H:i')
                    ->sortable()
                    ->toggleable(isToggledHiddenByDefault: true),
            ])
            ->filters([
                SelectFilter::make('role')
                    ->label('Role')
                    ->options([
                        'admin' => 'Admin',
                        'developer' => 'Developer',
                        'operator' => 'Operator',
                    ])
                    ->query(function ($query, array $data): void {
                        if (filled($data['value'] ?? null)) {
                            $query->whereHas('roles', function ($roleQuery) use ($data): void {
                                $roleQuery->where('name', $data['value']);
                            });
                        }
                    }),

                TernaryFilter::make('is_active')
                    ->label('Status')
                    ->trueLabel('Aktif')
                    ->falseLabel('Nonaktif')
                    ->native(false),

                SelectFilter::make('perangkat_daerah_id')
                    ->label('Perangkat Daerah')
                    ->relationship('perangkatDaerah', 'nama')
                    ->searchable()
                    ->preload(),
            ])
            ->recordActions([
                ViewAction::make(),

                EditAction::make(),

                Action::make('changeRole')
                    ->label('Ubah Role')
                    ->icon('heroicon-o-shield-check')
                    ->color('info')
                    ->visible(fn (User $record): bool =>
                        ! $record->hasRole('god')
                        && auth()->user()?->can('updateRole', $record)
                    )
                    ->schema([
                        Select::make('role')
                            ->label('Role Baru')
                            ->options([
                                'admin' => 'Admin',
                                'developer' => 'Developer',
                                'operator' => 'Operator',
                            ])
                            ->required()
                            ->live(),

                        Select::make('perangkat_daerah_id')
                            ->label('Perangkat Daerah')
                            ->options(fn () => PerangkatDaerah::query()
                                ->orderBy('nama')
                                ->pluck('nama', 'id')
                                ->all())
                            ->searchable()
                            ->visible(fn (Get $get): bool => $get('role') === 'operator')
                            ->required(fn (Get $get): bool => $get('role') === 'operator'),
                    ])
                    ->fillForm(fn (User $record): array => [
                        'role' => $record->getRoleNames()->first(),
                        'perangkat_daerah_id' => $record->perangkat_daerah_id,
                    ])
                    ->action(function (User $record, array $data): void {
                        $role = $data['role'] ?? null;

                        if (! in_array($role, ['admin', 'developer', 'operator'], true)) {
                            throw ValidationException::withMessages([
                                'role' => 'Role pengguna tidak valid.',
                            ]);
                        }

                        if ($role === 'operator' && empty($data['perangkat_daerah_id'])) {
                            throw ValidationException::withMessages([
                                'perangkat_daerah_id' => 'Perangkat daerah wajib dipilih untuk operator.',
                            ]);
                        }

                        DB::transaction(function () use ($record, $role, $data): void {
                            $record->syncRoles([$role]);

                            $record->forceFill([
                                'perangkat_daerah_id' => $role === 'operator'
                                    ? $data['perangkat_daerah_id']
                                    : null,
                            ])->save();

                            $record->tokens()->delete();
                        });

                        Notification::make()
                            ->title('Role pengguna berhasil diperbarui')
                            ->success()
                            ->send();
                    }),

                Action::make('toggleStatus')
                    ->label(fn (User $record): string => $record->is_active
                        ? 'Nonaktifkan'
                        : 'Aktifkan')
                    ->icon('heroicon-o-power')
                    ->color(fn (User $record): string => $record->is_active
                        ? 'danger'
                        : 'success')
                    ->requiresConfirmation()
                    ->modalHeading('Ubah Status Pengguna')
                    ->modalDescription(fn (User $record): string => $record->is_active
                        ? 'Pengguna tidak dapat menggunakan akun setelah dinonaktifkan. Token aksesnya akan dicabut.'
                        : 'Pengguna akan dapat menggunakan akun kembali.')
                    ->visible(fn (User $record): bool =>
                        ! $record->hasRole('god')
                        && auth()->user()?->can('updateStatus', $record)
                    )
                    ->action(function (User $record): void {
                        $newStatus = ! $record->is_active;

                        DB::transaction(function () use ($record, $newStatus): void {
                            $record->forceFill([
                                'is_active' => $newStatus,
                            ])->save();

                            if (! $newStatus) {
                                $record->tokens()->delete();
                            }
                        });

                        Notification::make()
                            ->title($newStatus
                                ? 'Pengguna berhasil diaktifkan'
                                : 'Pengguna berhasil dinonaktifkan')
                            ->success()
                            ->send();
                    }),

                Action::make('resetPassword')
                    ->label('Reset Password')
                    ->icon('heroicon-o-key')
                    ->color('warning')
                    ->visible(fn (User $record): bool =>
                        ! $record->hasRole('god')
                        && auth()->user()?->can('resetPassword', $record)
                    )
                    ->schema([
                        TextInput::make('password')
                            ->label('Password Baru')
                            ->password()
                            ->revealable()
                            ->required()
                            ->minLength(8),

                        TextInput::make('password_confirmation')
                            ->label('Konfirmasi Password Baru')
                            ->password()
                            ->revealable()
                            ->required(),
                    ])
                    ->action(function (User $record, array $data): void {
                        if ($data['password'] !== $data['password_confirmation']) {
                            throw ValidationException::withMessages([
                                'password_confirmation' => 'Konfirmasi password tidak cocok.',
                            ]);
                        }

                        DB::transaction(function () use ($record, $data): void {
                            $record->forceFill([
                                'password' => $data['password'],
                            ])->save();

                            $record->tokens()->delete();
                        });

                        Notification::make()
                            ->title('Password berhasil direset')
                            ->body('Semua token akses pengguna telah dicabut.')
                            ->success()
                            ->send();
                    }),

                Action::make('deleteUser')
                    ->label('Hapus')
                    ->icon('heroicon-o-trash')
                    ->color('danger')
                    ->requiresConfirmation()
                    ->modalHeading('Hapus Pengguna')
                    ->modalDescription(
                        'Pengguna hanya dapat dihapus jika tidak memiliki data permintaan atau riwayat.'
                    )
                    ->visible(fn (User $record): bool =>
                        auth()->user()?->can('delete', $record) ?? false
                    )
                    ->action(function (
                        User $record,
                        UserDeletionService $deletionService
                    ): void {
                        Gate::authorize('delete', $record);

                        $deleted = $deletionService->delete($record);

                        if (! $deleted) {
                            Notification::make()
                                ->title('Pengguna tidak dapat dihapus')
                                ->body(
                                    'Pengguna tidak dapat dihapus karena masih memiliki data permintaan atau riwayat. Nonaktifkan akun sebagai gantinya.'
                                )
                                ->danger()
                                ->persistent()
                                ->send();

                            return;
                        }

                        Notification::make()
                            ->title('Pengguna berhasil dihapus')
                            ->success()
                            ->send();
                    }),
            ]);
    }
}
