<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CompanyProfile;
use App\Models\JobSeekerProfile;
use App\Models\User;
use App\Services\PrivateDocuments;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $rawRole = $request->has('role') ? ($request->input('role') ?? 'all') : 'pelamar';
        $role = in_array($rawRole, ['pelamar', 'perusahaan', 'admin', 'all'], true) ? $rawRole : 'pelamar';
        $search = $request->input('search');
        $status = $request->input('status');
        $gender = $request->input('gender');
        $domicile = $request->input('domicile');
        $disability = $request->input('disability');

        $query = User::with(['companyProfile', 'jobSeekerProfile', 'accessibilityProfile']);

        if ($role && in_array($role, ['pelamar', 'perusahaan', 'admin'], true)) {
            $query->where('role', $role);
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhereHas('companyProfile', fn ($cq) => $cq->where('company_name', 'like', "%{$search}%")->orWhere('industry', 'like', "%{$search}%"))
                  ->orWhereHas('jobSeekerProfile', fn ($jq) => $jq->where('current_job_title', 'like', "%{$search}%")->orWhere('skills', 'like', "%{$search}%"));
            });
        }

        if ($status === 'active') {
            $query->where('is_disabled', false);
        } elseif ($status === 'disabled') {
            $query->where('is_disabled', true);
        }

        if ($gender) {
            $query->whereHas('jobSeekerProfile', fn ($q) => $q->where('gender', $gender));
        }

        if ($domicile) {
            $query->where(function ($q) use ($domicile) {
                $q->whereHas('jobSeekerProfile', fn ($jq) => $jq->where('domicile', 'like', "%{$domicile}%"))
                  ->orWhereHas('companyProfile', fn ($cq) => $cq->where('address', 'like', "%{$domicile}%"));
            });
        }

        if ($disability) {
            if ($disability === 'non_disability') {
                $query->whereDoesntHave('accessibilityProfile', function ($q) {
                    $q->whereNotNull('disability_types')
                        ->where('disability_types', '!=', '[]')
                        ->where('disability_types', '!=', '');
                });
            } else {
                $query->whereHas('accessibilityProfile', function ($q) use ($disability) {
                    $q->where('disability_types', 'like', "%{$disability}%");
                });
            }
        }

        $users = $query->latest()->paginate(10)->withQueryString()->through(function (User $user): User {
            $profile = $user->jobSeekerProfile;
            $profile?->setAttribute('cv_url', PrivateDocuments::url($profile->cv_path));

            return $user;
        });

        // Base query for current role counts
        $baseRoleQuery = User::query();
        if ($role && in_array($role, ['pelamar', 'perusahaan', 'admin'], true)) {
            $baseRoleQuery->where('role', $role);
        }

        $totalCount = (clone $baseRoleQuery)->count();
        $activeCount = (clone $baseRoleQuery)->where('is_disabled', false)->count();
        $disabledCount = (clone $baseRoleQuery)->where('is_disabled', true)->count();
        $newCount = (clone $baseRoleQuery)->where('created_at', '>=', now()->subDays(30))->count();

        $domiciles = JobSeekerProfile::whereNotNull('domicile')->where('domicile', '!=', '')->pluck('domicile')->unique()->values()->all();

        return Inertia::render('admin/users/index', [
            'users' => $users,
            'filters' => [
                'role' => $role,
                'search' => $search ?? '',
                'status' => $status ?? '',
                'gender' => $gender ?? '',
                'domicile' => $domicile ?? '',
                'disability' => $disability ?? '',
            ],
            'counts' => [
                'pelamar' => User::where('role', 'pelamar')->count(),
                'perusahaan' => User::where('role', 'perusahaan')->count(),
                'total' => $totalCount,
                'active' => $activeCount,
                'disabled' => $disabledCount,
                'new_30_days' => $newCount,
                'active_pct' => $totalCount > 0 ? round(($activeCount / $totalCount) * 100, 1) : 0,
                'disabled_pct' => $totalCount > 0 ? round(($disabledCount / $totalCount) * 100, 1) : 0,
            ],
            'availableDomiciles' => $domiciles,
        ]);
    }

    public function verificationIndex(Request $request): Response
    {
        $query = CompanyProfile::with(['user', 'latestVerification.facilityProofs'])->withCount('vacancies')->latest();

        if ($status = $request->input('status')) {
            if ($status === 'pending') {
                $query->where(function ($b) {
                    $b->where('verification_status', 'pending')
                      ->orWhere(fn ($sub) => $sub->where('is_approved', false)->whereNotIn('verification_status', ['verified', 'rejected', 'needs_revision']));
                });
            } elseif ($status === 'verified') {
                $query->where(function ($b) {
                    $b->where('verification_status', 'verified')->orWhere('is_approved', true);
                });
            } elseif ($status === 'needs_revision') {
                $query->where('verification_status', 'needs_revision');
            } elseif ($status === 'rejected') {
                $query->where('verification_status', 'rejected');
            }
        }

        if ($search = $request->input('search')) {
            $query->where(function ($builder) use ($search) {
                $builder->where('company_name', 'like', "%{$search}%")
                    ->orWhere('industry', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($userQuery) => $userQuery->where('email', 'like', "%{$search}%"));
            });
        }

        $companies = $query->paginate(15)->withQueryString();

        // Transform collection to append document view URLs for the admin
        $companies->through(function ($company) {
            $verif = $company->latestVerification;
            $docUrls = [];
            if ($verif) {
                $fields = [
                    'nib_file_path',
                    'npwp_file_path',
                    'akta_file_path',
                    'operational_license_file_path',
                    'owner_ktp_file_path',
                    'owner_npwp_file_path',
                    'business_photo_1_path',
                    'business_photo_2_path',
                    'pic_id_card_path',
                    'pic_auth_letter_path',
                ];
                foreach ($fields as $field) {
                    if ($verif->{$field}) {
                        $docUrls[$field] = route('verification.document.view', [
                            'verification' => $verif->id,
                            'field' => $field,
                        ]);
                    }
                }
            }
            $company->document_urls = $docUrls;
            return $company;
        });

        return Inertia::render('admin/companies/verification', [
            'companies' => $companies,
            'filters' => $request->only(['status', 'search']),
            'counts' => [
                'all' => CompanyProfile::count(),
                'pending' => CompanyProfile::where('verification_status', 'pending')->orWhere(fn ($q) => $q->where('is_approved', false)->whereNotIn('verification_status', ['verified', 'rejected', 'needs_revision']))->count(),
                'verified' => CompanyProfile::where('verification_status', 'verified')->orWhere('is_approved', true)->count(),
                'needs_revision' => CompanyProfile::where('verification_status', 'needs_revision')->count(),
                'rejected' => CompanyProfile::where('verification_status', 'rejected')->count(),
            ],
        ]);
    }

    public function deactivate(Request $request, User $user): RedirectResponse
    {
        $this->authorizeLifecycleAction($request, $user);
        $this->validateAdminPassword($request);

        $user->update([
            'is_disabled' => true,
            'disabled_at' => now(),
            'scheduled_deletion_at' => now()->addDays(30),
        ]);

        return back()->with('status', 'Akun pengguna dinonaktifkan selama 30 hari.');
    }

    public function activate(Request $request, User $user): RedirectResponse
    {
        $this->authorizeLifecycleAction($request, $user);
        $this->validateAdminPassword($request);

        $user->update([
            'is_disabled' => false,
            'disabled_at' => null,
            'scheduled_deletion_at' => null,
        ]);

        return back()->with('status', 'Akun pengguna diaktifkan kembali.');
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        $this->authorizeLifecycleAction($request, $user);
        $this->validateAdminPassword($request);

        DB::transaction(function () use ($user) {
            $user->delete();
        });

        return back()->with('status', 'Akun pengguna berhasil dihapus permanen dari database.');
    }

    private function validateAdminPassword(Request $request): void
    {
        $request->validate([
            'current_password' => ['required', 'current_password'],
        ]);
    }

    private function authorizeLifecycleAction(Request $request, User $user): void
    {
        if ($user->isAdmin() || $user->is($request->user())) {
            abort(403, 'Akun admin dan akun sendiri tidak dapat dikelola dari halaman ini.');
        }
    }

    public function toggleCompanyVerification(Request $request, CompanyProfile $company): RedirectResponse
    {
        $validated = $request->validate([
            'is_approved' => ['required', 'boolean'],
        ]);

        DB::transaction(function () use ($company, $validated) {
            $company->update([
                'is_approved' => $validated['is_approved'],
            ]);

            if ($company->user) {
                $company->user->update([
                    'is_verified' => $validated['is_approved'],
                ]);
            }
        });

        // Kirim notifikasi email dan in-app ke pemilik akun perusahaan
        try {
            $companyOwner = $company->relationLoaded('user') ? $company->user : $company->user()->first();
            if ($companyOwner) {
                $companyOwner->notify(new \App\Notifications\CompanyVerificationStatusChanged($company, (bool) $validated['is_approved']));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error("Gagal mengirim notifikasi status verifikasi perusahaan: " . $e->getMessage());
        }

        $statusMsg = $validated['is_approved'] ? 'Perusahaan berhasil diverifikasi.' : 'Status verifikasi perusahaan dicabut.';

        return back()->with('status', $statusMsg);
    }
}
