<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('permintaan', function (Blueprint $table) {
            $table->unsignedInteger('jumlah_pengajuan')
                ->default(0)
                ->after('status');

            $table->softDeletes();
        });

        Schema::table('permintaan', function (Blueprint $table) {
            $table->string('status', 30)
                ->default('draft')
                ->change();
        });
    }

    public function down(): void
    {
        Schema::table('permintaan', function (Blueprint $table) {
            $table->dropColumn('jumlah_pengajuan');
            $table->dropSoftDeletes();
        });

        Schema::table('permintaan', function (Blueprint $table) {
            $table->string('status', 30)
                ->default('diajukan')
                ->change();
        });
    }
};
