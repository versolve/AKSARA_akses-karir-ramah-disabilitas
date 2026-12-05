<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Vacancy;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class VacancyModerationController extends Controller
{
    public function index(Request $request): Response
    {
        Vacancy::syncPublicationStatuses();

        $query = Vacancy::with(['companyProfile.user', 'accessibilities'])
            ->withCount([
                'applications',
                'applications as hired_count' => fn ($aq) => $aq->whereIn('status', ['hired', 'accepted']),
            ]);

        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('location', 'like', "%{$search}%")
                  ->orWhereHas('companyProfile', fn ($cq) => $cq->where('company_name', 'like', "%{$search}%"));
            });
        }

        if ($workModel = $request->input('work_model')) {
            $query->where('work_model', $workModel);
        }

        $disability = $request->input('disability');
        if ($disability === 'inclusive') {
            $query->where('is_for_disability', true);
        } elseif ($disability === 'non_disability') {
            $query->where('is_for_disability', false);
        }

        $vacancies = $query->latest()->paginate(15)->withQueryString();
        $vacancies->getCollection()->transform(function (Vacancy $v) {
            $v->quota = $v->getQuotaLimit();
            $v->hired_count = (int) ($v->hired_count ?? 0);
            $v->is_expired = $v->isDeadlineExpired();
            $v->is_quota_full = $v->quota !== null && $v->hired_count >= $v->quota;
            return $v;
        });

        return Inertia::render('admin/vacancies/index', [
            'vacancies' => $vacancies,
            'filters' => $request->only(['status', 'search', 'work_model', 'disability']),
            'counts' => [
                'total' => Vacancy::count(),
                'active' => Vacancy::where('status', 'active')->count(),
                'closed' => Vacancy::where('status', 'closed')->count(),
                'draft' => Vacancy::where('status', 'draft')->count(),
            ],
        ]);
    }

    public function updateStatus(Request $request, Vacancy $vacancy): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:active,closed,draft'],
            'deadline_mode' => ['nullable', 'in:keep,limited,unlimited'],
            'deadline' => ['nullable', 'date', 'after_or_equal:today'],
            'quota' => ['nullable', 'integer', 'min:1'],
        ]);

        if ($validated['status'] === 'active') {
            $skills = (array) ($vacancy->skills_required ?? []);
            if (isset($validated['quota'])) {
                $skills['quota'] = (int) $validated['quota'];
            }

            $newDeadline = $vacancy->deadline;
            $deadlineMode = $validated['deadline_mode'] ?? 'keep';
            if ($deadlineMode === 'unlimited') {
                $newDeadline = null;
            } elseif ($deadlineMode === 'limited' && !empty($validated['deadline'])) {
                $newDeadline = \Carbon\Carbon::parse($validated['deadline'])->toDateString();
            }

            if ($newDeadline !== null && \Carbon\Carbon::parse($newDeadline)->startOfDay()->lt(now()->startOfDay())) {
                return back()->with('error', 'Batas akhir lamaran sudah terlewati. Perpanjang batas tanggal atau ubah menjadi Tak Terbatas sebelum mengaktifkan lowongan.');
            }

            $quotaLimit = (isset($skills['quota']) && is_numeric($skills['quota']) && (int) $skills['quota'] >= 1)
                ? (int) $skills['quota']
                : null;
            $hiredCount = $vacancy->getHiredCount();
            if ($quotaLimit !== null && $hiredCount >= $quotaLimit) {
                return back()->with('error', "Kuota kebutuhan ({$quotaLimit} orang) telah terpenuhi. Tambah kuota terlebih dahulu sebelum mengaktifkan lowongan.");
            }

            $vacancy->update([
                'skills_required' => $skills,
                'deadline' => $newDeadline,
                'status' => 'active',
            ]);
        } else {
            $vacancy->update(['status' => $validated['status']]);
        }

        return back()->with('status', 'Status lowongan berhasil diperbarui.');
    }

    public function destroy(Vacancy $vacancy): RedirectResponse
    {
        $vacancy->delete();

        return back()->with('status', 'Lowongan berhasil di-takedown dari platform.');
    }
}
