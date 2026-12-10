<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('permintaan', function (Blueprint $table) {
            $table->id();

            $table->string('nomor', 50)->unique();
            $table->string('judul', 200);
            $table->string('jenis', 50);
            $table->text('deskripsi');

            $table->date('target_tanggal')->nullable();

            $table->string('prioritas', 20)->default('sedang');
            $table->string('status', 30)->default('diajukan');

            $table->foreignId('perangkat_daerah_id')
                ->constrained('perangkat_daerah')
                ->restrictOnDelete();

            $table->foreignId('pemohon_id')
                ->constrained('users')
                ->restrictOnDelete();

            $table->foreignId('developer_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();

            $table->index(['status', 'prioritas']);
            $table->index(['perangkat_daerah_id', 'status']);
            $table->index('pemohon_id');
            $table->index('developer_id');
            $table->index('target_tanggal');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('permintaan');
    }
};
