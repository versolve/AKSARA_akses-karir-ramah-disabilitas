<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered user.
     *
     * @param  array<string, string>  $input
     */
    public function create(array $input): User
    {
        Validator::make($input, [
            ...$this->profileRules(),
            'role' => ['required', 'string', 'in:pelamar,perusahaan'],
            'password' => $this->passwordRules(),
            'password_confirmation' => $this->passwordConfirmationRules(),
            'disability_types' => ['nullable', 'array'],
            'disability_types.*' => ['string'],
        ], [
            'email.email' => 'Format email belum valid.',
            'email.unique' => 'Email ini sudah digunakan. Silakan masuk atau gunakan email lain.',
            'password.min' => 'Password harus terdiri dari minimal :min karakter.',
            'password.password.uncompromised' => 'Password ini pernah muncul dalam kebocoran data. Gunakan password lain.',
            'password_confirmation.required' => 'Masukkan ulang password Anda.',
            'password_confirmation.same' => 'Konfirmasi password tidak cocok.',
        ])->validate();

        return DB::transaction(function () use ($input): User {
            $role = $input['role'];

            $user = User::create([
                'name' => $input['name'],
                'email' => $input['email'],
                'password' => $input['password'],
                'role' => $role,
                'is_verified' => false,
                'email_verified_at' => null,
            ]);

            if ($role === 'pelamar') {
                $user->jobSeekerProfile()->create([
                    'headline' => 'Pencari Kerja Inklusif',
                ]);

                if (! empty($input['disability_types'])) {
                    $user->accessibilityProfile()->create([
                        'disability_types' => array_values(array_filter($input['disability_types'], 'is_string')),
                    ]);
                    $user->jobSeekerProfile?->calculateCompleteness();
                }
            } elseif ($role === 'perusahaan') {
                $user->companyProfile()->create([
                    'company_name' => $input['name'],
                    'address' => '-',
                ]);
            }

            return $user;
        });
    }
}
