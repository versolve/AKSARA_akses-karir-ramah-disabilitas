<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Vacancy extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'company_profile_id',
        'title',
        'slug',
        'description',
        'job_type',
        'work_model',
        'location',
        'salary_min',
        'salary_max',
        'is_salary_public',
        'experience_level',
        'requirements',
        'skills_required',
        'status',
        'is_for_disability',
        'deadline',
    ];

    protected $casts = [
        'is_salary_public' => 'boolean',
        'is_for_disability' => 'boolean',
        'salary_min' => 'integer',
        'salary_max' => 'integer',
        'requirements' => 'array',
        'skills_required' => 'array',
        'deadline' => 'date',
    ];

    protected $appends = [
        'time_ago',
        'skills_list',
    ];

    public function getTimeAgoAttribute(): string
    {
        return $this->created_at ? $this->created_at->diffForHumans() : 'Baru saja';
    }

    public function getSkillsListAttribute(): array
    {
        $raw = $this->skills_required;
        if (empty($raw)) {
            return [];
        }

        if (is_string($raw)) {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                $raw = $decoded;
            } else {
                return array_values(array_filter(array_map('trim', explode(',', $raw))));
            }
        }

        if (is_array($raw)) {
            // 1. If sequential array of strings
            if (array_is_list($raw) && count(array_filter($raw, 'is_string')) === count($raw)) {
                return array_values(array_filter(array_map('trim', $raw)));
            }

            // 2. Prioritize explicit 'skills' key
            if (!empty($raw['skills']) && is_array($raw['skills'])) {
                $skills = array_filter($raw['skills'], 'is_string');
                if (!empty($skills)) {
                    return array_values(array_filter(array_map('trim', $skills)));
                }
            }

            // 3. Check 'responsibilities'
            if (!empty($raw['responsibilities']) && is_array($raw['responsibilities'])) {
                $extracted = [];
                foreach ($raw['responsibilities'] as $r) {
                    if (is_string($r) && trim($r) !== '') {
                        $t = trim($r);
                        if (strlen($t) <= 30) {
                            $extracted[] = $t;
                        } else {
                            $parts = preg_split('/[,;]+/', $t);
                            $first = trim($parts[0] ?? '');
                            if ($first !== '') {
                                $extracted[] = strlen($first) > 30 ? substr($first, 0, 28) . '...' : $first;
                            }
                        }
                    }
                }
                if (!empty($extracted)) {
                    return array_values(array_unique($extracted));
                }
            }

            // 4. Flatten all string values
            $flat = [];
            array_walk_recursive($raw, function ($val) use (&$flat) {
                if (is_string($val) && trim($val) !== '' && strlen($val) < 50) {
                    $flat[] = trim($val);
                }
            });

            return array_values(array_unique($flat));
        }

        return [];
    }

    protected static function boot()
    {
        parent::boot();

        static::creating(function (Vacancy $vacancy) {
            if (empty($vacancy->slug)) {
                $vacancy->slug = Str::slug($vacancy->title) . '-' . Str::random(6);
            }
        });
    }

    public function companyProfile(): BelongsTo
    {
        return $this->belongsTo(CompanyProfile::class);
    }

    public function accessibilities(): HasMany
    {
        return $this->hasMany(VacancyAccessibility::class);
    }

    public function applications(): HasMany
    {
        return $this->hasMany(Application::class);
    }

    public function aiMatches(): HasMany
    {
        return $this->hasMany(AiJobMatch::class);
    }

    public function savedVacancies(): HasMany
    {
        return $this->hasMany(SavedVacancy::class);
    }

    public function savedByUsers(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(User::class, 'saved_vacancies')->withTimestamps();
    }

    public function favoritedBy(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->savedByUsers();
    }

    public function isFavoritedBy(?User $user): bool
    {
        if (!$user) {
            return false;
        }

        return $this->savedVacancies()->where('user_id', $user->id)->exists();
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', 'active')
            ->where(function (Builder $q) {
                $q->whereNull('deadline')
                  ->orWhereDate('deadline', '>=', now()->toDateString());
            });
    }

    public function isDeadlineExpired(): bool
    {
        return $this->deadline !== null
            && $this->deadline->copy()->startOfDay()->lt(now()->startOfDay());
    }

    public function getQuotaLimit(): ?int
    {
        $skills = (array) ($this->skills_required ?? []);
        if (isset($skills['quota']) && is_numeric($skills['quota']) && (int) $skills['quota'] >= 1) {
            return (int) $skills['quota'];
        }

        return null;
    }

    public function getHiredCount(): int
    {
        return $this->applications()->whereIn('status', ['hired', 'accepted'])->count();
    }

    public function isQuotaFull(): bool
    {
        $quota = $this->getQuotaLimit();

        return $quota !== null && $this->getHiredCount() >= $quota;
    }

    /**
     * Auto-close active vacancies that have passed their deadline and auto-activate scheduled drafts.
     */
    public static function syncPublicationStatuses(): void
    {
        // 1. Auto-close active vacancies past their deadline
        static::where('status', 'active')
            ->whereNotNull('deadline')
            ->whereDate('deadline', '<', now()->toDateString())
            ->update(['status' => 'closed']);

        // 2. Auto-activate scheduled drafts whose publication time has arrived
        static::where('status', 'draft')
            ->whereNotNull('skills_required')
            ->get()
            ->each(function ($vac) {
                $skills = (array) ($vac->skills_required ?? []);
                if (($skills['publish_type'] ?? '') === 'scheduled' && !empty($skills['scheduled_at'])) {
                    try {
                        $scheduledAt = \Carbon\Carbon::parse($skills['scheduled_at']);
                        if ($scheduledAt->isPast()) {
                            $isExpired = $vac->deadline && \Carbon\Carbon::parse($vac->deadline)->isPast();
                            $vac->update(['status' => $isExpired ? 'closed' : 'active']);
                        }
                    } catch (\Throwable $e) {}
                }
            });
    }
}
