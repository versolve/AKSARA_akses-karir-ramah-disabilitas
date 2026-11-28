<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page(): void
    {
        $response = $this->get(route('dashboard'));
        $response->assertRedirect(route('login'));
    }

    public function test_authenticated_users_are_redirected_to_their_role_dashboard(): void
    {
        $pelamar = User::factory()->create(['role' => 'pelamar']);
        $company = User::factory()->create(['role' => 'perusahaan']);
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($pelamar)->get(route('dashboard'))->assertRedirect('/app/dashboard');
        $this->actingAs($company)->get(route('dashboard'))->assertRedirect('/company/dashboard');
        $this->actingAs($admin)->get(route('dashboard'))->assertRedirect('/admin/dashboard');
    }
}
