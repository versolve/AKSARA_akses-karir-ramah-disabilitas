<?php

namespace Tests\Feature\Jobs;

use App\Models\CompanyProfile;
use App\Models\Vacancy;
use App\Models\VacancyAccessibility;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class JobListingTest extends TestCase
{
    use RefreshDatabase;

    public function test_job_filters_use_available_options_and_can_be_combined(): void
    {
        $company = CompanyProfile::factory()->create(['industry' => 'Kuliner & Bakery']);
        $filters = ['location' => 'Kabupaten Bantul', 'work_model' => 'remote', 'industry' => 'Kuliner & Bakery'];
        $matching = Vacancy::factory()->create([
            'title' => 'Admin Jarak Jauh', 'location' => $filters['location'],
            'work_model' => $filters['work_model'], 'company_profile_id' => $company->id,
        ]);
        Vacancy::factory()->create([
            'title' => 'Admin Kantor', 'location' => $filters['location'],
            'work_model' => 'onsite', 'company_profile_id' => $company->id,
        ]);

        $this->get('/jobs?'.http_build_query($filters))->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('vacancies.total', 1)
                ->where('vacancies.data.0.id', $matching->id)
                ->where('filters.location', $filters['location'])
                ->where('filters.work_model', $filters['work_model'])
                ->where('filterOptions.locations.0', $filters['location'])
                ->where('filterOptions.industries.0', $filters['industry']));
    }

    public function test_guest_and_seekers_can_browse_active_jobs(): void
    {
        $vacancy = Vacancy::factory()->create(['status' => 'active', 'title' => 'Software Tester']);
        Vacancy::factory()->create(['status' => 'draft', 'title' => 'Draft Secret Job']);

        $response = $this->get('/jobs');
        $response->assertOk();
        $response->assertSee('Software Tester');
        $response->assertDontSee('Draft Secret Job');
    }

    public function test_can_filter_jobs_by_keyword(): void
    {
        Vacancy::factory()->create(['status' => 'active', 'title' => 'Data Analyst']);
        Vacancy::factory()->create(['status' => 'active', 'title' => 'Graphic Designer']);

        $response = $this->get('/jobs?search=Analyst');
        $response->assertOk();
        $response->assertSee('Data Analyst');
        $response->assertDontSee('Graphic Designer');
    }

    public function test_can_filter_jobs_by_company_name(): void
    {
        $comp1 = CompanyProfile::factory()->create(['company_name' => 'PT Karya Bersama Inklusif']);
        $comp2 = CompanyProfile::factory()->create(['company_name' => 'PT Inklusif Teknologi Nusantara']);

        $vacancy = Vacancy::factory()->create(['status' => 'active', 'title' => 'Staf Administrasi', 'company_profile_id' => $comp1->id]);
        Vacancy::factory()->create(['status' => 'active', 'title' => 'UI/UX Design', 'company_profile_id' => $comp2->id]);

        $response = $this->get('/jobs?search=pt+karya');
        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->where('vacancies.total', 1)
            ->where('vacancies.data.0.id', $vacancy->id));
    }

    public function test_can_filter_jobs_by_work_model(): void
    {
        Vacancy::factory()->create(['status' => 'active', 'title' => 'Remote Typist', 'work_model' => 'remote']);
        Vacancy::factory()->create(['status' => 'active', 'title' => 'Onsite Clerk', 'work_model' => 'onsite']);

        $response = $this->get('/jobs?work_model=remote');
        $response->assertOk();
        $response->assertSee('Remote Typist');
        $response->assertDontSee('Onsite Clerk');
    }

    public function test_can_filter_jobs_by_workplace_accessibility(): void
    {
        $vac1 = Vacancy::factory()->create(['status' => 'active', 'title' => 'Screen Reader Friendly Job']);
        VacancyAccessibility::factory()->create([
            'vacancy_id' => $vac1->id,
            'accommodation_type' => 'screen_reader_software',
        ]);

        $vac2 = Vacancy::factory()->create(['status' => 'active', 'title' => 'Other Office Job']);
        VacancyAccessibility::factory()->create([
            'vacancy_id' => $vac2->id,
            'accommodation_type' => 'ramp_access',
        ]);

        $response = $this->get('/jobs?accessibility=screen_reader_software');
        $response->assertOk();
        $response->assertSee('Screen Reader Friendly Job');
        $response->assertDontSee('Other Office Job');
    }
}
