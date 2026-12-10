<?php

use App\Models\Permintaan;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::get(
    '/backoffice/permintaan/{permintaan}/attachments/{mediaId}/download',
    function (Permintaan $permintaan, int $mediaId) {
        Gate::authorize('view', $permintaan);

        $media = $permintaan->getMedia('lampiran')
            ->firstWhere('id', $mediaId);

        abort_if($media === null, 404, 'Lampiran tidak ditemukan.');

        $path = $media->getPath();

        abort_unless(
            is_file($path),
            404,
            'File lampiran tidak ditemukan.'
        );

        return response()->download($path, $media->file_name);
    }
)->middleware(['auth'])
    ->whereNumber('mediaId')
    ->name('backoffice.permintaan.attachments.download');
