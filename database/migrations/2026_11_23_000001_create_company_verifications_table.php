<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('company_verifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_profile_id')->constrained('company_profiles')->onDelete('cascade');
            $table->string('business_type')->default('badan_usaha'); // 'badan_usaha' atau 'umkm'
            $table->string('status')->default('unsubmitted'); // 'unsubmitted', 'pending', 'verified', 'needs_revision', 'rejected'
            
            // 1. Dokumen Legalitas Usaha
            // Untuk Badan Usaha (PT, CV, Yayasan, Koperasi)
            $table->string('nib_number', 50)->nullable();
            $table->string('nib_file_path')->nullable(); // PDF OSS
            $table->string('npwp_number', 50)->nullable();
            $table->string('npwp_file_path')->nullable(); // PDF / JPG / PNG
            $table->string('akta_file_path')->nullable(); // Akta / SK AHU Kemenkumham
            $table->string('operational_license_file_path')->nullable(); // Izin LPTKS / Disnaker jika ada

            // Untuk UMKM / Usaha Perorangan
            $table->string('owner_ktp_file_path')->nullable();
            $table->string('owner_npwp_file_path')->nullable();
            $table->string('business_photo_1_path')->nullable();
            $table->string('business_photo_2_path')->nullable();
            $table->string('business_location_url')->nullable(); // Google Maps atau Medsos

            // 2. Dokumen Verifikasi PIC / HRD Pendaftar
            $table->string('pic_name')->nullable();
            $table->string('pic_position')->nullable();
            $table->string('pic_email')->nullable();
            $table->string('pic_phone', 30)->nullable();
            $table->string('pic_id_card_path')->nullable(); // KTP atau ID Card PIC
            $table->string('pic_auth_letter_path')->nullable(); // Surat Kuasa / Penunjukan jika email publik
            $table->boolean('is_public_email')->default(false);

            // 3. Fasilitas & Akomodasi Aksesibilitas (Ringkasan checklist)
            $table->json('facilities_data')->nullable();

            // Review & Admin Actions
            $table->text('admin_notes')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('reviewed_at')->nullable();

            // Badges yang Diberikan
            $table->boolean('badge_legal_verified')->default(false);
            $table->boolean('badge_accessible_workplace')->default(false);
            $table->boolean('badge_inclusive_remote')->default(false);

            $table->timestamps();
        });

        Schema::create('company_facility_proofs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_verification_id')->constrained('company_verifications')->onDelete('cascade');
            $table->string('category'); // 'mobility', 'sensory', 'inclusive_workspace'
            $table->string('facility_key'); // e.g. 'ramp_access', 'wide_doors', 'accessible_restroom'
            $table->string('facility_name'); // e.g. 'Jalur Landai (Ramp)'
            $table->string('photo_path'); // Public photo path
            $table->string('caption')->nullable();
            $table->boolean('is_approved')->default(true);
            $table->timestamps();
        });

        Schema::table('company_profiles', function (Blueprint $table) {
            $table->string('verification_status')->default('unsubmitted')->after('is_approved');
            $table->boolean('badge_legal_verified')->default(false)->after('verification_status');
            $table->boolean('badge_accessible_workplace')->default(false)->after('badge_legal_verified');
            $table->boolean('badge_inclusive_remote')->default(false)->after('badge_accessible_workplace');
        });
    }

    public function down(): void
    {
        Schema::table('company_profiles', function (Blueprint $table) {
            $table->dropColumn([
                'verification_status',
                'badge_legal_verified',
                'badge_accessible_workplace',
                'badge_inclusive_remote',
            ]);
        });
        Schema::dropIfExists('company_facility_proofs');
        Schema::dropIfExists('company_verifications');
    }
};
