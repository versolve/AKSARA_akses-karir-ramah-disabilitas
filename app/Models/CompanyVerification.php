<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CompanyVerification extends Model
{
    use HasFactory;

    protected $fillable = [
        'company_profile_id',
        'business_type',
        'status',
        'nib_number',
        'nib_file_path',
        'npwp_number',
        'npwp_file_path',
        'akta_file_path',
        'operational_license_file_path',
        'owner_ktp_file_path',
        'owner_npwp_file_path',
        'business_photo_1_path',
        'business_photo_2_path',
        'business_location_url',
        'pic_name',
        'pic_position',
        'pic_email',
        'pic_phone',
        'pic_id_card_path',
        'pic_auth_letter_path',
        'is_public_email',
        'facilities_data',
        'admin_notes',
        'reviewed_by',
        'submitted_at',
        'reviewed_at',
        'badge_legal_verified',
        'badge_accessible_workplace',
        'badge_inclusive_remote',
    ];

    protected $casts = [
        'is_public_email' => 'boolean',
        'facilities_data' => 'array',
        'submitted_at' => 'datetime',
        'reviewed_at' => 'datetime',
        'badge_legal_verified' => 'boolean',
        'badge_accessible_workplace' => 'boolean',
        'badge_inclusive_remote' => 'boolean',
    ];

    public function companyProfile(): BelongsTo
    {
        return $this->belongsTo(CompanyProfile::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function facilityProofs(): HasMany
    {
        return $this->hasMany(CompanyFacilityProof::class);
    }
}
