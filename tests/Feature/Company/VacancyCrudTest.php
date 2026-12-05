<?php

namespace Tests\Feature\Company;

use App\Models\CompanyProfile;
use App\Models\User;
use App\Models\Vacancy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VacancyCrudTest extends TestCase
{
    use RefreshDatabase;

    public function test_company_can_view_vacancies_list(): void
    {
        $user = User::factory()->create(['role' => 'perusahaan']);
        $company = CompanyProfile::factory()->create(['user_id' => $user->id]);
        Vacancy::factory()->create(['company_profile_id' => $company->id, 'title' => 'Web Developer']);

        $response = $this->actingAs($user)->get('/company/vacancies');
        $response->assertOk();
    }

    public function test_company_can_create_vacancy_with_accessibilities(): void
    {
        $user = User::factory()->create(['role' => 'perusahaan']);
        CompanyProfile::factory()->create(['user_id' => $user->id]);

        $response = $this->actingAs($user)->post('/company/vacancies', [
            'title' => 'Frontend Accessible Engineer',
            'description' => 'Deskripsi pekerjaan yang jelas.',
            'job_type' => 'full-time',
            'work_model' => 'remote',
            'location' => 'Jakarta / Remote',
            'salary_min' => 8000000,
            'salary_max' => 12000000,
            'is_salary_public' => true,
            'experience_level' => 'junior',
            'requirements' => ['Bisa React', 'Paham WCAG'],
            'skills_required' => ['React', 'TypeScript', 'Aria'],
            'status' => 'active',
            'deadline' => now()->addDays(20)->format('Y-m-d'),
            'accessibilities' => [
                ['accommodation_type' => 'screen_reader_software', 'description' => 'Menyediakan NVDA dan JAWS'],
                ['accommodation_type' => 'remote_option', 'description' => 'Kerja jarak jauh penuh'],
            ],
        ]);

        $response->assertRedirect('/company/vacancies');

        $vacancy = Vacancy::where('title', 'Frontend Accessible Engineer')->first();
        $this->assertNotNull($vacancy);
        $this->assertEquals('remote', $vacancy->work_model);
        $this->assertCount(2, $vacancy->accessibilities);
    }

    public function test_company_can_view_edit_vacancy_page(): void
    {
        $user = User::factory()->create(['role' => 'perusahaan']);
        $company = CompanyProfile::factory()->create(['user_id' => $user->id]);
        $vacancy = Vacancy::factory()->create(['company_profile_id' => $company->id]);

        $response = $this->actingAs($user)->get('/company/vacancies/' . $vacancy->id . '/edit');
        $response->assertOk();
    }

    public function test_company_can_update_own_vacancy(): void
    {
        $user = User::factory()->create(['role' => 'perusahaan']);
        $company = CompanyProfile::factory()->create(['user_id' => $user->id]);
        $vacancy = Vacancy::factory()->create([
            'company_profile_id' => $company->id,
            'title' => 'Old Title',
        ]);

        $response = $this->actingAs($user)->put('/company/vacancies/' . $vacancy->id, [
            'title' => 'Updated Title',
            'description' => 'Updated Description',
            'job_type' => 'full-time',
            'work_model' => 'remote',
            'location' => 'Bandung',
            'experience_level' => 'mid',
            'status' => 'active',
        ]);

        $response->assertRedirect('/company/vacancies');
        $this->assertEquals('Updated Title', $vacancy->fresh()->title);
    }

    public function test_company_cannot_edit_other_company_vacancy(): void
    {
        $user1 = User::factory()->create(['role' => 'perusahaan']);
        $company1 = CompanyProfile::factory()->create(['user_id' => $user1->id]);
        $vacancy = Vacancy::factory()->create(['company_profile_id' => $company1->id]);

        $user2 = User::factory()->create(['role' => 'perusahaan']);
        CompanyProfile::factory()->create(['user_id' => $user2->id]);

        $response = $this->actingAs($user2)->put('/company/vacancies/' . $vacancy->id, [
            'title' => 'Hacked Title',
            'description' => 'New Description',
            'job_type' => 'full-time',
            'work_model' => 'onsite',
            'location' => 'Jakarta',
            'experience_level' => 'junior',
            'status' => 'active',
        ]);

        $response->assertStatus(403);
    }

    public function test_company_can_delete_own_vacancy(): void
    {
        $user = User::factory()->create(['role' => 'perusahaan']);
        $company = CompanyProfile::factory()->create(['user_id' => $user->id]);
        $vacancy = Vacancy::factory()->create(['company_profile_id' => $company->id]);

        $response = $this->actingAs($user)->delete('/company/vacancies/' . $vacancy->id);
        $response->assertRedirect('/company/vacancies');

        $this->assertSoftDeleted('vacancies', ['id' => $vacancy->id]);
    }

    public function test_company_can_create_vacancy_with_unlimited_deadline(): void
    {
        $user = User::factory()->create(['role' => 'perusahaan']);
        CompanyProfile::factory()->create([
            'user_id' => $user->id,
            'is_approved' => true,
            'verification_status' => 'verified',
        ]);

        $response = $this->actingAs($user)->post('/company/vacancies', [
            'title' => 'Customer Support Inklusif',
            'description' => 'Membantu pelanggan via chat dan email.',
            'job_type' => 'full-time',
            'work_model' => 'remote',
            'location' => 'Remote',
            'experience_level' => 'junior',
            'quota' => 2,
            'deadline_mode' => 'unlimited',
            'deadline' => null,
            'status' => 'active',
        ]);

        $response->assertRedirect('/company/vacancies');

        $vacancy = Vacancy::where('title', 'Customer Support Inklusif')->first();
        $this->assertNotNull($vacancy);
        $this->assertNull($vacancy->deadline);
        $this->assertEquals('active', $vacancy->status);
    }

    public function test_expired_vacancy_requires_deadline_update_or_unlimited_to_reactivate(): void
    {
        $user = User::factory()->create(['role' => 'perusahaan']);
        $company = CompanyProfile::factory()->create([
            'user_id' => $user->id,
            'is_approved' => true,
            'verification_status' => 'verified',
        ]);
        $vacancy = Vacancy::factory()->create([
            'company_profile_id' => $company->id,
            'status' => 'closed',
            'deadline' => now()->subDays(3)->toDateString(),
        ]);

        // Reactivating without updating expired deadline fails with helpful error
        $failResp = $this->actingAs($user)->patch('/company/vacancies/' . $vacancy->id . '/status', [
            'status' => 'active',
        ]);
        $failResp->assertSessionHas('error');
        $this->assertEquals('closed', $vacancy->fresh()->status);

        // Reactivating with unlimited deadline succeeds and stays active after sync
        $okResp = $this->actingAs($user)->patch('/company/vacancies/' . $vacancy->id . '/status', [
            'status' => 'active',
            'deadline_mode' => 'unlimited',
        ]);
        $okResp->assertRedirect('/company/vacancies');
        $okResp->assertSessionHas('status');

        Vacancy::syncPublicationStatuses();
        $fresh = $vacancy->fresh();
        $this->assertEquals('active', $fresh->status);
        $this->assertNull($fresh->deadline);
    }

    public function test_quota_full_vacancy_auto_closes_and_requires_higher_quota_to_reactivate(): void
    {
        $user = User::factory()->create(['role' => 'perusahaan']);
        $company = CompanyProfile::factory()->create([
            'user_id' => $user->id,
            'is_approved' => true,
            'verification_status' => 'verified',
        ]);
        $vacancy = Vacancy::factory()->create([
            'company_profile_id' => $company->id,
            'status' => 'active',
            'deadline' => null,
            'skills_required' => ['quota' => 1],
        ]);
        $application = \App\Models\Application::factory()->create([
            'vacancy_id' => $vacancy->id,
            'status' => 'interview',
        ]);

        // Hiring candidate fills quota=1 and auto-closes vacancy
        $this->actingAs($user)->patch('/company/candidates/' . $application->id . '/status', [
            'status' => 'hired',
        ])->assertRedirect();

        $this->assertEquals('closed', $vacancy->fresh()->status);

        // Reactivating without increasing quota fails
        $this->actingAs($user)->patch('/company/vacancies/' . $vacancy->id . '/status', [
            'status' => 'active',
        ])->assertSessionHas('error');
        $this->assertEquals('closed', $vacancy->fresh()->status);

        // Reactivating with quota=2 succeeds
        $this->actingAs($user)->patch('/company/vacancies/' . $vacancy->id . '/status', [
            'status' => 'active',
            'quota' => 2,
        ])->assertRedirect('/company/vacancies')->assertSessionHas('status');

        $fresh = $vacancy->fresh();
        $this->assertEquals('active', $fresh->status);
        $this->assertEquals(2, $fresh->getQuotaLimit());
    }

    public function test_company_can_filter_vacancies_by_work_model_and_disability(): void
    {
        $user = User::factory()->create(['role' => 'perusahaan']);
        $company = CompanyProfile::factory()->create(['user_id' => $user->id]);

        Vacancy::factory()->create([
            'company_profile_id' => $company->id,
            'title' => 'Remote Inclusive Dev',
            'work_model' => 'remote',
            'is_for_disability' => true,
        ]);
        Vacancy::factory()->create([
            'company_profile_id' => $company->id,
            'title' => 'Onsite Non-Disability Driver',
            'work_model' => 'onsite',
            'is_for_disability' => false,
        ]);

        $this->actingAs($user)
            ->get('/company/vacancies?work_model=remote&disability=inclusive')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('vacancies.data', 1)
                ->where('vacancies.data.0.title', 'Remote Inclusive Dev')
                ->where('vacancies.data.0.work_model', 'remote')
                ->where('vacancies.data.0.is_for_disability', true)
            );

        $this->actingAs($user)
            ->get('/company/vacancies?work_model=onsite&disability=non_disability')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('vacancies.data', 1)
                ->where('vacancies.data.0.title', 'Onsite Non-Disability Driver')
                ->where('vacancies.data.0.work_model', 'onsite')
                ->where('vacancies.data.0.is_for_disability', false)
            );
    }
}
