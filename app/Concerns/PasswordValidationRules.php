<?php

namespace App\Concerns;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rules\Password;

trait PasswordValidationRules
{
    public const MIN_PASSWORD_LENGTH = 8;

    protected function newPasswordRule(): Password
    {
        return Password::min(self::MIN_PASSWORD_LENGTH)
            ->when(app()->isProduction(), fn (Password $rule) => $rule->uncompromised());
    }

    /**
     * Get the validation rules used to validate passwords.
     *
     * @return array<int, Password|ValidationRule|array<mixed>|string>
     */
    protected function passwordRules(): array
    {
        return ['bail', 'required', 'string', $this->newPasswordRule()];
    }

    protected function passwordConfirmationRules(): array
    {
        return ['required', 'string', 'same:password'];
    }

    /**
     * Get the validation rules used to validate the current password.
     *
     * @return array<int, Password|ValidationRule|array<mixed>|string>
     */
    protected function currentPasswordRules(): array
    {
        return ['required', 'string', 'current_password'];
    }
}
