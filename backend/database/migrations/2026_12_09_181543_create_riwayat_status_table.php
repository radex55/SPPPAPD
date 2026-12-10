<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('riwayat_status', function (Blueprint $table) {
            $table->id();

            $table->foreignId('permintaan_id')
                ->constrained('permintaan')
                ->restrictOnDelete();

            $table->string('status_dari', 30)->nullable();
            $table->string('status_ke', 30);

            $table->foreignId('user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->text('catatan')->nullable();
            $table->timestamp('waktu')->useCurrent();

            $table->index(['permintaan_id', 'waktu']);
            $table->index('user_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('riwayat_status');
    }
};
