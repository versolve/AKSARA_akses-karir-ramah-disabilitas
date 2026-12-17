<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StandaloneFrontendTest extends TestCase
{
    use RefreshDatabase;

    private const FRONTEND = 'https://frontend.example.test';

    protected function setUp(): void
    {
        parent::setUp();

        config(['app.standalone_frontend_url' => self::FRONTEND]);

        $this->withHeaders([
            'Accept' => 'text/html',
            'X-Inertia' => 'true',
            'X-Prosera-Bootstrap' => '1',
            'X-Prosera-Frontend-Origin' => self::FRONTEND,
        ]);
    }

    public function test_a_first_page_load_can_start_without_the_asset_version(): void
    {
        $this->app->instance('env', 'production');

        $this->get('/login')
            ->assertOk()
            ->assertHeader('X-Inertia', 'true')
            ->assertJsonPath('component', 'auth/login')
            ->assertJsonPath('url', '/login')
            ->assertJsonPath('props.auth.user', null);
    }

    public function test_the_production_backend_returns_json_for_direct_website_visits(): void
    {
        $this->app->instance('env', 'production');
        $this->flushHeaders()->withHeader('Accept', 'text/html');

        $this->get('/')
            ->assertNotFound()
            ->assertHeader('Content-Type', 'application/json')
            ->assertJsonPath('frontend_url', self::FRONTEND);

        $this->get('/login')
            ->assertNotFound()
            ->assertJsonPath('frontend_url', self::FRONTEND);

        $this->get('/up')->assertOk();
    }

    public function test_a_guest_deep_link_redirects_to_the_frontend_login(): void
    {
        $this->get('/app/dashboard')
            ->assertRedirect(self::FRONTEND.'/login');
    }

    public function test_a_role_without_access_still_receives_a_forbidden_page(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'pelamar']))
            ->get('/admin/dashboard')
            ->assertForbidden()
            ->assertJsonPath('component', 'errors/error');
    }

    public function test_the_asset_version_still_applies_when_the_client_supplies_one(): void
    {
        config(['app.asset_url' => 'https://assets.example.test']);

        $this->withHeader('X-Inertia-Version', 'old')
            ->get('/login')
            ->assertStatus(409)
            ->assertHeader('X-Inertia-Location', self::FRONTEND.'/login');
    }

    public function test_an_unconfigured_origin_does_not_change_backend_redirects(): void
    {
        $this->withHeader('X-Prosera-Frontend-Origin', 'https://other.example.test')
            ->get('/app/dashboard')
            ->assertRedirect(url('/login'));
    }
}
