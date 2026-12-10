<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('login_throttles', function (Blueprint $table) {
            $table->id();

            $table->char('username_hash', 64)->unique();

            $table->unsignedTinyInteger('failed_attempts')->default(0);

            $table->timestamp('locked_until')->nullable();

            $table->timestamp('last_attempt_at')->nullable();

            $table->timestamps();

            $table->index('locked_until');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('login_throttles');
    }
};
