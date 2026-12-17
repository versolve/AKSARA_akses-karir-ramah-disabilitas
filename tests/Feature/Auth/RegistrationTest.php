<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_screen_can_be_rendered()
    {
        $response = $this->get(route('register'));

        $response->assertOk();
    }

    public function test_new_users_can_register()
    {
        $response = $this->post(route('register.store'), [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'rumahkac',
            'password_confirmation' => 'rumahkac',
            'role' => 'pelamar',
        ]);

        $this->assertAuthenticated();

        $user = User::where('email', 'test@example.com')->first();
        $this->assertSame('pelamar', $user->role);
        $response->assertRedirect(route('verification.notice'));
    }

    public function test_password_must_have_at_least_eight_characters(): void
    {
        $this->post(route('register.store'), [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'rumahka',
            'password_confirmation' => 'rumahka',
            'role' => 'pelamar',
        ])->assertInvalid(['password' => 'Password harus terdiri dari minimal 8 karakter.']);

        $this->assertGuest();
    }
}
