<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('permintaan', function (Blueprint $table) {
            $table->string('judul', 200)->nullable()->change();
            $table->string('jenis', 50)->nullable()->change();
            $table->text('deskripsi')->nullable()->change();
        });
    }

    public function down(): void
    {
        $hasNullValues = DB::table('permintaan')
            ->whereNull('judul')
            ->orWhereNull('jenis')
            ->orWhereNull('deskripsi')
            ->exists();

        if ($hasNullValues) {
            throw new RuntimeException(
                'Rollback dibatalkan: masih terdapat draft dengan field kosong.'
            );
        }

        Schema::table('permintaan', function (Blueprint $table) {
            $table->string('judul', 200)->nullable(false)->change();
            $table->string('jenis', 50)->nullable(false)->change();
            $table->text('deskripsi')->nullable(false)->change();
        });
    }
};
