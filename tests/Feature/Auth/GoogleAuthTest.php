<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\GoogleProvider;
use Laravel\Socialite\Two\User as SocialiteUser;
use Mockery;
use RuntimeException;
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
        $user = (new SocialiteUser)->setRaw(['email_verified' => true]);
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

        $driver = Mockery::mock(GoogleProvider::class);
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
        $driver = Mockery::mock(GoogleProvider::class);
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
        $driver = Mockery::mock(GoogleProvider::class);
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
        $driver = Mockery::mock(GoogleProvider::class);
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

    public function test_popup_is_unavailable_until_enabled(): void
    {
        config(['services.google.popup_enabled' => false]);
        Socialite::shouldReceive('driver')->never();

        $this->post('/auth/google/popup', ['code' => 'unused-code', 'intent' => 'login'])->assertNotFound();
    }

    public function test_popup_rejects_a_request_from_another_origin_before_exchanging_the_code(): void
    {
        $this->configurePopup();
        Socialite::shouldReceive('driver')->never();

        $this->withHeaders(['Origin' => 'https://other.example.test', 'X-Requested-With' => 'XMLHttpRequest'])
            ->post('https://prosera.example.test/auth/google/popup', ['code' => 'unused-code', 'intent' => 'login'])
            ->assertForbidden();
    }

    public function test_popup_exchanges_the_code_using_the_frontend_origin_and_links_an_existing_user(): void
    {
        $existing = User::factory()->create([
            'email' => 'existing@gmail.com',
            'role' => 'pelamar',
            'google_id' => null,
        ]);
        $this->mockPopupExchange($this->mockGoogleUser('popup-account', $existing->email));

        $this->postPopup(['intent' => 'login'])->assertRedirect('/app/dashboard');

        $this->assertAuthenticatedAs($existing);
        $this->assertSame('popup-account', $existing->fresh()->google_id);
    }

    public function test_popup_registers_a_company_using_the_existing_onboarding_flow(): void
    {
        $this->mockPopupExchange($this->mockGoogleUser('popup-company', 'perusahaan@gmail.com', 'PT Contoh'));

        $this->postPopup(['intent' => 'register', 'role' => 'perusahaan'])
            ->assertRedirect(route('company.verification.show', [], false));

        $user = User::where('google_id', 'popup-company')->firstOrFail();
        $this->assertAuthenticatedAs($user);
        $this->assertSame('PT Contoh', $user->companyProfile->company_name);
    }

    public function test_popup_returns_to_login_when_google_rejects_the_code(): void
    {
        $this->configurePopup();
        $driver = Mockery::mock(GoogleProvider::class);
        $driver->shouldReceive('redirectUrl')->once()->with('https://prosera.example.test')->andReturnSelf();
        $driver->shouldReceive('getAccessTokenResponse')->once()->with('example-code')->andThrow(new RuntimeException);
        $driver->shouldReceive('userFromToken')->never();
        Socialite::shouldReceive('driver')->once()->with('google')->andReturn($driver);

        $this->postPopup(['intent' => 'login'])->assertRedirect('/login')->assertSessionHasErrors('google');
        $this->assertGuest();
    }

    public function test_popup_requires_prosera_verification_for_a_new_non_google_mailbox(): void
    {
        $this->mockPopupExchange($this->mockGoogleUser('new-external-subject', 'user@example.test'));

        $this->postPopup(['intent' => 'register', 'role' => 'pelamar'])
            ->assertRedirect(route('verification.notice', [], false));

        $user = User::where('google_id', 'new-external-subject')->firstOrFail();
        $this->assertAuthenticatedAs($user);
        $this->assertFalse($user->hasVerifiedEmail());
    }

    public function test_popup_does_not_replace_an_existing_google_identity_by_email(): void
    {
        $existing = User::factory()->create([
            'email' => 'linked@gmail.com',
            'role' => 'pelamar',
            'google_id' => 'original-subject',
        ]);
        $this->mockPopupExchange($this->mockGoogleUser('different-subject', $existing->email));

        $this->postPopup(['intent' => 'login'])->assertSessionHasErrors('google');

        $this->assertGuest();
        $this->assertSame('original-subject', $existing->fresh()->google_id);
    }

    public function test_popup_preserves_an_existing_users_two_factor_challenge(): void
    {
        $existing = User::factory()->create([
            'role' => 'pelamar',
            'email' => 'protected@gmail.com',
            'google_id' => 'protected-subject',
            'two_factor_secret' => encrypt('test-two-factor-secret'),
            'two_factor_confirmed_at' => now(),
        ]);
        $this->mockPopupExchange($this->mockGoogleUser('protected-subject', $existing->email));

        $this->postPopup(['intent' => 'login'])
            ->assertRedirect(route('two-factor.login', [], false))
            ->assertSessionHas('login.id', $existing->id);

        $this->assertGuest();
    }

    private function configurePopup(): void
    {
        config([
            'app.url' => 'https://api.example.test',
            'app.standalone_frontend_url' => 'https://prosera.example.test',
            'services.google.popup_enabled' => true,
            'services.google.client_id' => 'test-client-id',
            'services.google.client_secret' => 'test-client-secret',
        ]);
    }

    private function mockPopupExchange(SocialiteUser $identity): void
    {
        $this->configurePopup();
        $driver = Mockery::mock(GoogleProvider::class);
        $driver->shouldReceive('redirectUrl')->once()->with('https://prosera.example.test')->andReturnSelf();
        $driver->shouldReceive('getAccessTokenResponse')->once()->with('example-code')->andReturn(['access_token' => 'example-token']);
        $driver->shouldReceive('userFromToken')->once()->with('example-token')->andReturn($identity);
        Socialite::shouldReceive('driver')->once()->with('google')->andReturn($driver);
    }

    private function postPopup(array $data): TestResponse
    {
        return $this->withHeaders([
            'Origin' => 'https://prosera.example.test',
            'X-Prosera-Frontend-Origin' => 'https://prosera.example.test',
            'X-Requested-With' => 'XMLHttpRequest',
        ])->post('https://api.example.test/auth/google/popup', ['code' => 'example-code', ...$data]);
    }
}
