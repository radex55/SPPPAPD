<?php

namespace App\Filament\Resources\ApiClients\Pages;

use App\Filament\Resources\ApiClients\ApiClientResource;
use App\Models\ApiClient;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\CreateRecord;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class CreateApiClient extends CreateRecord
{
    protected static string $resource = ApiClientResource::class;

    private ?string $plainToken = null;

    protected function handleRecordCreation(array $data): Model
    {
        $this->plainToken = Str::random(64);

        $data['client_key'] = (string) Str::uuid();
        $data['token_hash'] = hash('sha256', $this->plainToken);
        $data['created_by'] = auth()->id();
        $data['last_used_at'] = null;

        return ApiClient::create($data);
    }

    protected function afterCreate(): void
    {
        Notification::make()
            ->title('Tenant Token berhasil dibuat')
            ->body(
                "Salin dan simpan token berikut. Token asli tidak akan ditampilkan kembali:\n\n"
                . $this->plainToken
            )
            ->persistent()
            ->success()
            ->send();
    }
}
