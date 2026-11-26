<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CompanyProfile;
use App\Models\CompanyVerification;
use App\Notifications\CompanyVerificationStatusChanged;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class CompanyVerificationReviewController extends Controller
{
    public function review(Request $request, CompanyVerification $verification): RedirectResponse
    {
        $validated = $request->validate([
            'action' => ['required', 'in:approve,needs_revision,reject'],
            'admin_notes' => ['nullable', 'string', 'max:2000'],
            'badge_legal_verified' => ['nullable', 'boolean'],
            'badge_accessible_workplace' => ['nullable', 'boolean'],
            'badge_inclusive_remote' => ['nullable', 'boolean'],
        ]);

        $company = $verification->companyProfile;
        if (!$company) {
            return back()->withErrors(['error' => 'Profil perusahaan tidak ditemukan.']);
        }

        $admin = $request->user();
        $action = $validated['action'];
        $notes = $validated['admin_notes'] ?? null;

        DB::transaction(function () use ($verification, $company, $admin, $action, $notes, $validated) {
            if ($action === 'approve') {
                $badgeLegal = (bool) ($validated['badge_legal_verified'] ?? true);
                $badgeAccessible = (bool) ($validated['badge_accessible_workplace'] ?? false);
                $badgeRemote = (bool) ($validated['badge_inclusive_remote'] ?? false);

                $verification->update([
                    'status' => 'verified',
                    'admin_notes' => $notes,
                    'reviewed_by' => $admin->id,
                    'reviewed_at' => now(),
                    'badge_legal_verified' => $badgeLegal,
                    'badge_accessible_workplace' => $badgeAccessible,
                    'badge_inclusive_remote' => $badgeRemote,
                ]);

                $company->update([
                    'is_approved' => true,
                    'verification_status' => 'verified',
                    'badge_legal_verified' => $badgeLegal,
                    'badge_accessible_workplace' => $badgeAccessible,
                    'badge_inclusive_remote' => $badgeRemote,
                ]);

                if ($company->user) {
                    $company->user->update([
                        'is_verified' => true,
                    ]);
                }
            } elseif ($action === 'needs_revision') {
                $verification->update([
                    'status' => 'needs_revision',
                    'admin_notes' => $notes,
                    'reviewed_by' => $admin->id,
                    'reviewed_at' => now(),
                ]);

                $company->update([
                    'verification_status' => 'needs_revision',
                ]);
            } elseif ($action === 'reject') {
                $verification->update([
                    'status' => 'rejected',
                    'admin_notes' => $notes,
                    'reviewed_by' => $admin->id,
                    'reviewed_at' => now(),
                    'badge_legal_verified' => false,
                    'badge_accessible_workplace' => false,
                    'badge_inclusive_remote' => false,
                ]);

                $company->update([
                    'is_approved' => false,
                    'verification_status' => 'rejected',
                    'badge_legal_verified' => false,
                    'badge_accessible_workplace' => false,
                    'badge_inclusive_remote' => false,
                ]);

                if ($company->user) {
                    $company->user->update([
                        'is_verified' => false,
                    ]);
                }
            }
        });

        // Kirim notifikasi email & in-app
        try {
            $companyOwner = $company->user;
            if ($companyOwner) {
                $companyOwner->notify(new CompanyVerificationStatusChanged($company, $action === 'approve'));
            }
        } catch (\Throwable $e) {
            Log::error("Gagal mengirim notifikasi status verifikasi: " . $e->getMessage());
        }

        $msg = match ($action) {
            'approve' => "Perusahaan {$company->company_name} berhasil diverifikasi dan lencana diterbitkan.",
            'needs_revision' => "Permintaan revisi dokumen telah dikirim ke perusahaan {$company->company_name}.",
            'reject' => "Verifikasi perusahaan {$company->company_name} ditolak.",
        };

        return back()->with('status', $msg);
    }
}
