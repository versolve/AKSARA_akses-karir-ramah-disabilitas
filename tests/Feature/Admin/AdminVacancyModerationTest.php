<?php

namespace Tests\Feature\Admin;

use App\Models\CompanyProfile;
use App\Models\User;
use App\Models\Vacancy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class AdminVacancyModerationTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_view_all_vacancies_across_companies(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $company = CompanyProfile::factory()->create();
        Vacancy::factory()->create(['company_profile_id' => $company->id, 'title' => 'Software Engineer']);

        $response = $this->actingAs($admin)->get('/admin/vacancies');
        $response->assertOk();
        $response->assertSee('Software Engineer');
        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->where('counts.total', 1)
            ->where('counts.active', 1)
            ->where('counts.closed', 0)
            ->where('counts.draft', 0)
        );
    }

    public function test_admin_can_moderate_vacancy_status(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $company = CompanyProfile::factory()->create();
        $vacancy = Vacancy::factory()->create([
            'company_profile_id' => $company->id,
            'status' => 'active',
        ]);

        $response = $this->actingAs($admin)->patch('/admin/vacancies/' . $vacancy->id . '/status', [
            'status' => 'closed',
        ]);

        $response->assertRedirect();
        $this->assertEquals('closed', $vacancy->fresh()->status);
    }

    public function test_admin_can_takedown_vacancy(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $company = CompanyProfile::factory()->create();
        $vacancy = Vacancy::factory()->create(['company_profile_id' => $company->id]);

        $response = $this->actingAs($admin)->delete('/admin/vacancies/' . $vacancy->id);

        $response->assertRedirect();
        $this->assertSoftDeleted('vacancies', ['id' => $vacancy->id]);
    }

    public function test_admin_can_filter_vacancies_by_work_model_and_disability(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $company = CompanyProfile::factory()->create();

        Vacancy::factory()->create([
            'company_profile_id' => $company->id,
            'title' => 'Hybrid Inclusive QA',
            'work_model' => 'hybrid',
            'is_for_disability' => true,
        ]);
        Vacancy::factory()->create([
            'company_profile_id' => $company->id,
            'title' => 'Onsite General Staff',
            'work_model' => 'onsite',
            'is_for_disability' => false,
        ]);

        $this->actingAs($admin)
            ->get('/admin/vacancies?work_model=hybrid&disability=inclusive')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('vacancies.data', 1)
                ->where('vacancies.data.0.title', 'Hybrid Inclusive QA')
                ->where('vacancies.data.0.work_model', 'hybrid')
                ->where('vacancies.data.0.is_for_disability', true)
            );

        $this->actingAs($admin)
            ->get('/admin/vacancies?work_model=onsite&disability=non_disability')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('vacancies.data', 1)
                ->where('vacancies.data.0.title', 'Onsite General Staff')
                ->where('vacancies.data.0.work_model', 'onsite')
                ->where('vacancies.data.0.is_for_disability', false)
            );
    }
}
