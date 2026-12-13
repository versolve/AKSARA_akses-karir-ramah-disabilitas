<?php

namespace App\Http\Controllers\Company;

use App\Http\Controllers\Controller;
use App\Services\PrivateDocuments;
use App\Models\CompanyFacilityProof;
use App\Models\CompanyProfile;
use App\Models\CompanyVerification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class VerificationController extends Controller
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

    private function isPublicEmailDomain(string $email): bool
    {
        $domain = strtolower(substr(strrchr($email, "@"), 1));
        $publicDomains = [
            'gmail.com', 'googlemail.com',
            'yahoo.com', 'ymail.com', 'yahoo.co.id',
            'hotmail.com', 'outlook.com', 'live.com',
            'icloud.com', 'mail.com', 'protonmail.com', 'zoho.com'
        ];
        return in_array($domain, $publicDomains, true);
    }

    public function show(Request $request): Response
    {
        $company = $this->getCompanyProfile($request);
        $verification = $company->latestVerification()->with('facilityProofs')->first();

        // Document URLs for authorized previewing
        $documentUrls = [];
        if ($verification) {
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
                if ($verification->{$field}) {
                    $documentUrls[$field] = route('verification.document.view', [
                        'verification' => $verification->id,
                        'field' => $field,
                    ]);
                }
            }
        }

        return Inertia::render('company/verification/index', [
            'company' => [
                'id' => $company->id,
                'company_name' => $company->company_name,
                'industry' => $company->industry ?? '',
                'description' => $company->description ?? '',
                'location' => $company->location ?? '',
                'address' => $company->address ?? '',
                'website' => $company->website ?? '',
                'company_size' => $company->company_size ?? '',
                'founded_year' => $company->founded_year ?? '',
                'company_type' => $company->company_type ?? '',
                'logo_url' => $company->logo_url,
                'is_approved' => (bool) $company->is_approved,
                'verification_status' => $company->verification_status ?? ($company->is_approved ? 'verified' : 'unsubmitted'),
                'badge_legal_verified' => (bool) $company->badge_legal_verified,
                'badge_accessible_workplace' => (bool) $company->badge_accessible_workplace,
                'badge_inclusive_remote' => (bool) $company->badge_inclusive_remote,
            ],
            'industryOptions' => [
                'Teknologi Informasi',
                'Keuangan & Perbankan',
                'Kesehatan & Farmasi',
                'Pendidikan',
                'Manufaktur',
                'Retail & E-commerce',
                'Logistik & Transportasi',
                'Kreatif & Media',
                'Lainnya',
            ],
            'companySizeOptions' => [
                '< 50 karyawan',
                '51 – 200 karyawan',
                '201 – 500 karyawan',
                '501 – 1000 karyawan',
                '> 1000 karyawan',
            ],
            'companyTypeOptions' => [
                'Perseroan Terbatas (PT)',
                'Commanditaire Vennootschap (CV)',
                'Badan Usaha Milik Negara (BUMN)',
                'Badan Usaha Milik Daerah (BUMD)',
                'Startup',
                'Yayasan / Lembaga Swadaya Masyarakat (NGO)',
                'Pemerintah / Institusi Publik',
                'UMKM / Usaha Perorangan',
                'Lainnya',
            ],
            'verification' => $verification,
            'documentUrls' => $documentUrls,
        ]);
    }

    public function submit(Request $request): RedirectResponse
    {
        $company = $this->getCompanyProfile($request);
        $existingVerification = $company->latestVerification;

        $saveMode = $request->input('save_mode', 'submit');
        $isDraft = ($saveMode === 'draft');

        $businessType = $request->input('business_type', 'badan_usaha');
        $companyType = $request->input('company_type', $company->company_type);

        // Corporate legality enforcement: PT, CV, BUMN, Yayasan MUST use 'badan_usaha'
        $corporateTypes = [
            'Perseroan Terbatas (PT)',
            'Commanditaire Vennootschap (CV)',
            'Badan Usaha Milik Negara (BUMN)',
            'Yayasan / Lembaga Swadaya Masyarakat (NGO)',
        ];
        if (in_array($companyType, $corporateTypes, true) && $businessType === 'umkm') {
            if (! $isDraft) {
                return back()->withErrors([
                    'business_type' => "Bentuk usaha Anda di Profil adalah '{$companyType}'. Badan hukum resmi wajib diverifikasi melalui jalur Badan Usaha Resmi (NIB OSS & NPWP Badan), tidak dapat menggunakan jalur perorangan UMKM."
                ])->withInput();
            }
            $businessType = 'badan_usaha';
        }

        $picEmail = $request->input('pic_email', '');
        $isPublicEmail = $picEmail ? $this->isPublicEmailDomain($picEmail) : false;

        // Base rules
        if ($isDraft) {
            $rules = [
                'company_name' => ['nullable', 'string', 'max:255'],
                'industry' => ['nullable', 'string', 'max:255'],
                'address' => ['nullable', 'string', 'max:500'],
                'website' => ['nullable', 'string', 'max:255'],
                'description' => ['nullable', 'string', 'max:2000'],
                'company_size' => ['nullable', 'string', 'max:100'],
                'company_type' => ['nullable', 'string', 'max:100'],
                'logo' => ['nullable', 'image', 'max:2048'],
                'business_type' => ['nullable', 'in:badan_usaha,umkm'],
                'pic_name' => ['nullable', 'string', 'max:255'],
                'pic_position' => ['nullable', 'string', 'max:255'],
                'pic_email' => ['nullable', 'email', 'max:255'],
                'pic_phone' => ['nullable', 'string', 'max:30'],
                'facilities_data' => ['nullable', 'array'],
                'nib_number' => ['nullable', 'string', 'max:50'],
                'npwp_number' => ['nullable', 'string', 'max:50'],
                'business_location_url' => ['nullable', 'string', 'max:500'],
                'nib_file' => ['nullable', 'file', 'mimes:pdf', 'max:5120'],
                'npwp_file' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
                'akta_file' => ['nullable', 'file', 'mimes:pdf', 'max:10240'],
                'operational_license_file' => ['nullable', 'file', 'mimes:pdf', 'max:5120'],
                'owner_ktp_file' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
                'owner_npwp_file' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
                'business_photo_1' => ['nullable', 'file', 'mimes:jpg,jpeg,png', 'max:5120'],
                'business_photo_2' => ['nullable', 'file', 'mimes:jpg,jpeg,png', 'max:5120'],
                'pic_id_card_file' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
                'pic_auth_letter_file' => ['nullable', 'file', 'mimes:pdf', 'max:5120'],
            ];
        } else {
            // Strict submission rules
            $rules = [
                'company_name' => ['required', 'string', 'max:255'],
                'industry' => ['required', 'string', 'max:255'],
                'address' => ['required', 'string', 'max:500'],
                'website' => ['nullable', 'string', 'max:255'],
                'description' => ['nullable', 'string', 'max:2000'],
                'company_size' => ['nullable', 'string', 'max:100'],
                'company_type' => ['nullable', 'string', 'max:100'],
                'logo' => ['nullable', 'image', 'max:2048'],
                'business_type' => ['required', 'in:badan_usaha,umkm'],
                'pic_name' => ['required', 'string', 'max:255'],
                'pic_position' => ['required', 'string', 'max:255'],
                'pic_email' => ['required', 'email', 'max:255'],
                'pic_phone' => ['required', 'string', 'max:30'],
                'facilities_data' => ['nullable', 'array'],
            ];

            if ($businessType === 'badan_usaha') {
                $rules['nib_number'] = ['required', 'string', 'max:50'];
                $rules['npwp_number'] = ['required', 'string', 'max:50'];

                $rules['nib_file'] = ($existingVerification && $existingVerification->nib_file_path)
                    ? ['nullable', 'file', 'mimes:pdf', 'max:5120']
                    : ['required', 'file', 'mimes:pdf', 'max:5120'];

                $rules['npwp_file'] = ($existingVerification && $existingVerification->npwp_file_path)
                    ? ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120']
                    : ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'];

                $rules['akta_file'] = ['nullable', 'file', 'mimes:pdf', 'max:10240'];
                $rules['operational_license_file'] = ['nullable', 'file', 'mimes:pdf', 'max:5120'];
            } else {
                // UMKM
                $rules['owner_ktp_file'] = ($existingVerification && $existingVerification->owner_ktp_file_path)
                    ? ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120']
                    : ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'];

                $rules['owner_npwp_file'] = ($existingVerification && $existingVerification->owner_npwp_file_path)
                    ? ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120']
                    : ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'];

                $rules['business_photo_1'] = ($existingVerification && $existingVerification->business_photo_1_path)
                    ? ['nullable', 'file', 'mimes:jpg,jpeg,png', 'max:5120']
                    : ['required', 'file', 'mimes:jpg,jpeg,png', 'max:5120'];

                $rules['business_photo_2'] = ($existingVerification && $existingVerification->business_photo_2_path)
                    ? ['nullable', 'file', 'mimes:jpg,jpeg,png', 'max:5120']
                    : ['required', 'file', 'mimes:jpg,jpeg,png', 'max:5120'];

                $rules['business_location_url'] = ['required', 'string', 'max:500'];
                $rules['nib_file'] = ['nullable', 'file', 'mimes:pdf', 'max:5120'];
            }

            // PIC Documents
            $rules['pic_id_card_file'] = ($existingVerification && $existingVerification->pic_id_card_path)
                ? ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120']
                : ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'];

            if ($isPublicEmail) {
                $rules['pic_auth_letter_file'] = ($existingVerification && $existingVerification->pic_auth_letter_path)
                    ? ['nullable', 'file', 'mimes:pdf', 'max:5120']
                    : ['required', 'file', 'mimes:pdf', 'max:5120'];
            } else {
                $rules['pic_auth_letter_file'] = ['nullable', 'file', 'mimes:pdf', 'max:5120'];
            }
        }

        $validated = $request->validate($rules);

        // Upload directory on private disk
        $storageDir = "company_verifications/{$company->id}";

        $verificationData = [
            'company_profile_id' => $company->id,
            'business_type' => $validated['business_type'] ?? $businessType,
            'status' => $isDraft ? ($existingVerification->status ?? 'unsubmitted') : 'pending',
            'pic_name' => $validated['pic_name'] ?? $existingVerification?->pic_name,
            'pic_position' => $validated['pic_position'] ?? $existingVerification?->pic_position,
            'pic_email' => $validated['pic_email'] ?? $existingVerification?->pic_email,
            'pic_phone' => $validated['pic_phone'] ?? $existingVerification?->pic_phone,
            'is_public_email' => $isPublicEmail,
            'facilities_data' => $request->input('facilities_data', $existingVerification?->facilities_data ?? []),
        ];

        if (! $isDraft) {
            $verificationData['admin_notes'] = null;
            $verificationData['submitted_at'] = now();
        }

        // File uploads (Private storage)
        if (($validated['business_type'] ?? $businessType) === 'badan_usaha') {
            if (isset($validated['nib_number'])) $verificationData['nib_number'] = $validated['nib_number'];
            if (isset($validated['npwp_number'])) $verificationData['npwp_number'] = $validated['npwp_number'];

            if ($request->hasFile('nib_file')) {
                $verificationData['nib_file_path'] = PrivateDocuments::store($request->file('nib_file'), $storageDir);
            }
            if ($request->hasFile('npwp_file')) {
                $verificationData['npwp_file_path'] = PrivateDocuments::store($request->file('npwp_file'), $storageDir);
            }
            if ($request->hasFile('akta_file')) {
                $verificationData['akta_file_path'] = PrivateDocuments::store($request->file('akta_file'), $storageDir);
            }
            if ($request->hasFile('operational_license_file')) {
                $verificationData['operational_license_file_path'] = PrivateDocuments::store($request->file('operational_license_file'), $storageDir);
            }
        } else {
            if (isset($validated['business_location_url'])) $verificationData['business_location_url'] = $validated['business_location_url'];
            if ($request->hasFile('owner_ktp_file')) {
                $verificationData['owner_ktp_file_path'] = PrivateDocuments::store($request->file('owner_ktp_file'), $storageDir);
            }
            if ($request->hasFile('owner_npwp_file')) {
                $verificationData['owner_npwp_file_path'] = PrivateDocuments::store($request->file('owner_npwp_file'), $storageDir);
            }
            if ($request->hasFile('business_photo_1')) {
                $verificationData['business_photo_1_path'] = PrivateDocuments::store($request->file('business_photo_1'), $storageDir);
            }
            if ($request->hasFile('business_photo_2')) {
                $verificationData['business_photo_2_path'] = PrivateDocuments::store($request->file('business_photo_2'), $storageDir);
            }
            if ($request->hasFile('nib_file')) {
                $verificationData['nib_file_path'] = PrivateDocuments::store($request->file('nib_file'), $storageDir);
            }
        }

        // PIC files
        if ($request->hasFile('pic_id_card_file')) {
            $verificationData['pic_id_card_path'] = PrivateDocuments::store($request->file('pic_id_card_file'), $storageDir);
        }
        if ($request->hasFile('pic_auth_letter_file')) {
            $verificationData['pic_auth_letter_path'] = PrivateDocuments::store($request->file('pic_auth_letter_file'), $storageDir);
        }

        DB::transaction(function () use ($company, $verificationData, $request, $isDraft, $validated) {
            // Update profile data if provided
            $profileUpdate = [];
            if (!empty($validated['company_name'])) $profileUpdate['company_name'] = $validated['company_name'];
            if (!empty($validated['industry'])) $profileUpdate['industry'] = $validated['industry'];
            if (!empty($validated['address'])) $profileUpdate['address'] = $validated['address'];
            if (isset($validated['website'])) $profileUpdate['website'] = $validated['website'];
            if (isset($validated['description'])) $profileUpdate['description'] = $validated['description'];
            if (!empty($validated['company_size'])) $profileUpdate['company_size'] = $validated['company_size'];
            if (!empty($validated['company_type'])) $profileUpdate['company_type'] = $validated['company_type'];

            if ($request->hasFile('logo')) {
                $profileUpdate['logo_path'] = $request->file('logo')->store("company_logos/{$company->id}", 'public');
            }

            if (! $isDraft) {
                $profileUpdate['verification_status'] = 'pending';
            }

            if (!empty($profileUpdate)) {
                $company->update($profileUpdate);
            }

            $verification = CompanyVerification::updateOrCreate(
                ['company_profile_id' => $company->id],
                $verificationData
            );

            // Handle Facility Proof Photos (Preserve on Draft, Update Caption, Replace on New File)
            $facilityPhotos = $request->input('facility_items', []);
            $activeFacilities = $request->input('facilities_data', []);
            $activeKeys = [];

            if (is_array($facilityPhotos)) {
                foreach ($facilityPhotos as $index => $item) {
                    $key = $item['facility_key'] ?? null;
                    if (! $key) continue;

                    // Only process if the facility checkbox is active
                    if (empty($activeFacilities[$key]) || $activeFacilities[$key] === '0' || $activeFacilities[$key] === false) {
                        continue;
                    }

                    $activeKeys[] = $key;

                    // Check for file in both key formats: by key or by index
                    $fileKeyNamed = "facility_photo_{$key}";
                    $fileKeyIndexed = "facility_photo_{$index}";

                    $existingProof = CompanyFacilityProof::where('company_verification_id', $verification->id)
                        ->where('facility_key', $key)
                        ->first();

                    $photoPath = $existingProof ? $existingProof->photo_path : null;

                    if ($request->hasFile($fileKeyNamed)) {
                        $photoPath = $request->file($fileKeyNamed)->store("company_facilities/{$company->id}", 'public');
                    } elseif ($request->hasFile($fileKeyIndexed)) {
                        $photoPath = $request->file($fileKeyIndexed)->store("company_facilities/{$company->id}", 'public');
                    }

                    // Save or update proof with caption and photo
                    CompanyFacilityProof::updateOrCreate(
                        [
                            'company_verification_id' => $verification->id,
                            'facility_key' => $key,
                        ],
                        [
                            'category' => $item['category'] ?? 'mobility',
                            'facility_name' => $item['facility_name'] ?? 'Fasilitas Aksesibilitas',
                            'photo_path' => $photoPath ?? ($existingProof ? $existingProof->photo_path : ''),
                            'caption' => $item['caption'] ?? ($existingProof ? $existingProof->caption : null),
                            'is_approved' => true,
                        ]
                    );
                }
            }

            // Remove proofs for unchecked facilities
            if (!empty($activeKeys)) {
                CompanyFacilityProof::where('company_verification_id', $verification->id)
                    ->whereNotIn('facility_key', $activeKeys)
                    ->delete();
            }
        });

        if ($isDraft) {
            return redirect()->route('company.verification.show')->with('status', 'Draft profil dan berkas verifikasi berhasil disimpan! Anda dapat melengkapinya kapan saja.');
        }

        return redirect()->route('company.verification.show')->with('status', 'Berkas pendaftaran verifikasi berhasil dikirim. Tim Prosera akan meninjau dokumen Anda.');
    }
}
