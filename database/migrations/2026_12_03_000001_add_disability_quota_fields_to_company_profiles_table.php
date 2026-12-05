<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('company_profiles', function (Blueprint $table) {
            if (! Schema::hasColumn('company_profiles', 'total_employees')) {
                $table->unsignedInteger('total_employees')->nullable()->after('company_size');
            }
            if (! Schema::hasColumn('company_profiles', 'existing_disability_employees')) {
                $table->unsignedInteger('existing_disability_employees')->default(0)->after('total_employees');
            }
        });
    }

    public function down(): void
    {
        Schema::table('company_profiles', function (Blueprint $table) {
            $columns = array_values(array_filter([
                Schema::hasColumn('company_profiles', 'total_employees') ? 'total_employees' : null,
                Schema::hasColumn('company_profiles', 'existing_disability_employees') ? 'existing_disability_employees' : null,
            ]));

            if (! empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};
