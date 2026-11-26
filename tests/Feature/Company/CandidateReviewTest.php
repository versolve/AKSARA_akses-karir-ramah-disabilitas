<?php

namespace Tests\Feature\Company;

use App\Models\Application;
use App\Models\CompanyProfile;
use App\Models\JobSeekerProfile;
use App\Models\User;
use App\Models\Vacancy;
use App\Notifications\ApplicationStatusChanged;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class CandidateReviewTest extends TestCase
{
    use RefreshDatabase;

    public function test_company_can_view_applicants_for_their_vacancies(): void
    {
        $user = User::factory()->create(['role' => 'perusahaan']);
        $company = CompanyProfile::factory()->create(['user_id' => $user->id]);
        $vacancy = Vacancy::factory()->create(['company_profile_id' => $company->id]);

        $seekerUser = User::factory()->create(['name' => 'Kandidat Hebat']);
        $seeker = JobSeekerProfile::factory()->create(['user_id' => $seekerUser->id]);

        Application::factory()->create([
            'vacancy_id' => $vacancy->id,
            'job_seeker_profile_id' => $seeker->id,
        ]);

        $response = $this->actingAs($user)->get('/company/applications');
        $response->assertOk();
        $response->assertSee('Kandidat Hebat');
    }

    public function test_company_can_update_application_status(): void
    {
        $user = User::factory()->create(['role' => 'perusahaan']);
        $company = CompanyProfile::factory()->create(['user_id' => $user->id]);
        $vacancy = Vacancy::factory()->create(['company_profile_id' => $company->id]);
        $application = Application::factory()->create([
            'vacancy_id' => $vacancy->id,
            'status' => 'submitted',
        ]);

        $response = $this->actingAs($user)->patch('/company/applications/' . $application->id . '/status', [
            'status' => 'interview',
            'status_notes' => 'Jadwal wawancara tanggal 20 Oktober.',
        ]);

        $response->assertRedirect();
        $this->assertEquals('interview', $application->fresh()->status);
        $this->assertEquals('Jadwal wawancara tanggal 20 Oktober.', $application->fresh()->status_notes);
    }

    public function test_company_cannot_update_other_company_application(): void
    {
        $user1 = User::factory()->create(['role' => 'perusahaan']);
        $company1 = CompanyProfile::factory()->create(['user_id' => $user1->id]);
        $vacancy1 = Vacancy::factory()->create(['company_profile_id' => $company1->id]);
        $application = Application::factory()->create(['vacancy_id' => $vacancy1->id]);

        $user2 = User::factory()->create(['role' => 'perusahaan']);
        CompanyProfile::factory()->create(['user_id' => $user2->id]);

        $response = $this->actingAs($user2)->patch('/company/applications/' . $application->id . '/status', [
            'status' => 'rejected',
        ]);

        $response->assertStatus(403);
    }

    public function test_company_candidates_page_aggregates_unique_talent_pool_profiles(): void
    {
        $user = User::factory()->create(['role' => 'perusahaan']);
        $company = CompanyProfile::factory()->create(['user_id' => $user->id]);
        $vacancy1 = Vacancy::factory()->create(['company_profile_id' => $company->id, 'title' => 'UI/UX Designer']);
        $vacancy2 = Vacancy::factory()->create(['company_profile_id' => $company->id, 'title' => 'Frontend Developer']);

        $seekerUser = User::factory()->create(['name' => 'Talenta Unik']);
        $seeker = JobSeekerProfile::factory()->create([
            'user_id' => $seekerUser->id,
            'skills' => ['Figma', 'React'],
        ]);

        Application::factory()->create([
            'vacancy_id' => $vacancy1->id,
            'job_seeker_profile_id' => $seeker->id,
            'status' => 'submitted',
        ]);
        Application::factory()->create([
            'vacancy_id' => $vacancy2->id,
            'job_seeker_profile_id' => $seeker->id,
            'status' => 'interview',
        ]);

        $response = $this->actingAs($user)->get('/company/candidates');
        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('company/candidates/index')
            ->has('candidates', 1)
            ->where('candidates.0.name', 'Talenta Unik')
            ->where('candidates.0.applications_count', 2)
            ->where('stats.total_candidates', 1)
        );
    }

    public function test_company_can_toggle_email_notification_and_attach_email_note(): void
    {
        Notification::fake();

        $user = User::factory()->create(['role' => 'perusahaan']);
        $company = CompanyProfile::factory()->create(['user_id' => $user->id]);
        $vacancy = Vacancy::factory()->create(['company_profile_id' => $company->id]);

        $seekerUser = User::factory()->create(['name' => 'Pelamar Uji']);
        $seeker = JobSeekerProfile::factory()->create(['user_id' => $seekerUser->id]);
        $application = Application::factory()->create([
            'vacancy_id' => $vacancy->id,
            'job_seeker_profile_id' => $seeker->id,
            'status' => 'submitted',
        ]);

        // 1. With send_email = true and extra email_note
        $this->actingAs($user)->patch('/company/applications/' . $application->id . '/status', [
            'status' => 'reviewed',
            'status_notes' => 'Lolos screening awal.',
            'send_email' => true,
            'email_note' => 'Silakan pantau email untuk jadwal tes berikutnya.',
        ])->assertRedirect();

        Notification::assertSentTo(
            $seekerUser,
            ApplicationStatusChanged::class,
            function (ApplicationStatusChanged $notification, array $channels) {
                return in_array('mail', $channels, true)
                    && $notification->sendEmail === true
                    && $notification->emailNote === 'Silakan pantau email untuk jadwal tes berikutnya.';
            }
        );

        // 2. With send_email = false (database only, no mail channel)
        Notification::fake();
        $this->actingAs($user)->patch('/company/applications/' . $application->id . '/status', [
            'status' => 'hired',
            'status_notes' => 'Diterima tanpa email.',
            'send_email' => false,
        ])->assertRedirect();

        Notification::assertSentTo(
            $seekerUser,
            ApplicationStatusChanged::class,
            function (ApplicationStatusChanged $notification, array $channels) {
                return !in_array('mail', $channels, true)
                    && in_array('database', $channels, true)
                    && $notification->sendEmail === false;
            }
        );
    }
}
