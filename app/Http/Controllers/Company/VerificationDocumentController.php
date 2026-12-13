<?php

namespace App\Http\Controllers\Company;

use App\Http\Controllers\Controller;
use App\Services\PrivateDocuments;
use App\Models\CompanyVerification;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerificationDocumentController extends Controller
{
    private const ALLOWED_FIELDS = [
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

    public function viewDocument(Request $request, CompanyVerification $verification, string $field): Response
    {
        $user = $request->user();

        // Check permission: Must be Admin OR the company owner
        $isOwner = $user && $verification->companyProfile && $verification->companyProfile->user_id === $user->id;
        $isAdmin = $user && ($user->isAdmin() || $user->role === 'admin');

        if (!$isOwner && !$isAdmin) {
            abort(403, 'Anda tidak memiliki hak akses untuk melihat dokumen verifikasi ini.');
        }

        if (!in_array($field, self::ALLOWED_FIELDS, true)) {
            abort(404, 'Jenis dokumen tidak valid.');
        }

        $path = $verification->{$field};
        abort_unless($path, 404);

        return PrivateDocuments::response($path);
    }
}
