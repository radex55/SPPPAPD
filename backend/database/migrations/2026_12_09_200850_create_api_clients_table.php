<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('api_clients', function (Blueprint $table) {
            $table->id();

            // Identitas aplikasi/client.
            $table->string('name');
            $table->string('client_key')->unique();

            // Hanya hash token yang disimpan.
            $table->string('token_hash', 64)->unique();

            // Status client.
            $table->boolean('is_active')->default(true);

            // Masa berlaku token.
            $table->timestamp('expires_at')->nullable();

            // Audit penggunaan.
            $table->timestamp('last_used_at')->nullable();

            // GOD yang membuat client.
            $table->foreignId('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();

            $table->index('is_active');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('api_clients');
    }
};
