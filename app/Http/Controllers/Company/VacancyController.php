<?php

namespace App\Http\Controllers\Company;

use App\Http\Controllers\Controller;
use App\Models\CompanyProfile;
use App\Models\Vacancy;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class VacancyController extends Controller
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

    private function determineCategory(Vacancy $vacancy): array
    {
        // If explicitly stored in skills_required['category']
        $skillsData = (array) ($vacancy->skills_required ?? []);
        if (!empty($skillsData['category'])) {
            $catName = $skillsData['category'];
            $map = [
                'UI/UX & Desain' => ['color' => '#1769E0', 'bgColor' => '#EBF3FE', 'icon' => 'monitor'],
                'Teknologi Informasi' => ['color' => '#10B981', 'bgColor' => '#E8F8F0', 'icon' => 'code'],
                'Administrasi' => ['color' => '#8B5CF6', 'bgColor' => '#F3EFFE', 'icon' => 'user'],
                'Pemasaran' => ['color' => '#F59E0B', 'bgColor' => '#FEF7EC', 'icon' => 'megaphone'],
                'Lainnya' => ['color' => '#64748B', 'bgColor' => '#F1F5F9', 'icon' => 'more'],
            ];
            $style = $map[$catName] ?? $map['Lainnya'];
            return [
                'name' => $catName,
                'color' => $style['color'],
                'bgColor' => $style['bgColor'],
                'icon' => $style['icon'],
            ];
        }

        // Automatic keyword matching
        $text = strtolower($vacancy->title . ' ' . json_encode($skillsData));
        $categoriesMap = [
            'UI/UX & Desain' => [
                'color' => '#1769E0',
                'bgColor' => '#EBF3FE',
                'icon' => 'monitor',
                'keywords' => ['ui', 'ux', 'desain', 'design', 'designer', 'graphic', 'figma', 'visual', 'produk'],
            ],
            'Teknologi Informasi' => [
                'color' => '#10B981',
                'bgColor' => '#E8F8F0',
                'icon' => 'code',
                'keywords' => ['developer', 'software', 'frontend', 'backend', 'programmer', 'qa', 'tester', 'it', 'web', 'data', 'engineer', 'devops', 'full stack'],
            ],
            'Administrasi' => [
                'color' => '#8B5CF6',
                'bgColor' => '#F3EFFE',
                'icon' => 'user',
                'keywords' => ['admin', 'administrasi', 'data entry', 'finance', 'keuangan', 'berkas', 'arsip', 'customer service', 'support', 'live chat', 'receptionist', 'human resource', 'hr'],
            ],
            'Pemasaran' => [
                'color' => '#F59E0B',
                'bgColor' => '#FEF7EC',
                'icon' => 'megaphone',
                'keywords' => ['pemasaran', 'marketing', 'sales', 'social media', 'seo', 'konten', 'content', 'copywriter', 'brand'],
            ],
        ];

        foreach ($categoriesMap as $name => $conf) {
            foreach ($conf['keywords'] as $kw) {
                if (str_contains($text, $kw)) {
                    return [
                        'name' => $name,
                        'color' => $conf['color'],
                        'bgColor' => $conf['bgColor'],
                        'icon' => $conf['icon'],
                    ];
                }
            }
        }

        return [
            'name' => 'Lainnya',
            'color' => '#64748B',
            'bgColor' => '#F1F5F9',
            'icon' => 'more',
        ];
    }

    public function index(Request $request): Response
    {
        $company = $this->getCompanyProfile($request);

        // Synchronize scheduled publications and auto-close expired vacancies
        Vacancy::syncPublicationStatuses();

        // 1. Calculate KPI Metrics for this company
        $totalVacancies = $company->vacancies()->count();
        $activeVacancies = $company->vacancies()->where('status', 'active')->count();
        $closedVacancies = $company->vacancies()->where('status', 'closed')->count();
        $draftVacancies = $company->vacancies()->where('status', 'draft')->count();

        // Calculate growth compared to previous month
        $startThisMonth = now()->startOfMonth();
        $startLastMonth = now()->subMonth()->startOfMonth();
        $endLastMonth = now()->subMonth()->endOfMonth();

        $calcGrowth = function ($queryModel) use ($startThisMonth, $startLastMonth, $endLastMonth) {
            $cur = (clone $queryModel)->where('created_at', '>=', $startThisMonth)->count();
            $prev = (clone $queryModel)->whereBetween('created_at', [$startLastMonth, $endLastMonth])->count();
            $diff = $cur - $prev;
            $sign = $diff >= 0 ? '+' : '';
            return "{$sign}{$diff} dari bulan lalu";
        };

        $vacQuery = $company->vacancies();
        $stats = [
            'total_vacancies' => $totalVacancies,
            'total_growth' => $calcGrowth(clone $vacQuery),
            'active_vacancies' => $activeVacancies,
            'active_growth' => $calcGrowth((clone $vacQuery)->where('status', 'active')),
            'closed_vacancies' => $closedVacancies,
            'closed_growth' => $calcGrowth((clone $vacQuery)->where('status', 'closed')),
            'draft_vacancies' => $draftVacancies,
            'draft_growth' => $calcGrowth((clone $vacQuery)->where('status', 'draft')),
        ];

        // 2. Query Vacancies with Search and Filter
        $search = $request->query('search', '');
        $status = $request->query('status', 'all');
        $category = $request->query('category', 'all');
        $location = $request->query('location', 'all');
        $workModel = $request->query('work_model', 'all');
        $disability = $request->query('disability', 'all');

        $query = $company->vacancies()
            ->withCount([
                'applications',
                'applications as hired_count' => fn ($aq) => $aq->whereIn('status', ['hired', 'accepted']),
            ])
            ->with('accessibilities');

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }

        if ($location && $location !== 'all') {
            $query->where('location', $location);
        }

        if ($workModel && $workModel !== 'all') {
            $query->where('work_model', $workModel);
        }

        if ($disability === 'inclusive') {
            $query->where('is_for_disability', true);
        } elseif ($disability === 'non_disability') {
            $query->where('is_for_disability', false);
        }

        $vacanciesCollection = $query->latest()->get();

        // Filter by category if requested
        if ($category && $category !== 'all') {
            $vacanciesCollection = $vacanciesCollection->filter(function ($v) use ($category) {
                $cat = $this->determineCategory($v);
                return $cat['name'] === $category;
            });
        }

        // Annotate each vacancy with category information and formatted date
        $annotatedVacancies = $vacanciesCollection->map(function ($v) {
            $cat = $this->determineCategory($v);
            $v->category = $cat['name'];
            $v->category_color = $cat['color'];
            $v->category_bg = $cat['bgColor'];
            $v->category_icon = $cat['icon'];
            $v->formatted_created_at = Carbon::parse($v->created_at)->translatedFormat('d M Y');

            $skills = (array) ($v->skills_required ?? []);
            $v->is_featured = (bool) ($skills['is_featured'] ?? false);
            $v->show_accessibility = (bool) ($skills['show_accessibility'] ?? true);
            $v->publish_type = $skills['publish_type'] ?? 'immediate';
            $v->scheduled_at = $skills['scheduled_at'] ?? null;
            $v->quota = (isset($skills['quota']) && is_numeric($skills['quota']) && (int) $skills['quota'] >= 1)
                ? (int) $skills['quota']
                : null;
            $v->hired_count = (int) ($v->hired_count ?? 0);
            $v->is_expired = $v->isDeadlineExpired();
            $v->is_quota_full = $v->quota !== null && $v->hired_count >= $v->quota;
            $v->formatted_deadline = $v->deadline ? Carbon::parse($v->deadline)->translatedFormat('d M Y') : null;
            $v->is_scheduled = false;
            if ($v->status === 'draft' && ($skills['publish_type'] ?? '') === 'scheduled' && !empty($skills['scheduled_at'])) {
                try {
                    if (Carbon::parse($skills['scheduled_at'])->isFuture()) {
                        $v->is_scheduled = true;
                    }
                } catch (\Exception $e) {}
            }

            return $v;
        });

        // Manual pagination to preserve category-filtered collections
        $perPage = 10;
        $page = (int) $request->query('page', 1);
        $totalItems = $annotatedVacancies->count();
        $slicedItems = $annotatedVacancies->slice(($page - 1) * $perPage, $perPage)->values();

        $paginated = new \Illuminate\Pagination\LengthAwarePaginator(
            $slicedItems,
            $totalItems,
            $perPage,
            $page,
            ['path' => $request->url(), 'query' => $request->query()]
        );

        // Distinct locations for filter dropdown
        $availableLocations = $company->vacancies()
            ->whereNotNull('location')
            ->distinct()
            ->pluck('location')
            ->values();

        return Inertia::render('company/vacancies/index', [
            'vacancies' => $paginated,
            'stats' => $stats,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'category' => $category,
                'location' => $location,
                'work_model' => $workModel,
                'disability' => $disability,
            ],
            'locations' => $availableLocations,
        ]);
    }

    public function create(Request $request): Response
    {
        $company = $this->getCompanyProfile($request);

        return Inertia::render('company/vacancies/create', [
            'company' => array_merge($company->toArray(), [
                'is_verified' => $company->isVerified(),
                'verification_status' => $company->verification_status ?? ($company->is_approved ? 'verified' : 'unsubmitted'),
            ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $company = $this->getCompanyProfile($request);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'job_type' => ['required', 'in:full-time,part-time,contract,internship,freelance'],
            'work_model' => ['required', 'in:onsite,remote,hybrid'],
            'location' => ['required', 'string', 'max:255'],
            'experience_level' => ['required', 'in:junior,mid,senior,lead'],
            'salary_min' => ['nullable', 'numeric', 'min:0'],
            'salary_max' => ['nullable', 'numeric', 'min:0'],
            'is_salary_public' => ['nullable', 'boolean'],
            'quota' => ['nullable', 'numeric', 'min:1'],
            'deadline_mode' => ['nullable', 'in:limited,unlimited'],
            'deadline' => ['nullable', 'date'],
            'description' => ['required', 'string'],
            'responsibilities' => ['nullable', 'array'],
            'responsibilities.*' => ['nullable', 'string'],
            'requirements' => ['nullable', 'array'],
            'requirements.*' => ['nullable', 'string'],
            'accessibility_enabled' => ['nullable', 'boolean'],
            'accessibilities' => ['nullable', 'array'],
            'accessibilities.*.accommodation_type' => ['required', 'string'],
            'accessibilities.*.description' => ['nullable', 'string'],
            'custom_physical_access' => ['nullable', 'string', 'max:255'],
            'custom_comm_access' => ['nullable', 'string', 'max:255'],
            'custom_tech_access' => ['nullable', 'string', 'max:255'],
            'custom_interpreter_access' => ['nullable', 'string', 'max:255'],
            'accessibility_notes' => ['nullable', 'string', 'max:500'],
            'is_for_disability' => ['nullable', 'boolean'],
            'status' => ['required', 'in:draft,active,closed'],
            'publish_type' => ['nullable', 'string'],
            'scheduled_at' => ['nullable', 'string'],
            'show_accessibility' => ['nullable', 'boolean'],
            'is_featured' => ['nullable', 'boolean'],
        ]);

        // Clean arrays
        $cleanResponsibilities = array_values(array_filter((array) ($validated['responsibilities'] ?? []), fn ($r) => trim($r) !== ''));
        $cleanRequirements = array_values(array_filter((array) ($validated['requirements'] ?? []), fn ($r) => trim($r) !== ''));

        // Store metadata in skills_required JSON
        $skillsRequiredPayload = [
            'category' => $validated['category'] ?? 'Lainnya',
            'responsibilities' => $cleanResponsibilities,
            'quota' => $validated['quota'] ?? 1,
            'is_for_disability' => $request->boolean('is_for_disability', true),
            'accessibility_enabled' => $validated['accessibility_enabled'] ?? true,
            'accessibility_notes' => $validated['accessibility_notes'] ?? null,
            'custom_physical_access' => $validated['custom_physical_access'] ?? null,
            'custom_comm_access' => $validated['custom_comm_access'] ?? null,
            'custom_tech_access' => $validated['custom_tech_access'] ?? null,
            'custom_interpreter_access' => $validated['custom_interpreter_access'] ?? null,
            'show_accessibility' => $validated['show_accessibility'] ?? true,
            'is_featured' => $validated['is_featured'] ?? false,
            'publish_type' => $validated['publish_type'] ?? 'immediate',
            'scheduled_at' => $validated['scheduled_at'] ?? null,
        ];

        $effectiveDeadline = ($validated['deadline_mode'] ?? null) === 'unlimited'
            ? null
            : ($validated['deadline'] ?? null);

        if ($validated['status'] === 'active' && $effectiveDeadline !== null && Carbon::parse($effectiveDeadline)->startOfDay()->lt(now()->startOfDay())) {
            return back()->withErrors([
                'deadline' => 'Batas akhir lamaran tidak boleh di masa lalu saat mempublikasikan lowongan. Perpanjang tanggal atau pilih Tak Terbatas.',
            ])->withInput();
        }

        // Determine final initial status
        $finalStatus = $validated['status'];
        $wasUnverifiedPublishAttempt = false;

        if ($finalStatus === 'active' && ! $company->isVerified()) {
            $finalStatus = 'draft';
            $wasUnverifiedPublishAttempt = true;
        }

        if ($finalStatus === 'active' && ($validated['publish_type'] ?? '') === 'scheduled' && !empty($validated['scheduled_at'])) {
            try {
                $scheduledAt = Carbon::parse($validated['scheduled_at']);
                if ($scheduledAt->isFuture()) {
                    $finalStatus = 'draft';
                }
            } catch (\Exception $e) {
                $finalStatus = 'draft';
            }
        }

        DB::transaction(function () use ($company, $validated, $cleanRequirements, $skillsRequiredPayload, $finalStatus, $effectiveDeadline, $request) {
            $vacancy = $company->vacancies()->create([
                'title' => $validated['title'],
                'description' => $validated['description'],
                'job_type' => $validated['job_type'],
                'work_model' => $validated['work_model'],
                'location' => $validated['location'],
                'salary_min' => $validated['salary_min'] ?? null,
                'salary_max' => $validated['salary_max'] ?? null,
                'is_salary_public' => $validated['is_salary_public'] ?? true,
                'experience_level' => $validated['experience_level'],
                'requirements' => $cleanRequirements,
                'skills_required' => $skillsRequiredPayload,
                'is_for_disability' => $request->boolean('is_for_disability', true),
                'status' => $finalStatus,
                'deadline' => $effectiveDeadline,
            ]);

            if (!empty($validated['accessibilities'])) {
                foreach ($validated['accessibilities'] as $acc) {
                    $vacancy->accessibilities()->create([
                        'accommodation_type' => $acc['accommodation_type'],
                        'description' => $acc['description'] ?? null,
                    ]);
                }
            }
        });

        if ($wasUnverifiedPublishAttempt) {
            return redirect()->route('company.vacancies.index')->with('status', 'Lowongan berhasil disimpan sebagai draft. Publikasi ke publik memerlukan verifikasi akun perusahaan.');
        }

        if (($validated['publish_type'] ?? '') === 'scheduled' && $finalStatus === 'draft' && !empty($validated['scheduled_at'])) {
            $formattedDate = Carbon::parse($validated['scheduled_at'])->translatedFormat('d M Y, H:i');
            return redirect()->route('company.vacancies.index')->with('status', "Lowongan berhasil dijadwalkan untuk publikasi pada {$formattedDate}.");
        }

        $msg = $finalStatus === 'draft' ? 'Lowongan berhasil disimpan sebagai draft.' : 'Lowongan berhasil dipublikasikan.';
        return redirect()->route('company.vacancies.index')->with('status', $msg);
    }

    public function edit(Request $request, Vacancy $vacancy): Response
    {
        $company = $this->getCompanyProfile($request);
        abort_if($vacancy->company_profile_id !== $company->id, 403);

        return Inertia::render('company/vacancies/edit', [
            'vacancy' => $vacancy->load('accessibilities'),
            'company' => array_merge($company->toArray(), [
                'is_verified' => $company->isVerified(),
                'verification_status' => $company->verification_status ?? ($company->is_approved ? 'verified' : 'unsubmitted'),
            ]),
        ]);
    }

    public function update(Request $request, Vacancy $vacancy): RedirectResponse
    {
        $company = $this->getCompanyProfile($request);
        abort_if($vacancy->company_profile_id !== $company->id, 403);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'job_type' => ['required', 'in:full-time,part-time,contract,internship,freelance'],
            'work_model' => ['required', 'in:onsite,remote,hybrid'],
            'location' => ['required', 'string', 'max:255'],
            'experience_level' => ['required', 'in:junior,mid,senior,lead'],
            'salary_min' => ['nullable', 'numeric', 'min:0'],
            'salary_max' => ['nullable', 'numeric', 'min:0'],
            'is_salary_public' => ['nullable', 'boolean'],
            'quota' => ['nullable', 'numeric', 'min:1'],
            'deadline_mode' => ['nullable', 'in:limited,unlimited'],
            'deadline' => ['nullable', 'date'],
            'description' => ['required', 'string'],
            'responsibilities' => ['nullable', 'array'],
            'responsibilities.*' => ['nullable', 'string'],
            'requirements' => ['nullable', 'array'],
            'requirements.*' => ['nullable', 'string'],
            'accessibility_enabled' => ['nullable', 'boolean'],
            'accessibilities' => ['nullable', 'array'],
            'accessibilities.*.accommodation_type' => ['required', 'string'],
            'accessibilities.*.description' => ['nullable', 'string'],
            'custom_physical_access' => ['nullable', 'string', 'max:255'],
            'custom_comm_access' => ['nullable', 'string', 'max:255'],
            'custom_tech_access' => ['nullable', 'string', 'max:255'],
            'custom_interpreter_access' => ['nullable', 'string', 'max:255'],
            'accessibility_notes' => ['nullable', 'string', 'max:500'],
            'is_for_disability' => ['nullable', 'boolean'],
            'status' => ['required', 'in:draft,active,closed'],
            'publish_type' => ['nullable', 'string'],
            'scheduled_at' => ['nullable', 'string'],
            'show_accessibility' => ['nullable', 'boolean'],
            'is_featured' => ['nullable', 'boolean'],
        ]);

        $cleanResponsibilities = array_values(array_filter((array) ($validated['responsibilities'] ?? []), fn ($r) => trim($r) !== ''));
        $cleanRequirements = array_values(array_filter((array) ($validated['requirements'] ?? []), fn ($r) => trim($r) !== ''));

        $skillsRequiredPayload = [
            'category' => $validated['category'] ?? 'Lainnya',
            'responsibilities' => $cleanResponsibilities,
            'quota' => $validated['quota'] ?? 1,
            'is_for_disability' => $request->boolean('is_for_disability', true),
            'accessibility_enabled' => $validated['accessibility_enabled'] ?? true,
            'accessibility_notes' => $validated['accessibility_notes'] ?? null,
            'custom_physical_access' => $validated['custom_physical_access'] ?? null,
            'custom_comm_access' => $validated['custom_comm_access'] ?? null,
            'custom_tech_access' => $validated['custom_tech_access'] ?? null,
            'custom_interpreter_access' => $validated['custom_interpreter_access'] ?? null,
            'show_accessibility' => $validated['show_accessibility'] ?? true,
            'is_featured' => $validated['is_featured'] ?? false,
            'publish_type' => $validated['publish_type'] ?? 'immediate',
            'scheduled_at' => $validated['scheduled_at'] ?? null,
        ];

        // If deadline_mode is explicitly unlimited, clear deadline
        $effectiveDeadline = ($validated['deadline_mode'] ?? null) === 'unlimited'
            ? null
            : ($validated['deadline'] ?? null);

        if ($validated['status'] === 'active' && $effectiveDeadline !== null && Carbon::parse($effectiveDeadline)->startOfDay()->lt(now()->startOfDay())) {
            return back()->withErrors([
                'deadline' => 'Batas akhir lamaran tidak boleh di masa lalu saat mempublikasikan lowongan. Perpanjang tanggal atau pilih Tak Terbatas.',
            ])->withInput();
        }

        // Determine final updated status
        $finalStatus = $validated['status'];
        $wasUnverifiedPublishAttempt = false;

        if ($finalStatus === 'active' && ! $company->isVerified()) {
            $finalStatus = 'draft';
            $wasUnverifiedPublishAttempt = true;
        }

        if ($validated['status'] === 'active' && ($validated['publish_type'] ?? '') === 'scheduled' && !empty($validated['scheduled_at'])) {
            try {
                $scheduledAt = Carbon::parse($validated['scheduled_at']);
                if ($scheduledAt->isFuture()) {
                    $finalStatus = 'draft';
                }
            } catch (\Exception $e) {
                $finalStatus = 'draft';
            }
        }

        DB::transaction(function () use ($vacancy, $validated, $cleanRequirements, $skillsRequiredPayload, $finalStatus, $effectiveDeadline, $request) {
            $vacancy->update([
                'title' => $validated['title'],
                'description' => $validated['description'],
                'job_type' => $validated['job_type'],
                'work_model' => $validated['work_model'],
                'location' => $validated['location'],
                'salary_min' => $validated['salary_min'] ?? null,
                'salary_max' => $validated['salary_max'] ?? null,
                'is_salary_public' => $validated['is_salary_public'] ?? true,
                'experience_level' => $validated['experience_level'],
                'requirements' => $cleanRequirements,
                'skills_required' => $skillsRequiredPayload,
                'is_for_disability' => $request->boolean('is_for_disability', true),
                'status' => $finalStatus,
                'deadline' => $effectiveDeadline,
            ]);

            if (isset($validated['accessibilities'])) {
                $vacancy->accessibilities()->delete();
                foreach ($validated['accessibilities'] as $acc) {
                    $vacancy->accessibilities()->create([
                        'accommodation_type' => $acc['accommodation_type'],
                        'description' => $acc['description'] ?? null,
                    ]);
                }
            }
        });

        if ($wasUnverifiedPublishAttempt) {
            return redirect()->route('company.vacancies.index')->with('status', 'Perubahan disimpan sebagai draft. Publikasi lowongan ke status aktif membutuhkan verifikasi akun perusahaan.');
        }

        if (($validated['publish_type'] ?? '') === 'scheduled' && $finalStatus === 'draft' && !empty($validated['scheduled_at'])) {
            $formattedDate = Carbon::parse($validated['scheduled_at'])->translatedFormat('d M Y, H:i');
            return redirect()->route('company.vacancies.index')->with('status', "Perubahan disimpan dan lowongan dijadwalkan untuk publikasi pada {$formattedDate}.");
        }

        return redirect()->route('company.vacancies.index')->with('status', 'Lowongan berhasil diperbarui.');
    }

    public function updateStatus(Request $request, Vacancy $vacancy): RedirectResponse
    {
        $company = $this->getCompanyProfile($request);
        abort_if($vacancy->company_profile_id !== $company->id, 403);

        $validated = $request->validate([
            'status' => ['required', 'in:draft,active,closed'],
            'deadline_mode' => ['nullable', 'in:keep,limited,unlimited'],
            'deadline' => ['nullable', 'date', 'after_or_equal:today'],
            'quota' => ['nullable', 'integer', 'min:1'],
        ]);

        if ($validated['status'] === 'active' && ! $company->isVerified()) {
            return back()->with('error', 'Akun perusahaan Anda belum terverifikasi. Publikasi lowongan hanya dapat dilakukan setelah verifikasi disetujui.');
        }

        if ($validated['status'] === 'active') {
            $skills = (array) ($vacancy->skills_required ?? []);
            if (($skills['publish_type'] ?? '') === 'scheduled') {
                $skills['publish_type'] = 'immediate';
            }

            if (isset($validated['quota'])) {
                $skills['quota'] = (int) $validated['quota'];
            }

            $newDeadline = $vacancy->deadline;
            $deadlineMode = $validated['deadline_mode'] ?? 'keep';
            if ($deadlineMode === 'unlimited') {
                $newDeadline = null;
            } elseif ($deadlineMode === 'limited' && !empty($validated['deadline'])) {
                $newDeadline = Carbon::parse($validated['deadline'])->toDateString();
            }

            // Prevent silently re-closing by validating expired deadline
            if ($newDeadline !== null && Carbon::parse($newDeadline)->startOfDay()->lt(now()->startOfDay())) {
                return back()->with('error', 'Batas akhir lamaran sudah terlewati. Perpanjang tanggal batas lamaran atau ubah menjadi Tak Terbatas untuk mengaktifkan lowongan.');
            }

            // Prevent reactivating if hiring quota is still full
            $quotaLimit = (isset($skills['quota']) && is_numeric($skills['quota']) && (int) $skills['quota'] >= 1)
                ? (int) $skills['quota']
                : null;
            $hiredCount = $vacancy->getHiredCount();
            if ($quotaLimit !== null && $hiredCount >= $quotaLimit) {
                return back()->with('error', "Kuota kebutuhan ({$quotaLimit} orang) telah terpenuhi oleh {$hiredCount} kandidat yang diterima. Tambah jumlah kuota terlebih dahulu untuk membuka lowongan kembali.");
            }

            $vacancy->update([
                'skills_required' => $skills,
                'deadline' => $newDeadline,
                'status' => 'active',
            ]);
        } else {
            $vacancy->update(['status' => $validated['status']]);
        }

        return redirect()->route('company.vacancies.index')->with('status', "Status lowongan berhasil diubah menjadi {$validated['status']}.");
    }

    public function destroy(Request $request, Vacancy $vacancy): RedirectResponse
    {
        $company = $this->getCompanyProfile($request);
        abort_if($vacancy->company_profile_id !== $company->id, 403);

        $vacancy->delete();
        return redirect()->route('company.vacancies.index')->with('status', 'Lowongan berhasil dihapus.');
    }
}
