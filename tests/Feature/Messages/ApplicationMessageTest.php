<?php

namespace Tests\Feature\Messages;

use App\Models\Application;
use App\Models\CompanyProfile;
use App\Models\JobSeekerProfile;
use App\Models\Message;
use App\Models\User;
use App\Models\Vacancy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApplicationMessageTest extends TestCase
{
    use RefreshDatabase;

    public function test_pelamar_can_send_message_on_their_application(): void
    {
        $seekerUser = User::factory()->create(['role' => 'pelamar']);
        $seeker = JobSeekerProfile::factory()->create(['user_id' => $seekerUser->id]);
        $vacancy = Vacancy::factory()->create();
        $application = Application::factory()->create(['vacancy_id' => $vacancy->id, 'job_seeker_profile_id' => $seeker->id]);

        $response = $this->actingAs($seekerUser)->post('/applications/' . $application->id . '/messages', [
            'body' => 'Halo, apakah saya perlu mempersiapkan portofolio tambahan?',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('messages', [
            'application_id' => $application->id,
            'sender_id' => $seekerUser->id,
            'body' => 'Halo, apakah saya perlu mempersiapkan portofolio tambahan?',
        ]);
    }

    public function test_hr_can_reply_message_on_candidate_application(): void
    {
        $hrUser = User::factory()->create(['role' => 'perusahaan']);
        $company = CompanyProfile::factory()->create(['user_id' => $hrUser->id]);
        $vacancy = Vacancy::factory()->create(['company_profile_id' => $company->id]);
        $seekerUser = User::factory()->create(['role' => 'pelamar']);
        $seeker = JobSeekerProfile::factory()->create(['user_id' => $seekerUser->id]);
        $application = Application::factory()->create(['vacancy_id' => $vacancy->id, 'job_seeker_profile_id' => $seeker->id]);

        $response = $this->actingAs($hrUser)->post('/applications/' . $application->id . '/messages', [
            'body' => 'Ya silakan bawa portofolio saat wawancara.',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('messages', [
            'application_id' => $application->id,
            'sender_id' => $hrUser->id,
            'body' => 'Ya silakan bawa portofolio saat wawancara.',
        ]);
    }

    public function test_unauthorized_user_cannot_access_or_send_messages(): void
    {
        $seekerUser1 = User::factory()->create(['role' => 'pelamar']);
        $seeker1 = JobSeekerProfile::factory()->create(['user_id' => $seekerUser1->id]);
        $vacancy = Vacancy::factory()->create();
        $application = Application::factory()->create(['vacancy_id' => $vacancy->id, 'job_seeker_profile_id' => $seeker1->id]);

        $otherSeeker = User::factory()->create(['role' => 'pelamar']);

        $response = $this->actingAs($otherSeeker)->get('/applications/' . $application->id . '/messages');
        $response->assertStatus(403);

        $postResponse = $this->actingAs($otherSeeker)->post('/applications/' . $application->id . '/messages', [
            'body' => 'Pesan penyusup.',
        ]);
        $postResponse->assertStatus(403);
    }

    public function test_chat_inbox_and_thread_include_account_avatars_and_company_logo(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin',
            'avatar' => 'avatars/admin.png',
        ]);
        $hrUser = User::factory()->create([
            'role' => 'perusahaan',
            'avatar' => null,
        ]);
        $company = CompanyProfile::factory()->create([
            'user_id' => $hrUser->id,
            'company_name' => 'PT Inklusif Nusantara',
            'logo_path' => 'company_logos/inklusif.png',
        ]);
        $vacancy = Vacancy::factory()->create(['company_profile_id' => $company->id]);

        $seekerUser = User::factory()->create([
            'role' => 'pelamar',
            'avatar' => 'avatars/budi.png',
        ]);
        $seeker = JobSeekerProfile::factory()->create(['user_id' => $seekerUser->id]);
        $application = Application::factory()->create([
            'vacancy_id' => $vacancy->id,
            'job_seeker_profile_id' => $seeker->id,
        ]);

        Message::create([
            'application_id' => $application->id,
            'sender_id' => $seekerUser->id,
            'body' => 'Halo HR',
            'is_read' => false,
        ]);
        Message::create([
            'application_id' => $application->id,
            'sender_id' => $hrUser->id,
            'body' => 'Halo Pelamar',
            'is_read' => false,
        ]);

        $inboxResponse = $this->actingAs($seekerUser)->get('/messages');
        $inboxResponse->assertStatus(200);
        $inboxResponse->assertInertia(fn ($page) => $page
            ->component('applications/messages')
            ->where('adminContact.id', $admin->id)
            ->where('adminContact.avatar', fn ($val) => is_string($val) && str_contains($val, 'avatars/admin.png'))
            ->where('conversations.0.vacancy.company_profile.logo_url', fn ($val) => is_string($val) && str_contains($val, 'company_logos/inklusif.png'))
            ->where('messages.0.sender.avatar', fn ($val) => is_string($val) && str_contains($val, 'avatars/budi.png'))
            ->where('messages.1.sender.avatar', fn ($val) => is_string($val) && str_contains($val, 'company_logos/inklusif.png'))
        );

        $jsonResponse = $this->actingAs($hrUser)->getJson('/applications/' . $application->id . '/messages');
        $jsonResponse->assertStatus(200);
        $jsonMessages = $jsonResponse->json();
        $this->assertStringContainsString('avatars/budi.png', (string) ($jsonMessages[0]['sender']['avatar'] ?? ''));
        $this->assertStringContainsString('company_logos/inklusif.png', (string) ($jsonMessages[1]['sender']['avatar'] ?? ''));
    }
}
