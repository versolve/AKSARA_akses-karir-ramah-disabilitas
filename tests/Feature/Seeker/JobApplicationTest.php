<?php

namespace Tests\Feature\Seeker;

use App\Models\Application;
use App\Models\JobSeekerProfile;
use App\Models\User;
use App\Models\Vacancy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class JobApplicationTest extends TestCase
{
    use RefreshDatabase;

    public function test_pelamar_can_apply_to_active_vacancy_with_cv(): void
    {
        Storage::fake('documents');
        Storage::fake('public');

        $user = User::factory()->create(['role' => 'pelamar']);
        $seeker = JobSeekerProfile::factory()->create(['user_id' => $user->id]);
        $vacancy = Vacancy::factory()->create(['status' => 'active']);

        $cvFile = UploadedFile::fake()->create('curriculum-vitae.pdf', 500, 'application/pdf');

        $response = $this->actingAs($user)->post('/app/vacancies/' . $vacancy->id . '/apply', [
            'cover_letter' => 'Saya tertarik melamar posisi ini.',
            'cv' => $cvFile,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('applications', [
            'vacancy_id' => $vacancy->id,
            'job_seeker_profile_id' => $seeker->id,
            'status' => 'submitted',
        ]);

        $application = Application::first();
        Storage::disk('documents')->assertExists($application->cv_path);
        Storage::disk('public')->assertMissing($application->cv_path);
    }

    public function test_cannot_apply_twice_to_same_vacancy(): void
    {
        Storage::fake('public');

        $user = User::factory()->create(['role' => 'pelamar']);
        $seeker = JobSeekerProfile::factory()->create(['user_id' => $user->id]);
        $vacancy = Vacancy::factory()->create(['status' => 'active']);

        Application::factory()->create([
            'vacancy_id' => $vacancy->id,
            'job_seeker_profile_id' => $seeker->id,
        ]);

        $cvFile = UploadedFile::fake()->create('cv.pdf', 300, 'application/pdf');

        $response = $this->actingAs($user)->post('/app/vacancies/' . $vacancy->id . '/apply', [
            'cover_letter' => 'Melamar lagi.',
            'cv' => $cvFile,
        ]);

        $response->assertInvalid(['vacancy' => 'Anda sudah pernah melamar lowongan ini.']);
    }

    public function test_cannot_apply_to_closed_vacancy(): void
    {
        Storage::fake('public');

        $user = User::factory()->create(['role' => 'pelamar']);
        JobSeekerProfile::factory()->create(['user_id' => $user->id]);
        $vacancy = Vacancy::factory()->create(['status' => 'closed']);

        $cvFile = UploadedFile::fake()->create('cv.pdf', 300, 'application/pdf');

        $response = $this->actingAs($user)->post('/app/vacancies/' . $vacancy->id . '/apply', [
            'cv' => $cvFile,
        ]);

        $response->assertStatus(400);
    }

    public function test_invalid_cv_file_extension_rejected(): void
    {
        Storage::fake('public');

        $user = User::factory()->create(['role' => 'pelamar']);
        JobSeekerProfile::factory()->create(['user_id' => $user->id]);
        $vacancy = Vacancy::factory()->create(['status' => 'active']);

        $invalidFile = UploadedFile::fake()->create('script.exe', 500);

        $response = $this->actingAs($user)->post('/app/vacancies/' . $vacancy->id . '/apply', [
            'cv' => $invalidFile,
        ]);

        $response->assertInvalid('cv');
    }

    public function test_pelamar_can_apply_using_saved_profile_cv(): void
    {
        Storage::fake('documents');
        Storage::fake('public');

        $profileCvPath = UploadedFile::fake()
            ->create('cv-profil.pdf', 400, 'application/pdf')
            ->store('cvs/profile', 'public');

        $user = User::factory()->create(['role' => 'pelamar']);
        $seeker = JobSeekerProfile::factory()->create([
            'user_id' => $user->id,
            'cv_path' => $profileCvPath,
        ]);
        $vacancy = Vacancy::factory()->create(['status' => 'active']);

        $response = $this->actingAs($user)->post('/app/vacancies/' . $vacancy->id . '/apply', [
            'cv_source' => 'profile',
        ]);

        $response->assertRedirect();
        $application = Application::firstOrFail();
        $this->assertSame($seeker->id, $application->job_seeker_profile_id);
        $this->assertNotSame($profileCvPath, $application->cv_path);
        $this->assertNull($application->cover_letter);
        Storage::disk('documents')->assertExists($application->cv_path);
    }

    public function test_apply_using_profile_cv_fails_when_profile_has_no_cv(): void
    {
        Storage::fake('public');

        $user = User::factory()->create(['role' => 'pelamar']);
        JobSeekerProfile::factory()->create([
            'user_id' => $user->id,
            'cv_path' => null,
        ]);
        $vacancy = Vacancy::factory()->create(['status' => 'active']);

        $response = $this->actingAs($user)->post('/app/vacancies/' . $vacancy->id . '/apply', [
            'cv_source' => 'profile',
        ]);

        $response->assertInvalid('cv');
        $this->assertDatabaseCount('applications', 0);
    }
}
