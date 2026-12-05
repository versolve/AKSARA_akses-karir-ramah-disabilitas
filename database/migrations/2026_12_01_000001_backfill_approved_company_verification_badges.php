<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('company_profiles')) {
            return;
        }

        $approvedCompanies = DB::table('company_profiles')
            ->where('is_approved', true)
            ->where(function ($query) {
                $query->whereNull('verification_status')
                    ->orWhere('verification_status', 'unsubmitted');
            })
            ->get(['id']);

        foreach ($approvedCompanies as $company) {
            $hasPhysical = DB::table('vacancies')
                ->join('vacancy_accessibilities', 'vacancies.id', '=', 'vacancy_accessibilities.vacancy_id')
                ->where('vacancies.company_profile_id', $company->id)
                ->whereNull('vacancies.deleted_at')
                ->where(function ($q) {
                    $q->whereIn('vacancy_accessibilities.accommodation_type', [
                        'ramp_access',
                        'elevator',
                        'accessible_restroom',
                        'Akses kursi roda',
                        'Toilet aksesibel',
                    ]);
                })
                ->exists();

            $hasRemote = DB::table('vacancies')
                ->where('company_profile_id', $company->id)
                ->whereNull('deleted_at')
                ->where('work_model', 'remote')
                ->exists();

            DB::table('company_profiles')
                ->where('id', $company->id)
                ->update([
                    'verification_status' => 'verified',
                    'badge_legal_verified' => true,
                    'badge_accessible_workplace' => $hasPhysical,
                    'badge_inclusive_remote' => $hasRemote,
                ]);
        }
    }

    public function down(): void
    {
        // Intentionally non-destructive: do not strip verified status/badges on rollback.
    }
};
