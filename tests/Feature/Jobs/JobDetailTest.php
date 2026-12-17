<?php

namespace Tests\Feature\Jobs;

use App\Models\Application;
use App\Models\CompanyProfile;
use App\Models\JobSeekerProfile;
use App\Models\User;
use App\Models\Vacancy;
use App\Models\VacancyAccessibility;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class JobDetailTest extends TestCase
{
    use RefreshDatabase;

    public function test_job_detail_only_supplies_the_current_seekers_application_id(): void
    {
        $vacancy = Vacancy::factory()->create(['status' => 'active']);
        $user = User::factory()->create(['role' => 'pelamar']);
        $profile = JobSeekerProfile::factory()->create(['user_id' => $user->id]);
        $application = Application::factory()->create([
            'job_seeker_profile_id' => $profile->id,
            'vacancy_id' => $vacancy->id,
        ]);

        $url = '/jobs/'.$vacancy->slug;
        $this->get($url)->assertInertia(fn (Assert $page) => $page->where('applicationId', null));
        $this->actingAs($user)->get($url)->assertInertia(fn (Assert $page) => $page
            ->where('alreadyApplied', true)
            ->where('applicationId', $application->id));
    }

    public function test_can_view_active_job_detail_page(): void
    {
        $company = CompanyProfile::factory()->create(['company_name' => 'PT Prosera Inklusif']);
        $vacancy = Vacancy::factory()->create([
            'company_profile_id' => $company->id,
            'status' => 'active',
            'title' => 'Customer Care Disabilitas',
            'slug' => 'customer-care-disabilitas',
        ]);

        VacancyAccessibility::factory()->create([
            'vacancy_id' => $vacancy->id,
            'accommodation_type' => 'ramp_access',
            'description' => 'Gedung kantor memiliki ram lantai 1',
        ]);

        $response = $this->get('/jobs/customer-care-disabilitas');
        $response->assertOk();
        $response->assertSee('Customer Care Disabilitas');
        $response->assertSee('PT Prosera Inklusif');
        $response->assertSee('Gedung kantor memiliki ram lantai 1');
    }

    public function test_cannot_view_draft_or_closed_job_detail(): void
    {
        $vacancy = Vacancy::factory()->create([
            'status' => 'draft',
            'slug' => 'closed-draft-job',
        ]);

        $response = $this->get('/jobs/closed-draft-job');
        $response->assertStatus(404);
    }

    public function test_job_detail_hides_raw_profile_cv_filename(): void
    {
        Storage::fake('documents');

        $cvPath = UploadedFile::fake()
            ->create('my-secret-original-cv.pdf', 300, 'application/pdf')
            ->store('cvs/profile', 'documents');

        $pelamar = User::factory()->create([
            'name' => 'Budi Santoso',
            'role' => 'pelamar',
        ]);
        JobSeekerProfile::factory()->create([
            'user_id' => $pelamar->id,
            'cv_path' => $cvPath,
        ]);

        $vacancy = Vacancy::factory()->create([
            'status' => 'active',
            'slug' => 'frontend-developer-prosera',
        ]);

        $response = $this->actingAs($pelamar)->get('/jobs/frontend-developer-prosera');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('jobs/show')
            ->where('profileCv.exists', true)
            ->where('profileCv.name', 'Curriculum Vitae (CV) - Budi Santoso.pdf')
            ->where('profileCv.name', fn (string $name) => ! str_contains($name, basename($cvPath)))
        );
    }
}
