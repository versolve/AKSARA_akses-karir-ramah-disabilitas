<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class CompanyFacilityProof extends Model
{
    use HasFactory;

    protected $fillable = [
        'company_verification_id',
        'category',
        'facility_key',
        'facility_name',
        'photo_path',
        'caption',
        'is_approved',
    ];

    protected $casts = [
        'is_approved' => 'boolean',
    ];

    protected $appends = [
        'photo_url',
    ];

    public function getPhotoUrlAttribute(): ?string
    {
        if (!$this->photo_path) {
            return null;
        }

        if (str_starts_with($this->photo_path, 'http')) {
            return $this->photo_path;
        }

        return Storage::disk('public')->url($this->photo_path);
    }

    public function verification(): BelongsTo
    {
        return $this->belongsTo(CompanyVerification::class, 'company_verification_id');
    }
}
