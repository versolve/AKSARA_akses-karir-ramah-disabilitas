<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;
use Mockery;
use Tests\TestCase;

class GoogleAuthTest extends TestCase
{
    use RefreshDatabase;

    private function mockGoogleUser(
        string $id = 'google-123456',
        string $email = 'talenta@gmail.com',
        string $name = 'Talenta Prosera',
        string $avatar = 'https://lh3.googleusercontent.com/a/avatar'
    ): SocialiteUser {
        $user = new SocialiteUser;
        $user->map([
            'id' => $id,
            'nickname' => null,
            'name' => $name,
            'email' => $email,
            'avatar' => $avatar,
        ]);

        return $user;
    }

    public function test_redirect_returns_validation_error_when_google_credentials_missing(): void
    {
        config([
            'services.google.client_id' => null,
            'services.google.client_secret' => null,
        ]);

        $response = $this->get('/auth/google/redirect?intent=login');

        $response->assertRedirect(route('login'));
        $response->assertSessionHasErrors('google');
    }

    public function test_redirect_stores_registration_role_and_disabilities_in_session(): void
    {
        config([
            'services.google.client_id' => 'test-client-id',
            'services.google.client_secret' => 'test-client-secret',
            'services.google.redirect' => 'http://localhost:8000/auth/google/callback',
        ]);

        $driver = Mockery::mock();
        $driver->shouldReceive('redirectUrl')->once()->with('http://localhost:8000/auth/google/callback')->andReturnSelf();
        $driver->shouldReceive('redirect')->once()->andReturn(redirect('https://accounts.google.com/o/oauth2/auth'));
        Socialite::shouldReceive('driver')->once()->with('google')->andReturn($driver);

        $response = $this->get('/auth/google/redirect?intent=register&role=pelamar&disability_types[]=netra&disability_types[]=invalid');

        $response->assertRedirect('https://accounts.google.com/o/oauth2/auth');
        $response->assertSessionHas('google_oauth_intent', 'register');
        $response->assertSessionHas('google_oauth_role', 'pelamar');
        $response->assertSessionHas('google_oauth_disability_types', ['netra']);
    }

    public function test_new_pelamar_can_register_via_google_with_disabilities(): void
    {
        config([
            'services.google.client_id' => 'test-client-id',
            'services.google.client_secret' => 'test-client-secret',
            'services.google.redirect' => 'http://localhost:8000/auth/google/callback',
        ]);

        $socialiteUser = $this->mockGoogleUser('google-pelamar-1', 'budi.baru@gmail.com', 'Budi Google');
        $driver = Mockery::mock();
        $driver->shouldReceive('redirectUrl')->once()->andReturnSelf();
        $driver->shouldReceive('user')->once()->andReturn($socialiteUser);
        Socialite::shouldReceive('driver')->once()->with('google')->andReturn($driver);

        $response = $this->withSession([
            'google_oauth_intent' => 'register',
            'google_oauth_role' => 'pelamar',
            'google_oauth_disability_types' => ['netra', 'rungu'],
        ])->get('/auth/google/callback');

        $response->assertRedirect('/app/dashboard');
        $this->assertAuthenticated();

        $user = User::where('email', 'budi.baru@gmail.com')->firstOrFail();
        $this->assertSame('google-pelamar-1', $user->google_id);
        $this->assertSame('pelamar', $user->role);
        $this->assertNotNull($user->email_verified_at);
        $this->assertNotNull($user->jobSeekerProfile);
        $this->assertSame(['netra', 'rungu'], $user->accessibilityProfile->disability_types);
    }

    public function test_new_company_can_register_via_google_and_redirects_to_verification(): void
    {
        config([
            'services.google.client_id' => 'test-client-id',
            'services.google.client_secret' => 'test-client-secret',
            'services.google.redirect' => 'http://localhost:8000/auth/google/callback',
        ]);

        $socialiteUser = $this->mockGoogleUser('google-hr-1', 'hr.baru@gmail.com', 'PT Maju Bersama');
        $driver = Mockery::mock();
        $driver->shouldReceive('redirectUrl')->once()->andReturnSelf();
        $driver->shouldReceive('user')->once()->andReturn($socialiteUser);
        Socialite::shouldReceive('driver')->once()->with('google')->andReturn($driver);

        $response = $this->withSession([
            'google_oauth_intent' => 'register',
            'google_oauth_role' => 'perusahaan',
        ])->get('/auth/google/callback');

        $response->assertRedirect(route('company.verification.show'));
        $this->assertAuthenticated();

        $user = User::where('email', 'hr.baru@gmail.com')->firstOrFail();
        $this->assertSame('perusahaan', $user->role);
        $this->assertSame('PT Maju Bersama', $user->companyProfile->company_name);
    }

    public function test_existing_user_links_google_id_and_logs_in(): void
    {
        config([
            'services.google.client_id' => 'test-client-id',
            'services.google.client_secret' => 'test-client-secret',
            'services.google.redirect' => 'http://localhost:8000/auth/google/callback',
        ]);

        $existing = User::factory()->create([
            'email' => 'existing@gmail.com',
            'role' => 'pelamar',
            'email_verified_at' => null,
            'google_id' => null,
            'avatar' => null,
        ]);

        $socialiteUser = $this->mockGoogleUser('google-existing-99', 'existing@gmail.com', 'Existing User');
        $driver = Mockery::mock();
        $driver->shouldReceive('redirectUrl')->once()->andReturnSelf();
        $driver->shouldReceive('user')->once()->andReturn($socialiteUser);
        Socialite::shouldReceive('driver')->once()->with('google')->andReturn($driver);

        $response = $this->withSession(['google_oauth_intent' => 'login'])->get('/auth/google/callback');

        $response->assertRedirect('/app/dashboard');
        $this->assertAuthenticatedAs($existing);

        $existing->refresh();
        $this->assertSame('google-existing-99', $existing->google_id);
        $this->assertNotNull($existing->email_verified_at);
    }
}
