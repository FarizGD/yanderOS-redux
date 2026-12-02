<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('photos', function (Blueprint $table) {
            $table->string('type', 16)->default('image')->after('file');
            $table->string('poster')->nullable()->after('type');
            $table->string('duration', 16)->nullable()->after('dimensions');
        });
    }

    public function down(): void
    {
        Schema::table('photos', function (Blueprint $table) {
            $table->dropColumn(['type', 'poster', 'duration']);
        });
    }
};
