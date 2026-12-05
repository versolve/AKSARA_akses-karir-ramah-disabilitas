<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CompanyProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'company_name',
        'industry',
        'address',
        'location',
        'website',
        'logo_path',
        'description',
        'workplace_accessibility',
        'company_size',
        'total_employees',
        'existing_disability_employees',
        'founded_year',
        'company_type',
        'is_approved',
        'verification_status',
        'badge_legal_verified',
        'badge_accessible_workplace',
        'badge_inclusive_remote',
    ];

    protected $casts = [
        'is_approved' => 'boolean',
        'badge_legal_verified' => 'boolean',
        'badge_accessible_workplace' => 'boolean',
        'badge_inclusive_remote' => 'boolean',
        'total_employees' => 'integer',
        'existing_disability_employees' => 'integer',
    ];

    protected $appends = [
        'logo_url',
    ];

    public function getLogoUrlAttribute(): ?string
    {
        if ($this->logo_path) {
            if (str_starts_with($this->logo_path, 'http')) {
                return $this->logo_path;
            }
            return asset('storage/' . ltrim($this->logo_path, '/'));
        }

        $user = $this->relationLoaded('user') ? $this->user : ($this->user_id ? $this->user()->first() : null);
        if ($user && $user->avatar) {
            return $user->avatar;
        }

        return null;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function vacancies(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Vacancy::class);
    }

    public function reports(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(CompanyReport::class);
    }

    public function verifications(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(CompanyVerification::class);
    }

    public function latestVerification(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(CompanyVerification::class)->latestOfMany();
    }

    public function isVerified(): bool
    {
        return (bool) $this->is_approved || $this->verification_status === 'verified';
    }

    public function hasLegalBadge(): bool
    {
        return (bool) $this->badge_legal_verified;
    }

    public function hasAccessibleBadge(): bool
    {
        return (bool) $this->badge_accessible_workplace;
    }

    public function hasRemoteBadge(): bool
    {
        return (bool) $this->badge_inclusive_remote;
    }

    /**
     * Calculate statutory disability employment quota compliance under UU No. 8 Tahun 2016 Pasal 53:
     * - 2% for Pemerintah / Pemda / BUMN / BUMD
     * - 1% for private sector companies (Swasta)
     *
     * @return array<string, mixed>
     */
    public function resolveDisabilityQuotaSummary(): array
    {
        $companyType = (string) ($this->company_type ?? 'Perseroan Terbatas (PT)');
        $normalizedType = mb_strtolower($companyType);

        $isStateSector = str_contains($normalizedType, 'bumn')
            || str_contains($normalizedType, 'bumd')
            || str_contains($normalizedType, 'pemerintah')
            || str_contains($normalizedType, 'institusi publik')
            || str_contains($normalizedType, 'negara')
            || str_contains($normalizedType, 'daerah');

        $requiredPercentage = $isStateSector ? 2 : 1;
        $sectorLabel = $isStateSector
            ? 'Pemerintah / BUMN / BUMD (Minimal 2%)'
            : 'Perusahaan Swasta (Minimal 1%)';

        $hiredViaProsera = (int) Application::query()
            ->whereHas('vacancy', fn ($q) => $q->where('company_profile_id', $this->id))
            ->whereIn('status', ['hired', 'accepted'])
            ->whereHas('jobSeekerProfile.user.accessibilityProfile', function ($aq) {
                $aq->whereNotNull('disability_types')
                    ->where('disability_types', '!=', '[]')
                    ->where('disability_types', '!=', '');
            })
            ->distinct('job_seeker_profile_id')
            ->count('job_seeker_profile_id');

        $existingDisability = max(0, (int) ($this->existing_disability_employees ?? 0));
        $totalDisabilityEmployees = $existingDisability + $hiredViaProsera;
        $totalEmployees = max(0, (int) ($this->total_employees ?? 0));
        $hasEmployeeCount = $totalEmployees > 0;

        $requiredMinimum = $hasEmployeeCount
            ? (int) ceil($totalEmployees * ($requiredPercentage / 100))
            : null;

        $actualPercentage = $hasEmployeeCount
            ? round(($totalDisabilityEmployees / $totalEmployees) * 100, 2)
            : 0.0;

        $isCompliant = $hasEmployeeCount
            ? $totalDisabilityEmployees >= $requiredMinimum
            : null;

        $shortfall = $hasEmployeeCount
            ? max(0, $requiredMinimum - $totalDisabilityEmployees)
            : null;

        return [
            'company_type' => $companyType,
            'is_state_sector' => $isStateSector,
            'sector_label' => $sectorLabel,
            'required_percentage' => $requiredPercentage,
            'total_employees' => $hasEmployeeCount ? $totalEmployees : null,
            'existing_disability_employees' => $existingDisability,
            'hired_disability_via_prosera' => $hiredViaProsera,
            'total_disability_employees' => $totalDisabilityEmployees,
            'required_minimum' => $requiredMinimum,
            'actual_percentage' => $actualPercentage,
            'is_compliant' => $isCompliant,
            'shortfall' => $shortfall,
            'has_employee_count' => $hasEmployeeCount,
        ];
    }
}
