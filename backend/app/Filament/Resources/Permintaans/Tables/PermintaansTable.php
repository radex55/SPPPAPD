<?php

namespace App\Filament\Resources\Permintaans\Tables;

use App\Enums\PermintaanStatus;
use App\Models\Permintaan;
use App\Models\User;
use App\Services\PermintaanService;
use Filament\Actions\Action;
use Filament\Actions\ViewAction;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Notifications\Notification;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Filters\TrashedFilter;
use Filament\Tables\Table;
use Illuminate\Support\Facades\Gate;

class PermintaansTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('nomor')
                    ->label('Nomor')
                    ->searchable()
                    ->sortable(),

                TextColumn::make('judul')
                    ->label('Judul Permintaan')
                    ->searchable()
                    ->limit(45),

                TextColumn::make('perangkatDaerah.nama')
                    ->label('Perangkat Daerah')
                    ->searchable()
                    ->sortable(),

                TextColumn::make('pemohon.nama')
                    ->label('Pemohon')
                    ->searchable(),

                TextColumn::make('developer.nama')
                    ->label('Developer')
                    ->placeholder('Belum ditugaskan'),

                TextColumn::make('status')
                    ->label('Status')
                    ->badge()
                    ->formatStateUsing(
                        fn (PermintaanStatus $state): string => $state->label()
                    ),

                TextColumn::make('prioritas')
                    ->label('Prioritas')
                    ->badge()
                    ->sortable(),

                TextColumn::make('jumlah_pengajuan')
                    ->label('Jumlah Pengajuan')
                    ->numeric()
                    ->sortable(),

                TextColumn::make('created_at')
                    ->label('Tanggal Dibuat')
                    ->dateTime('d/m/Y H:i')
                    ->sortable(),
            ])
            ->filters([
                SelectFilter::make('status')
                    ->label('Status')
                    ->options([
                        'draft' => 'Draft',
                        'diajukan' => 'Diajukan',
                        'diverifikasi' => 'Diverifikasi',
                        'ditolak' => 'Ditolak',
                        'disetujui' => 'Disetujui',
                        'dikerjakan' => 'Dikerjakan',
                        'selesai' => 'Selesai',
                    ]),

                SelectFilter::make('prioritas')
                    ->label('Prioritas')
                    ->options([
                        'rendah' => 'Rendah',
                        'sedang' => 'Sedang',
                        'tinggi' => 'Tinggi',
                    ]),

                TrashedFilter::make(),
            ])
            ->recordActions([
                ViewAction::make(),

                Action::make('verify')
                    ->label('Verifikasi')
                    ->icon('heroicon-o-check-circle')
                    ->color('success')
                    ->requiresConfirmation()
                    ->visible(fn (Permintaan $record): bool =>
                        auth()->user()?->can('verify', $record) ?? false
                    )
                    ->action(function (Permintaan $record): void {
                        Gate::authorize('verify', $record);

                        app(PermintaanService::class)->verify(
                            $record,
                            auth()->user(),
                            'Permintaan diverifikasi melalui Backoffice.'
                        );

                        Notification::make()
                            ->title('Permintaan berhasil diverifikasi.')
                            ->success()
                            ->send();
                    }),

                Action::make('reject')
                    ->label('Tolak')
                    ->icon('heroicon-o-x-circle')
                    ->color('danger')
                    ->visible(fn (Permintaan $record): bool =>
                        auth()->user()?->can('reject', $record) ?? false
                    )
                    ->form([
                        Textarea::make('reason')
                            ->label('Alasan Penolakan')
                            ->required()
                            ->minLength(3)
                            ->maxLength(5000),
                    ])
                    ->action(function (
                        Permintaan $record,
                        array $data
                    ): void {
                        Gate::authorize('reject', $record);

                        app(PermintaanService::class)->reject(
                            $record,
                            auth()->user(),
                            $data['reason']
                        );

                        Notification::make()
                            ->title('Permintaan berhasil ditolak.')
                            ->success()
                            ->send();
                    }),

                Action::make('setPriority')
                    ->label('Atur Prioritas')
                    ->icon('heroicon-o-flag')
                    ->visible(fn (Permintaan $record): bool =>
                        auth()->user()?->can('setPriority', $record) ?? false
                    )
                    ->form([
                        Select::make('priority')
                            ->label('Prioritas')
                            ->options([
                                'rendah' => 'Rendah',
                                'sedang' => 'Sedang',
                                'tinggi' => 'Tinggi',
                            ])
                            ->required()
                            ->default('sedang'),
                    ])
                    ->action(function (
                        Permintaan $record,
                        array $data
                    ): void {
                        Gate::authorize('setPriority', $record);

                        app(PermintaanService::class)->setPriority(
                            $record,
                            $data['priority'],
                            auth()->user()
                        );

                        Notification::make()
                            ->title('Prioritas berhasil diperbarui.')
                            ->success()
                            ->send();
                    }),

                Action::make('assignDeveloper')
                    ->label('Tugaskan Developer')
                    ->icon('heroicon-o-user-plus')
                    ->visible(fn (Permintaan $record): bool =>
                        auth()->user()?->can('assignDeveloper', $record) ?? false
                    )
                    ->form([
                        Select::make('developer_id')
                            ->label('Developer')
                            ->options(
                                fn (): array => User::query()
                                    ->role('developer')
                                    ->where('is_active', true)
                                    ->orderBy('nama')
                                    ->pluck('nama', 'id')
                                    ->all()
                            )
                            ->searchable()
                            ->required(),

                        Textarea::make('note')
                            ->label('Catatan Penugasan')
                            ->maxLength(5000),
                    ])
                    ->action(function (
                        Permintaan $record,
                        array $data
                    ): void {
                        Gate::authorize('assignDeveloper', $record);

                        app(PermintaanService::class)->assignDeveloper(
                            $record,
                            (int) $data['developer_id'],
                            auth()->user(),
                            $data['note'] ?? null
                        );

                        Notification::make()
                            ->title('Developer berhasil ditugaskan.')
                            ->success()
                            ->send();
                    }),
            ]);
    }
}
