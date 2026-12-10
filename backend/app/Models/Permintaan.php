<?php

namespace App\Models;

use App\Enums\PermintaanStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;

class Permintaan extends Model implements HasMedia
{
    use InteractsWithMedia;
    use SoftDeletes;

    protected $table = 'permintaan';

    protected $fillable = [
        'nomor',
        'judul',
        'jenis',
        'deskripsi',
        'target_tanggal',
        'prioritas',
        'status',
        'jumlah_pengajuan',
        'perangkat_daerah_id',
        'pemohon_id',
        'developer_id',
    ];

    protected function casts(): array
    {
        return [
            'target_tanggal' => 'date',
            'status' => PermintaanStatus::class,
            'jumlah_pengajuan' => 'integer',
            'deleted_at' => 'datetime',
        ];
    }

    public function perangkatDaerah(): BelongsTo
    {
        return $this->belongsTo(PerangkatDaerah::class);
    }

    public function pemohon(): BelongsTo
    {
        return $this->belongsTo(User::class, 'pemohon_id');
    }

    public function developer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'developer_id');
    }

    public function riwayatStatus(): HasMany
    {
        return $this->hasMany(RiwayatStatus::class)
            ->orderBy('waktu');
    }

    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('lampiran')
            ->useDisk('local')
            ->acceptsMimeTypes([
                'application/pdf',
                'image/jpeg',
                'image/png',
            ]);
    }

    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        if ($user->hasRole('admin')) {
            return $user->can('view all permintaan')
                ? $query
                : $query->whereRaw('1 = 0');
        }

        if ($user->hasRole('developer')) {
            return $user->can('view assigned permintaan')
                ? $query->where('developer_id', $user->id)
                : $query->whereRaw('1 = 0');
        }

        if ($user->hasRole('operator')) {
            if (
                ! $user->can('view own permintaan')
                || $user->perangkat_daerah_id === null
            ) {
                return $query->whereRaw('1 = 0');
            }

            return $query
                ->where('pemohon_id', $user->id)
                ->where(
                    'perangkat_daerah_id',
                    $user->perangkat_daerah_id
                );
        }

        return $query->whereRaw('1 = 0');
    }
}
