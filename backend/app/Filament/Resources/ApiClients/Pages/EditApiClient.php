<?php

namespace App\Filament\Resources\ApiClients\Pages;

use App\Filament\Resources\ApiClients\ApiClientResource;
use Filament\Actions\Action;
use Filament\Actions\ViewAction;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\EditRecord;
use Illuminate\Support\Str;

class EditApiClient extends EditRecord
{
    protected static string $resource = ApiClientResource::class;

    protected function getHeaderActions(): array
    {
        return [
            ViewAction::make(),

            Action::make('rotateToken')
                ->label('Rotasi Tenant Token')
                ->icon('heroicon-o-arrow-path')
                ->color('primary')
                ->requiresConfirmation()
                ->modalHeading('Rotasi Tenant Token')
                ->modalDescription(
                    'Token lama akan langsung tidak berlaku. Pastikan aplikasi siap menggunakan token baru.'
                )
                ->action(function (): void {
                    $plainToken = Str::random(64);

                    $this->getRecord()->forceFill([
                        'token_hash' => hash('sha256', $plainToken),
                    ])->save();

                    Notification::make()
                        ->title('Tenant Token berhasil dirotasi')
                        ->body(
                            "Salin dan simpan token baru berikut. Token asli tidak akan ditampilkan kembali:\n\n"
                            . $plainToken
                        )
                        ->persistent()
                        ->success()
                        ->send();
                }),
        ];
    }
}
