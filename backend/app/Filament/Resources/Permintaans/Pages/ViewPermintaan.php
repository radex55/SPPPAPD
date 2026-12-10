<?php

namespace App\Filament\Resources\Permintaans\Pages;

use App\Filament\Resources\Permintaans\PermintaanResource;
use Filament\Resources\Pages\ViewRecord;

class ViewPermintaan extends ViewRecord
{
    protected static string $resource = PermintaanResource::class;

    protected function getHeaderActions(): array
    {
        return [];
    }
}
