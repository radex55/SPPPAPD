<?php

namespace App\Filament\Resources\Permintaans;

use App\Filament\Resources\Permintaans\Pages\ListPermintaans;
use App\Filament\Resources\Permintaans\Pages\ViewPermintaan;
use App\Filament\Resources\Permintaans\Schemas\PermintaanInfolist;
use App\Filament\Resources\Permintaans\Tables\PermintaansTable;
use App\Models\Permintaan;
use BackedEnum;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;

class PermintaanResource extends Resource
{
    protected static ?string $model = Permintaan::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedClipboardDocumentList;

    protected static ?string $navigationLabel = 'Permintaan';

    protected static ?string $modelLabel = 'Permintaan';

    protected static ?string $pluralModelLabel = 'Data Permintaan';

    protected static ?string $recordTitleAttribute = 'nomor';

    public static function canAccess(): bool
    {
        return auth()->user()?->can('viewAny', Permintaan::class) ?? false;
    }

    public static function getEloquentQuery(): Builder
    {
        $query = parent::getEloquentQuery()
            ->with([
                'perangkatDaerah',
                'pemohon',
                'developer',
                'riwayatStatus.user',
                'media',
            ]);

        $user = auth()->user();

        if ($user?->hasRole('god')) {
            return $query;
        }

        return $query->visibleTo($user);
    }

    public static function infolist(Schema $schema): Schema
    {
        return PermintaanInfolist::configure($schema);
    }

    public static function table(Table $table): Table
    {
        return PermintaansTable::configure($table);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListPermintaans::route('/'),
            'view' => ViewPermintaan::route('/{record}'),
        ];
    }
}
