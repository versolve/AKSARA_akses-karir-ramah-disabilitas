<?php

namespace App\Http\Controllers\Company;

use App\Http\Controllers\Controller;
use App\Models\Application;
use App\Models\CompanyProfile;
use App\Models\JobSeekerProfile;
use App\Models\Vacancy;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CandidateController extends Controller
{
    private function getCompanyProfile(Request $request): CompanyProfile
    {
        $company = $request->user()->companyProfile;
        if (!$company) {
            $company = CompanyProfile::create([
                'user_id' => $request->user()->id,
                'company_name' => $request->user()->name,
                'address' => 'Belum diisi',
            ]);
        }
        return $company;
    }

    public function index(Request $request): Response
    {
        $company = $this->getCompanyProfile($request);

        // Filter queries for Talent Pool (Unique JobSeekerProfile)
        $search = $request->query('search', '');
        $vacancyFilter = $request->query('vacancy', 'all');
        $skillFilter = $request->query('skill', 'all');
        $statusFilter = $request->query('status', 'all');
        $disabilityFilter = $request->query('disability', 'all');

        // Company vacancies for dropdown
        $vacancies = Vacancy::where('company_profile_id', $company->id)
            ->select('id', 'title')
            ->orderBy('title')
            ->get();

        // Base Query: UNIQUE JobSeekerProfiles who have applied to this company
        $baseSeekersQuery = JobSeekerProfile::whereHas('applications.vacancy', function ($q) use ($company) {
            $q->where('company_profile_id', $company->id);
        });

        // Load all unique profiles in this company's talent pool to calculate accurate diversity & skill metrics
        $allPoolSeekers = (clone $baseSeekersQuery)
            ->with([
                'user.accessibilityProfile',
                'applications' => function ($aq) use ($company) {
                    $aq->whereHas('vacancy', fn ($vq) => $vq->where('company_profile_id', $company->id))
                        ->with('vacancy')
                        ->latest('applied_at');
                },
            ])
            ->get();

        $totalTalents = $allPoolSeekers->count();
        $disabilityTalentsCount = 0;
        $cvReadyCount = 0;
        $potentialCount = 0;

        $diversityCounts = [
            'netra' => 0,
            'rungu' => 0,
            'fisik' => 0,
            'other_disability' => 0,
            'non_disability' => 0,
        ];
        $skillFrequency = [];

        foreach ($allPoolSeekers as $seeker) {
            $accTypes = is_array($seeker->user?->accessibilityProfile?->disability_types)
                ? array_values(array_filter(array_map('strtolower', $seeker->user->accessibilityProfile->disability_types)))
                : [];

            if (count($accTypes) > 0) {
                $disabilityTalentsCount++;
                $primaryType = $accTypes[0];
                if (str_contains($primaryType, 'netra')) {
                    $diversityCounts['netra']++;
                } elseif (str_contains($primaryType, 'rungu')) {
                    $diversityCounts['rungu']++;
                } elseif (str_contains($primaryType, 'fisik')) {
                    $diversityCounts['fisik']++;
                } else {
                    $diversityCounts['other_disability']++;
                }
            } else {
                $diversityCounts['non_disability']++;
            }

            $hasCv = !empty($seeker->cv_path)
                || !empty($seeker->portfolio_url)
                || $seeker->applications->contains(fn ($a) => !empty($a->cv_path));
            if ($hasCv) {
                $cvReadyCount++;
            }

            $hasPotential = $seeker->applications->contains(fn ($a) => in_array($a->status, ['interview', 'hired', 'accepted'], true));
            if ($hasPotential) {
                $potentialCount++;
            }

            if (is_array($seeker->skills)) {
                foreach ($seeker->skills as $sk) {
                    if (is_string($sk) && trim($sk) !== '') {
                        $clean = trim($sk);
                        $skillFrequency[$clean] = ($skillFrequency[$clean] ?? 0) + 1;
                    }
                }
            }
        }

        arsort($skillFrequency);
        $availableSkills = array_slice(array_keys($skillFrequency), 0, 25);

        $calcPct = fn (int $count): int => $totalTalents > 0 ? (int) round(($count / $totalTalents) * 100) : 0;

        $stats = [
            'total_candidates' => $totalTalents,
            'disability_talents' => $disabilityTalentsCount,
            'disability_pct' => $calcPct($disabilityTalentsCount),
            'cv_received' => $cvReadyCount,
            'cv_pct' => $calcPct($cvReadyCount),
            'potential_talents' => $potentialCount,
            'potential_pct' => $calcPct($potentialCount),
            'diversity' => [
                'netra' => $diversityCounts['netra'],
                'netra_pct' => $calcPct($diversityCounts['netra']),
                'rungu' => $diversityCounts['rungu'],
                'rungu_pct' => $calcPct($diversityCounts['rungu']),
                'fisik' => $diversityCounts['fisik'],
                'fisik_pct' => $calcPct($diversityCounts['fisik']),
                'other_disability' => $diversityCounts['other_disability'],
                'other_disability_pct' => $calcPct($diversityCounts['other_disability']),
                'non_disability' => $diversityCounts['non_disability'],
                'non_disability_pct' => $calcPct($diversityCounts['non_disability']),
            ],
        ];

        // 2. Filtered Query on Unique Talent Profiles
        $query = (clone $baseSeekersQuery)
            ->with([
                'user.accessibilityProfile',
                'applications' => function ($aq) use ($company) {
                    $aq->whereHas('vacancy', fn ($vq) => $vq->where('company_profile_id', $company->id))
                        ->with('vacancy')
                        ->latest('applied_at');
                },
            ])
            ->withMax([
                'applications as latest_applied_at' => function ($aq) use ($company) {
                    $aq->whereHas('vacancy', fn ($vq) => $vq->where('company_profile_id', $company->id));
                },
            ], 'applied_at');

        if (!empty($search)) {
            $query->where(function ($q) use ($search, $company) {
                $q->whereHas('user', function ($uq) use ($search) {
                    $uq->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                })
                ->orWhere('current_job_title', 'like', "%{$search}%")
                ->orWhere('domicile', 'like', "%{$search}%")
                ->orWhere('education', 'like', "%{$search}%")
                ->orWhere('skills', 'like', "%{$search}%")
                ->orWhereHas('applications.vacancy', function ($vq) use ($search, $company) {
                    $vq->where('company_profile_id', $company->id)
                        ->where('title', 'like', "%{$search}%");
                });
            });
        }

        if ($vacancyFilter !== 'all' && is_numeric($vacancyFilter)) {
            $query->whereHas('applications', fn ($aq) => $aq->where('vacancy_id', (int) $vacancyFilter));
        }

        if ($skillFilter !== 'all' && $skillFilter !== '') {
            $query->where('skills', 'like', "%{$skillFilter}%");
        }

        if ($statusFilter !== 'all') {
            $query->whereHas('applications', function ($aq) use ($company, $statusFilter) {
                $aq->whereHas('vacancy', fn ($vq) => $vq->where('company_profile_id', $company->id));
                if ($statusFilter === 'lulus_seleksi') {
                    $aq->whereIn('status', ['hired', 'accepted']);
                } elseif ($statusFilter === 'dalam_proses') {
                    $aq->whereIn('status', ['reviewed', 'interview']);
                } elseif ($statusFilter === 'seleksi_admin') {
                    $aq->where('status', 'submitted');
                } elseif ($statusFilter === 'ditolak') {
                    $aq->whereIn('status', ['rejected', 'withdrawn']);
                } else {
                    $aq->where('status', $statusFilter);
                }
            });
        }

        if ($disabilityFilter !== 'all') {
            if ($disabilityFilter === 'non_disability') {
                $query->whereDoesntHave('user.accessibilityProfile', function ($aq) {
                    $aq->whereNotNull('disability_types')
                        ->where('disability_types', '!=', '[]')
                        ->where('disability_types', '!=', '');
                });
            } else {
                $query->whereHas('user.accessibilityProfile', function ($aq) use ($disabilityFilter) {
                    $aq->where('disability_types', 'like', "%{$disabilityFilter}%");
                });
            }
        }

        $paginatedSeekers = $query->orderByDesc('latest_applied_at')->paginate(10)->withQueryString();

        // 3. Format Unique Talent Pool Rows
        $displayCandidates = [];
        $bgColors = [
            'bg-blue-100 text-[#1769E0]',
            'bg-purple-100 text-purple-600',
            'bg-emerald-100 text-emerald-600',
            'bg-amber-100 text-amber-700',
            'bg-rose-100 text-rose-600',
        ];

        $mapStatusMeta = function (string $status): array {
            $key = match ($status) {
                'submitted' => 'seleksi_admin',
                'reviewed', 'interview' => 'dalam_proses',
                'hired', 'accepted' => 'lulus_seleksi',
                'rejected', 'withdrawn' => 'ditolak',
                default => 'dalam_proses',
            };
            $color = match ($key) {
                'lulus_seleksi' => 'bg-emerald-50 text-emerald-600 border border-emerald-200',
                'dalam_proses' => 'bg-blue-50 text-blue-600 border border-blue-200',
                'seleksi_admin' => 'bg-amber-50 text-amber-700 border border-amber-200',
                'ditolak' => 'bg-rose-50 text-rose-600 border border-rose-200',
                default => 'bg-slate-50 text-slate-600 border border-slate-200',
            };
            $label = match ($key) {
                'lulus_seleksi' => 'Pernah Lulus Seleksi',
                'dalam_proses' => 'Sedang Diproses',
                'seleksi_admin' => 'Baru Melamar',
                'ditolak' => 'Silver Medalist (Ditolak)',
                default => 'Dalam Proses',
            };
            $priority = match ($key) {
                'lulus_seleksi' => 4,
                'dalam_proses' => 3,
                'seleksi_admin' => 2,
                default => 1,
            };

            return compact('key', 'color', 'label', 'priority');
        };

        foreach ($paginatedSeekers->items() as $profile) {
            $user = $profile->user;
            $acc = $user?->accessibilityProfile;
            $companyApps = $profile->applications;
            $latestApp = $companyApps->first();

            $avatarUrl = null;
            if ($user?->avatar) {
                $avatarUrl = str_starts_with($user->avatar, 'http')
                    ? $user->avatar
                    : (str_starts_with($user->avatar, '/') ? $user->avatar : '/' . $user->avatar);
            }

            $name = $user?->name ?? 'Kandidat';
            $words = explode(' ', trim($name));
            $initials = strtoupper(substr($words[0], 0, 1) . (isset($words[1]) ? substr($words[1], 0, 1) : ''));

            $educationStr = 'Pendidikan belum diisi';
            if (!empty($profile->educations) && is_array($profile->educations) && count($profile->educations) > 0) {
                $firstEdu = $profile->educations[0];
                $degree = $firstEdu['degree'] ?? $firstEdu['major'] ?? '';
                $institution = $firstEdu['institution'] ?? $firstEdu['school'] ?? '';
                $educationStr = trim("{$degree} {$institution}") ?: ($profile->education ?? 'Pendidikan belum diisi');
            } elseif (!empty($profile->education)) {
                $educationStr = $profile->education;
            }

            $skills = is_array($profile->skills) ? array_values(array_filter($profile->skills, 'is_string')) : [];
            $firstThreeSkills = array_slice($skills, 0, 3);
            $moreSkillsCount = max(0, count($skills) - 3);

            $disabilityList = is_array($acc?->disability_types) ? $acc->disability_types : [];
            $disabilityLabels = array_map(function ($d) {
                return match (strtolower($d)) {
                    'netra' => 'Disabilitas Netra',
                    'rungu' => 'Disabilitas Rungu / Wicara',
                    'fisik' => 'Disabilitas Fisik',
                    'intelektual' => 'Disabilitas Intelektual',
                    'mental' => 'Disabilitas Mental / Neurodivergent',
                    default => ucfirst($d),
                };
            }, $disabilityList);
            $disabilityType = count($disabilityLabels) > 0 ? implode(', ', $disabilityLabels) : 'Non-Disabilitas';

            $applicationsHistory = [];
            $bestMeta = null;
            foreach ($companyApps as $appItem) {
                $meta = $mapStatusMeta((string) $appItem->status);
                if (!$bestMeta || $meta['priority'] > $bestMeta['priority']) {
                    $bestMeta = $meta;
                }
                $applicationsHistory[] = [
                    'id' => $appItem->id,
                    'vacancy_title' => $appItem->vacancy?->title ?? 'Posisi Umum',
                    'status_label' => match ($appItem->status) {
                        'submitted' => 'Seleksi Administrasi',
                        'reviewed' => 'Ditinjau',
                        'interview' => 'Wawancara',
                        'hired', 'accepted' => 'Lulus Seleksi',
                        'rejected', 'withdrawn' => 'Ditolak',
                        default => 'Dalam Proses',
                    },
                    'status_color' => $meta['color'],
                    'applied_at' => $appItem->applied_at ? $appItem->applied_at->format('d M Y') : $appItem->created_at->format('d M Y'),
                ];
            }

            $bestMeta ??= $mapStatusMeta('submitted');
            $color = $bgColors[abs(crc32($name)) % count($bgColors)];

            $cvPath = $profile->cv_path ?: ($latestApp?->cv_path ?? null);
            if ($cvPath && !\Illuminate\Support\Facades\Storage::disk('public')->exists($cvPath) && $latestApp?->cv_path && \Illuminate\Support\Facades\Storage::disk('public')->exists($latestApp->cv_path)) {
                $cvPath = $latestApp->cv_path;
            }
            $cvUrl = $cvPath ? asset('storage/' . $cvPath) : null;

            $displayCandidates[] = [
                'id' => $latestApp?->id ?? $profile->id,
                'profile_id' => $profile->id,
                'name' => $name,
                'email' => $user?->email ?? '-',
                'phone' => $profile->phone ?: '-',
                'domicile' => $profile->domicile ?: '-',
                'current_job_title' => $profile->current_job_title ?: ($latestApp?->vacancy?->title ?? 'Talenta Profabel'),
                'bio' => $profile->bio ?: '',
                'linkedin_url' => $profile->linkedin_url,
                'portfolio_url' => $profile->portfolio_url,
                'avatar' => $avatarUrl,
                'initials' => $initials,
                'color' => $color,
                'education' => $educationStr,
                'applied_position' => $latestApp?->vacancy?->title ?? 'Posisi Umum',
                'applications_count' => $companyApps->count(),
                'applications_history' => $applicationsHistory,
                'skills' => $firstThreeSkills,
                'all_skills' => $skills,
                'skills_more_count' => $moreSkillsCount,
                'disability_type' => $disabilityType,
                'is_disabled' => count($disabilityLabels) > 0,
                'status' => $bestMeta['key'],
                'status_label' => $bestMeta['label'],
                'status_color' => $bestMeta['color'],
                'cv_url' => $cvUrl,
                'applied_at' => $latestApp?->applied_at ? $latestApp->applied_at->format('d M Y') : ($latestApp?->created_at?->format('d M Y') ?? '-'),
                'notes' => $latestApp?->status_notes ?? '',
            ];
        }

        // 4. Latest unique talents joined
        $recentTalents = collect($displayCandidates)->take(5)->map(fn ($c) => [
            'id' => $c['id'],
            'name' => $c['name'],
            'role' => $c['current_job_title'],
            'applications_count' => $c['applications_count'],
            'time' => $c['applied_at'],
            'disability_type' => $c['disability_type'],
        ])->values()->all();

        return Inertia::render('company/candidates/index', [
            'candidates' => $displayCandidates,
            'stats' => $stats,
            'vacancies' => $vacancies,
            'availableSkills' => $availableSkills,
            'recentTalents' => $recentTalents,
            'filters' => [
                'search' => $search,
                'vacancy' => $vacancyFilter,
                'skill' => $skillFilter,
                'status' => $statusFilter,
                'disability' => $disabilityFilter,
            ],
            'pagination' => [
                'current_page' => $paginatedSeekers->currentPage(),
                'last_page' => $paginatedSeekers->lastPage(),
                'total' => $paginatedSeekers->total(),
                'from' => $paginatedSeekers->firstItem() ?? 0,
                'to' => $paginatedSeekers->lastItem() ?? 0,
                'links' => $paginatedSeekers->linkCollection()->toArray(),
            ],
        ]);
    }

    public function show(Request $request, $id): Response
    {
        $company = $this->getCompanyProfile($request);

        // Find real application
        $application = Application::whereHas('vacancy', function ($q) use ($company) {
            $q->where('company_profile_id', $company->id);
        })
        ->with([
            'jobSeekerProfile.user',
            'jobSeekerProfile.user.accessibilityProfile',
            'vacancy',
        ])
        ->findOrFail($id);

        // Find previous and next IDs for navigation
        $allIds = Application::whereHas('vacancy', fn($q) => $q->where('company_profile_id', $company->id))
            ->orderBy('id')
            ->pluck('id')
            ->toArray();

        $currentIndex = array_search((int) $id, $allIds);
        $prevId = $currentIndex !== false && $currentIndex > 0 ? $allIds[$currentIndex - 1] : null;
        $nextId = $currentIndex !== false && $currentIndex < count($allIds) - 1 ? $allIds[$currentIndex + 1] : null;

        $user = $application->jobSeekerProfile?->user;
        $profile = $application->jobSeekerProfile;
        $acc = $user?->accessibilityProfile;

        // Real Avatar URL from backend
        $avatarUrl = null;
        if ($user?->avatar) {
            $avatarUrl = str_starts_with($user->avatar, 'http')
                ? $user->avatar
                : (str_starts_with($user->avatar, '/') ? $user->avatar : '/' . $user->avatar);
        }

        // Initials fallback
        $name = $user?->name ?? 'Kandidat';
        $words = explode(' ', trim($name));
        $initials = strtoupper(substr($words[0], 0, 1) . (isset($words[1]) ? substr($words[1], 0, 1) : ''));

        // Education Title
        $educationTitle = $profile?->education ?? 'Pendidikan belum diisi';
        if (!empty($profile?->educations) && is_array($profile->educations) && count($profile->educations) > 0) {
            $deg = $profile->educations[0]['degree'] ?? $profile->educations[0]['major'] ?? '';
            $inst = $profile->educations[0]['institution'] ?? $profile->educations[0]['school'] ?? '';
            $educationTitle = trim("{$deg} {$inst}") ?: $educationTitle;
        }

        // Real CV URL & filename
        $cvPath = $application->cv_path ?: ($profile?->cv_path ?? null);
        if ($cvPath && !\Illuminate\Support\Facades\Storage::disk('public')->exists($cvPath) && $profile?->cv_path && \Illuminate\Support\Facades\Storage::disk('public')->exists($profile->cv_path)) {
            $cvPath = $profile->cv_path;
        }
        $cvExt = $cvPath ? pathinfo($cvPath, PATHINFO_EXTENSION) : 'pdf';
        $cvFilename = $cvPath ? 'Curriculum_Vitae_' . \Illuminate\Support\Str::slug($name, '_') . '.' . ($cvExt ?: 'pdf') : 'Dokumen_CV.pdf';
        $cvUrl = $cvPath ? asset('storage/' . $cvPath) : null;

        // Parse Real Educations
        $realEducations = [];
        if (!empty($profile?->educations) && is_array($profile->educations) && count($profile->educations) > 0) {
            foreach ($profile->educations as $edu) {
                $realEducations[] = [
                    'degree' => $edu['degree'] ?? $edu['major'] ?? 'Pendidikan',
                    'institution' => $edu['institution'] ?? $edu['school'] ?? '-',
                    'period' => $edu['period'] ?? ($edu['year'] ?? '-'),
                    'status' => $edu['status'] ?? 'Lulus',
                    'gpa' => $edu['gpa'] ?? ($edu['ipk'] ?? null),
                ];
            }
        } elseif (!empty($profile?->education)) {
            // Split string if comma separated e.g. "S1 Teknik Informatika, Universitas Indonesia"
            $parts = explode(',', $profile->education);
            $realEducations[] = [
                'degree' => trim($parts[0]),
                'institution' => isset($parts[1]) ? trim($parts[1]) : '-',
                'period' => 'Terkini',
                'status' => 'Lulus',
                'gpa' => null,
            ];
        }

        // Parse Real Certifications
        $realCertifications = [];
        if (!empty($profile?->certifications) && is_array($profile->certifications)) {
            foreach ($profile->certifications as $cert) {
                $realCertifications[] = [
                    'title' => $cert['name'] ?? $cert['title'] ?? 'Sertifikasi',
                    'issuer' => $cert['issuer'] ?? '-',
                    'date' => isset($cert['year']) ? (string)$cert['year'] : ($cert['date'] ?? '-'),
                ];
            }
        }

        // Parse Real Work Experiences
        $realExperiences = [];
        if (!empty($profile?->work_experiences) && is_array($profile->work_experiences)) {
            foreach ($profile->work_experiences as $exp) {
                $points = [];
                if (isset($exp['description'])) {
                    $points = array_filter(explode("\n", (string) $exp['description']));
                } elseif (isset($exp['points']) && is_array($exp['points'])) {
                    $points = $exp['points'];
                }
                $realExperiences[] = [
                    'title' => $exp['title'] ?? $exp['position'] ?? 'Pengalaman Kerja',
                    'company' => $exp['company'] ?? '-',
                    'period' => $exp['period'] ?? ($exp['duration'] ?? '-'),
                    'points' => count($points) > 0 ? array_values($points) : ['Melaksanakan tugas pekerjaan sesuai SOP.'],
                ];
            }
        }

        // Parse Real Accessibility Accommodations map
        $accMap = [
            'screen_reader_software' => 'Dukungan software pembaca layar (NVDA / JAWS / VoiceOver)',
            'screen_reader' => 'Kompatibel dengan pembaca layar (Screen Reader)',
            'remote_option' => 'Opsi sistem kerja remote / bekerja dari rumah',
            'remote_work' => 'Kerja remote fleksibel',
            'flexible_hours' => 'Fleksibilitas jam kerja dan istirahat berkala',
            'written_communication' => 'Komunikasi tertulis diutamakan (chat / email)',
            'komunikasi_tertulis' => 'Komunikasi tertulis diutamakan',
            'sign_language_interpreter' => 'Penerjemah Bahasa Isyarat saat pertemuan penting',
            'quiet_space' => 'Lingkungan kerja tenang dan minim kebisingan',
            'ramp_access' => 'Akses ram / lift untuk kursi roda',
            'accessible_restroom' => 'Toilet khusus aksesibel',
            'ergonomic_workspace' => 'Meja kerja adjustable / ergonomis',
        ];

        $rawAccs = is_array($acc?->accommodations_needed) ? $acc->accommodations_needed : [];
        $humanAccommodations = [];
        foreach ($rawAccs as $rawItem) {
            $humanAccommodations[] = $accMap[$rawItem] ?? ucfirst(str_replace('_', ' ', $rawItem));
        }

        // Disability types labels
        $disabilityList = is_array($acc?->disability_types) ? $acc->disability_types : [];
        $disabilityLabels = array_map(function ($d) {
            return match (strtolower($d)) {
                'netra' => 'Tunanetra (Low Vision / Buta)',
                'rungu' => 'Tunarungu (Hearing Impairment)',
                'fisik' => 'Disabilitas Fisik (Pengguna Kursi Roda)',
                'intelektual' => 'Disabilitas Intelektual',
                'mental' => 'Neurodivergent (Autisme / ADHD)',
                default => ucfirst($d),
            };
        }, $disabilityList);

        $candidateData = [
            'id' => $application->id,
            'name' => $name,
            'avatar' => $avatarUrl,
            'initials' => $initials,
            'email' => $user?->email ?? '-',
            'phone' => $profile?->phone ?: '-',
            'birth_date' => $profile?->birth_date ? $profile->birth_date->format('d M Y') : 'Belum diisi',
            'age' => $profile?->birth_date ? $profile->birth_date->age : null,
            'gender' => $profile?->gender ?: 'Tidak disebutkan',
            'domicile' => $profile?->domicile ?: 'Belum diisi',
            'education_title' => $educationTitle,
            'bio' => $profile?->bio ?: 'Kandidat belum menambahkan deskripsi ringkasan profil.',
            'current_job_title' => $profile?->current_job_title ?: ($profile?->experience ?: 'Kandidat Talenta Inklusif'),
            'general_experience' => $profile?->experience ?: '',
            'linkedin_url' => $profile?->linkedin_url,
            'portfolio_url' => $profile?->portfolio_url,
            'profile_percentage' => $profile?->profile_completed_percentage ?? 100,
            'applied_position' => $application->vacancy?->title ?? 'Posisi Umum',
            'vacancy_id' => $application->vacancy_id,
            'applied_at' => $application->applied_at ? $application->applied_at->format('d M Y') : $application->created_at->format('d M Y'),
            'applied_time_ago' => $application->applied_at ? $application->applied_at->diffForHumans() : $application->created_at->diffForHumans(),
            'source' => 'Website Profabel',
            'status' => $application->status,
            'status_label' => match($application->status) {
                'submitted' => 'Seleksi Administrasi',
                'reviewed', 'interview' => 'Dalam Proses',
                'hired', 'accepted' => 'Lulus Seleksi',
                'rejected', 'withdrawn' => 'Ditolak',
                default => 'Dalam Proses',
            },
            'hr_notes' => $application->status_notes ?? '',

            // Real Educations
            'educations' => $realEducations,

            // Real Skills
            'skills' => is_array($profile?->skills) ? $profile->skills : [],

            // Real Certifications
            'certifications' => $realCertifications,

            // Real Work Experiences
            'work_experiences' => $realExperiences,

            // Real Accessibility Profile
            'accessibility' => [
                'disability_type' => count($disabilityLabels) > 0 ? implode(', ', $disabilityLabels) : 'Non-Disabilitas / Belum diatur',
                'accommodations' => count($humanAccommodations) > 0 ? $humanAccommodations : ['Tidak memerlukan akomodasi khusus'],
                'work_model_preference' => strtolower($application->vacancy?->work_model ?? 'wfo'),
                'notes' => $acc?->notes ?: 'Kandidat belum menambahkan catatan aksesibilitas khusus.',
            ],

            // Real CV
            'cv' => [
                'filename' => $cvFilename,
                'size' => $cvPath ? 'PDF' : '-',
                'url' => $cvUrl,
            ],
        ];

        return Inertia::render('company/candidates/show', [
            'candidate' => $candidateData,
            'navigation' => [
                'prev_id' => $prevId,
                'next_id' => $nextId,
            ],
        ]);
    }

    public function updateNotes(Request $request, $id): RedirectResponse
    {
        $company = $this->getCompanyProfile($request);
        $application = Application::whereHas('vacancy', function ($q) use ($company) {
            $q->where('company_profile_id', $company->id);
        })->findOrFail($id);

        $validated = $request->validate([
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $application->update([
            'status_notes' => $validated['notes'],
        ]);

        return back()->with('status', 'Catatan HR berhasil disimpan.');
    }

    public function updateStatus(Request $request, $id): RedirectResponse
    {
        $company = $this->getCompanyProfile($request);
        $application = Application::whereHas('vacancy', function ($q) use ($company) {
            $q->where('company_profile_id', $company->id);
        })->findOrFail($id);

        $validated = $request->validate([
            'status' => ['required', 'in:submitted,reviewed,interview,rejected,hired,withdrawn'],
        ]);

        $application->update([
            'status' => $validated['status'],
        ]);

        // Auto-close vacancy if hiring quota is now full
        $vacancyAutoClosed = false;
        if ($validated['status'] === 'hired' && $application->vacancy) {
            $vacancy = $application->vacancy;
            if ($vacancy->status === 'active' && $vacancy->isQuotaFull()) {
                $vacancy->update(['status' => 'closed']);
                $vacancyAutoClosed = true;
            }
        }

        // Notify job seeker
        $applicantUser = $application->jobSeekerProfile?->user;
        if ($applicantUser) {
            try {
                if ($validated['status'] === 'interview') {
                    $applicantUser->notify(
                        new \App\Notifications\InterviewInvitationNotification(
                            $application,
                            $application->status_notes
                        )
                    );
                } else {
                    $applicantUser->notify(
                        new \App\Notifications\ApplicationStatusChanged(
                            $application,
                            $validated['status'],
                            $application->status_notes
                        )
                    );
                }
            } catch (\Throwable $e) {
                // Continue if notification fails
            }
        }

        $msg = $validated['status'] === 'rejected'
            ? 'Kandidat telah ditolak.'
            : ($validated['status'] === 'hired'
                ? ($vacancyAutoClosed
                    ? 'Kandidat dinyatakan Lulus Seleksi. Kuota kebutuhan lowongan telah terpenuhi sehingga lowongan otomatis ditutup.'
                    : 'Kandidat dinyatakan Lulus Seleksi.')
                : 'Status kandidat berhasil diperbarui.');

        return back()->with('status', $msg);
    }
}
