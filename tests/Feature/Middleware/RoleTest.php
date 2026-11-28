<?php

namespace Tests\Feature\Middleware;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class RoleTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_user_redirected_to_login(): void
    {
        $response = $this->get('/app/dashboard');

        $response->assertRedirect('/login');
    }

    public function test_wrong_role_cannot_access_pelamar_route(): void
    {
        $user = User::factory()->create(['role' => 'perusahaan']);
        $this->actingAs($user);

        $response = $this->get('/app/dashboard');

        $response->assertStatus(403);
    }

    public function test_right_role_can_access_their_dashboard(): void
    {
        $user = User::factory()->create(['role' => 'pelamar']);
        $this->actingAs($user);

        $response = $this->get('/app/dashboard');

        $response->assertOk();
    }

    public function test_logged_in_users_can_access_home_page(): void
    {
        $pelamar = User::factory()->create(['role' => 'pelamar']);
        $this->actingAs($pelamar);

        $response = $this->get('/');

        $response->assertOk();
    }

    public function test_admin_can_access_admin_dashboard(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin);

        $response = $this->get('/admin/dashboard');

        $response->assertOk();
    }

    public function test_pelamar_cannot_access_admin_dashboard(): void
    {
        $pelamar = User::factory()->create(['role' => 'pelamar']);
        $this->actingAs($pelamar);

        $response = $this->get('/admin/dashboard');

        $response->assertStatus(403);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('errors/error')
            ->where('status', 403)
        );
    }

    public function test_company_login_ignores_stale_pelamar_intended_url(): void
    {
        $company = User::factory()->create([
            'role' => 'perusahaan',
            'email_verified_at' => now(),
            'password' => 'password123',
        ]);

        $response = $this->withSession([
            'url.intended' => 'http://localhost:8000/app/dashboard',
        ])->post('/login', [
            'email' => $company->email,
            'password' => 'password123',
        ]);

        $response->assertRedirect('/company/dashboard');
    }
}
