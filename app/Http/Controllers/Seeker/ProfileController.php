<?php

namespace App\Http\Controllers\Seeker;

use App\Http\Controllers\Controller;
use App\Services\PrivateDocuments;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function show(Request $request): Response
    {
        return $this->renderProfile($request, 'app/profile');
    }

    public function edit(Request $request): Response
    {
        return $this->renderProfile($request, 'app/profile-edit');
    }

    private function renderProfile(Request $request, string $page): Response
    {
        $user = $request->user();
        $profile = $user->jobSeekerProfile()->firstOrNew(['user_id' => $user->id]);
        $accessibility = $user->accessibilityProfile()->firstOrNew(['user_id' => $user->id]);
        $completeness = $profile->calculateCompleteness();

        return Inertia::render($page, [
            'user' => [
                'name' => $user->name,
                'email' => $user->email,
                'avatar' => $this->avatarUrl($user->avatar),
            ],
            'profile' => [
                'phone' => $profile->phone ?? '',
                'birth_date' => $profile->birth_date?->format('Y-m-d') ?? '',
                'domicile' => $profile->domicile ?? '',
                'gender' => $profile->gender ?? '',
                'bio' => $profile->bio ?? '',
                'education' => $profile->education ?? '',
                'experience' => $profile->experience ?? '',
                'current_job_title' => $profile->current_job_title ?? '',
                'linkedin_url' => $profile->linkedin_url ?? '',
                'portfolio_url' => $profile->portfolio_url ?? '',
                'cv_path' => $profile->cv_path,
                'cv_url' => PrivateDocuments::url($profile->cv_path),
                'cv_name' => $profile->cv_path ? 'Curriculum Vitae (CV) - ' . ($user->name ?: 'Pelamar') . '.' . (pathinfo($profile->cv_path, PATHINFO_EXTENSION) ?: 'pdf') : null,
                'cv_updated_at' => $profile->updated_at?->toIso8601String(),
                'profile_completed_percentage' => $completeness['percentage'],
                'profile_completeness' => $completeness,
                'skills' => $profile->skills ?? [],
                'work_experiences' => $profile->work_experiences ?? [],
                'educations' => $profile->educations ?? [],
                'projects' => $profile->projects ?? [],
                'certifications' => array_map(function (array $certification) use ($user): array {
                    if (isset($certification['file_path'])) {
                        $path = $certification['file_path'];
                        $certification['file_url'] = $this->canUseCertificate($path, $user->id, [$path])
                            ? PrivateDocuments::url($path)
                            : null;
                    }

                    return $certification;
                }, $profile->certifications ?? []),
            ],
            'accessibility' => [
                'disability_types' => $accessibility->disability_types ?? [],
                'accommodations_needed' => $accessibility->accommodations_needed ?? [],
                'notes' => $accessibility->notes ?? '',
            ],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'phone' => ['nullable', 'string', 'max:20'],
            'birth_date' => ['nullable', 'date'],
            'domicile' => ['nullable', 'string', 'max:255'],
            'gender' => ['nullable', 'string', 'max:50'],
            'bio' => ['nullable', 'string'],
            'education' => ['nullable', 'string', 'max:255'],
            'experience' => ['nullable', 'string'],
            'current_job_title' => ['nullable', 'string', 'max:255'],
            'linkedin_url' => ['nullable', 'url', 'max:255'],
            'portfolio_url' => ['nullable', 'url', 'max:255'],
            'skills' => ['nullable', 'array'],
            'skills.*' => ['string', 'max:100'],
            'work_experiences' => ['nullable', 'array'],
            'work_experiences.*.company' => ['required', 'string', 'max:255'],
            'work_experiences.*.position' => ['required', 'string', 'max:255'],
            'work_experiences.*.start_date' => ['nullable', 'string', 'max:50'],
            'work_experiences.*.end_date' => ['nullable', 'string', 'max:50'],
            'work_experiences.*.location' => ['nullable', 'string', 'max:255'],
            'work_experiences.*.description' => ['nullable', 'string'],
            'educations' => ['nullable', 'array'],
            'educations.*.institution' => ['required', 'string', 'max:255'],
            'educations.*.degree' => ['required', 'string', 'max:255'],
            'educations.*.start_year' => ['nullable'],
            'educations.*.end_year' => ['nullable'],
            'educations.*.location' => ['nullable', 'string', 'max:255'],
            'projects' => ['nullable', 'array'],
            'projects.*.name' => ['required', 'string', 'max:255'],
            'projects.*.description' => ['nullable', 'string'],
            'projects.*.url' => ['nullable', 'url', 'max:255'],
            'projects.*.skills' => ['nullable', 'array'],
            'projects.*.skills.*' => ['string', 'max:100'],
            'certifications' => ['nullable', 'array'],
            'certifications.*.name' => ['required', 'string', 'max:255'],
            'certifications.*.issuer' => ['nullable', 'string', 'max:255'],
            'certifications.*.year' => ['nullable'],
            'certifications.*.credential_url' => ['nullable', 'url', 'max:255'],
            'certifications.*.file_path' => ['nullable', 'string', 'max:255'],
            'certifications.*.file_url' => ['nullable', 'string', 'max:500'],
            'certifications.*.file_name' => ['nullable', 'string', 'max:255'],
            'certifications.*.file_type' => ['nullable', 'string', 'max:50'],
        ]);

        if (isset($validated['certifications'])) {
            $user = $request->user();
            $legacyPaths = collect($user->jobSeekerProfile?->certifications ?? [])->pluck('file_path')->all();
            foreach ($validated['certifications'] as $index => $certification) {
                $path = $certification['file_path'] ?? null;

                if ($path && ! $this->canUseCertificate($path, $user->id, $legacyPaths)) {
                    throw ValidationException::withMessages(["certifications.$index.file_path" => 'Berkas sertifikasi ini tidak valid.']);
                }

                unset($validated['certifications'][$index]['file_url']);
            }
        }

        if ($request->has('name') && $request->filled('name')) {
            $request->user()->update(['name' => $request->input('name')]);
        }

        $profile = $request->user()->jobSeekerProfile()->updateOrCreate(
            ['user_id' => $request->user()->id],
            $validated
        );

        $profile->calculateCompleteness();

        return redirect('/app/profile')->with('status', 'Profil berhasil disimpan.');
    }

    public function uploadCertificateFile(Request $request): \Illuminate\Http\JsonResponse
    {
        $request->validate([
            'certificate' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
        ]);

        $file = $request->file('certificate');
        $originalName = $file->getClientOriginalName();
        $mime = $file->getMimeType();
        $extension = strtolower($file->getClientOriginalExtension());
        $isPdf = str_contains((string) $mime, 'pdf') || $extension === 'pdf';

        $path = PrivateDocuments::store($file, 'certifications/'.$request->user()->id);

        return response()->json([
            'file_path' => $path,
            'file_url' => PrivateDocuments::url($path),
            'file_name' => $originalName,
            'file_type' => $isPdf ? 'pdf' : 'image',
        ]);
    }

    private function canUseCertificate(string $path, int $userId, array $legacyPaths): bool
    {
        $filename = '[a-zA-Z0-9]{40}\.(pdf|jpg|jpeg|png|webp)';

        return (bool) preg_match("#^certifications/$userId/$filename$#D", $path)
            || (in_array($path, $legacyPaths, true) && preg_match("#^certifications/$filename$#D", $path));
    }

    private function avatarUrl(?string $avatar): ?string
    {
        if (! $avatar) {
            return null;
        }

        return str_starts_with($avatar, 'http') || str_starts_with($avatar, '/storage/')
            ? $avatar
            : asset('storage/' . $avatar);
    }
}
