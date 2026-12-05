<?php

namespace App\Http\Requests\Settings;

use App\Concerns\PasswordValidationRules;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class ProfileDeleteRequest extends FormRequest
{
    use PasswordValidationRules;

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        if ($this->user()?->hasPassword() ?? true) {
            return [
                'password' => $this->currentPasswordRules(),
            ];
        }

        return [
            'confirmation' => ['required', 'string', 'in:HAPUS'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'confirmation.required' => 'Ketik HAPUS untuk mengonfirmasi penghapusan akun.',
            'confirmation.in' => 'Ketik HAPUS dengan huruf kapital untuk mengonfirmasi penghapusan akun.',
        ];
    }
}
