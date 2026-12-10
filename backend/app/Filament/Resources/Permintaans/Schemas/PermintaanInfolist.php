<?php

namespace App\Filament\Resources\Permintaans\Schemas;

use App\Enums\PermintaanStatus;
use App\Models\Permintaan;
use Filament\Infolists\Components\RepeatableEntry;
use Filament\Infolists\Components\TextEntry;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;
use Illuminate\Support\Facades\Gate;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

class PermintaanInfolist
{
    public static function configure(Schema $schema): Schema
    {
        return $schema->components([
            Section::make('Informasi Permintaan')
                ->schema([
                    TextEntry::make('nomor')
                        ->label('Nomor Permintaan'),

                    TextEntry::make('judul')
                        ->label('Judul'),

                    TextEntry::make('jenis')
                        ->label('Jenis Permintaan'),

                    TextEntry::make('deskripsi')
                        ->label('Deskripsi')
                        ->columnSpanFull(),

                    TextEntry::make('perangkatDaerah.nama')
                        ->label('Perangkat Daerah'),

                    TextEntry::make('pemohon.nama')
                        ->label('Pemohon'),

                    TextEntry::make('developer.nama')
                        ->label('Developer')
                        ->placeholder('Belum ditugaskan'),

                    TextEntry::make('target_tanggal')
                        ->label('Target Penyelesaian')
                        ->date('d/m/Y')
                        ->placeholder('-'),

                    TextEntry::make('prioritas')
                        ->label('Prioritas')
                        ->badge(),

                    TextEntry::make('status')
                        ->label('Status')
                        ->badge()
                        ->formatStateUsing(
                            fn (PermintaanStatus $state): string => $state->label()
                        ),

                    TextEntry::make('jumlah_pengajuan')
                        ->label('Jumlah Pengajuan')
                        ->numeric(),

                    TextEntry::make('created_at')
                        ->label('Tanggal Dibuat')
                        ->dateTime('d/m/Y H:i'),

                    TextEntry::make('updated_at')
                        ->label('Terakhir Diperbarui')
                        ->dateTime('d/m/Y H:i'),
                ])
                ->columns(2),

            Section::make('Lampiran')
                ->schema([
                    RepeatableEntry::make('lampiran')
                        ->label('')
                        ->state(
                            fn (Permintaan $record) => $record->getMedia('lampiran')
                        )
                        ->schema([
                            TextEntry::make('file_name')
                                ->label('Nama File')
                                ->url(
                                    fn (Media $record): string => route(
                                        'backoffice.permintaan.attachments.download',
                                        [
                                            'permintaan' => $record->model_id,
                                            'mediaId' => $record->id,
                                        ]
                                    )
                                )
                                ->openUrlInNewTab(),

                            TextEntry::make('mime_type')
                                ->label('Tipe File'),

                            TextEntry::make('size')
                                ->label('Ukuran')
                                ->formatStateUsing(
                                    fn (int $state): string => number_format(
                                        $state / 1024,
                                        2
                                    ) . ' KB'
                                ),
                        ])
                        ->columns(2),
                ])
                ->visible(
                    fn (Permintaan $record): bool => $record
                        ->getMedia('lampiran')
                        ->isNotEmpty()
                ),

            Section::make('Riwayat Status')
                ->schema([
                    RepeatableEntry::make('riwayatStatus')
                        ->label('')
                        ->schema([
                            TextEntry::make('status_dari')
                                ->label('Status Sebelumnya')
                                ->formatStateUsing(
                                    fn (?string $state): string => $state
                                        ? (PermintaanStatus::tryFrom($state)?->label() ?? $state)
                                        : 'Status Awal'
                                ),

                            TextEntry::make('status_ke')
                                ->label('Status Berikutnya')
                                ->formatStateUsing(
                                    fn (string $state): string => PermintaanStatus::tryFrom($state)?->label()
                                        ?? $state
                                ),

                            TextEntry::make('user.nama')
                                ->label('Dilakukan Oleh')
                                ->placeholder('Pengguna tidak tersedia'),

                            TextEntry::make('waktu')
                                ->label('Waktu')
                                ->dateTime('d/m/Y H:i'),

                            TextEntry::make('catatan')
                                ->label('Catatan')
                                ->placeholder('-')
                                ->columnSpanFull(),
                        ])
                        ->columns(2),
                ])
                ->visible(
                    fn (Permintaan $record): bool => Gate::allows(
                        'viewHistory',
                        $record
                    )
                ),
        ]);
    }
}
