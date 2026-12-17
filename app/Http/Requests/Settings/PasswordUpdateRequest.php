<?php

namespace App\Http\Requests\Settings;

use App\Concerns\PasswordValidationRules;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class PasswordUpdateRequest extends FormRequest
{
    use PasswordValidationRules;

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $rules = [
            'password' => $this->passwordRules(),
            'password_confirmation' => $this->passwordConfirmationRules(),
        ];

        if ($this->user()?->hasPassword() ?? true) {
            $rules['current_password'] = $this->currentPasswordRules();
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'password.password.uncompromised' => 'Kata sandi ini pernah muncul dalam kebocoran data. Coba gunakan gabungan kata lain yang mudah Anda ingat.',
        ];
    }
}
