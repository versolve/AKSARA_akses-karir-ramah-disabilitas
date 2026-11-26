<?php

namespace Tests\Feature\Admin;

use App\Models\EmailAutomation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class EmailAutomationPreviewTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_render_preview_for_every_email_automation_without_errors(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $automations = EmailAutomation::orderBy('id')->get();

        $this->assertGreaterThanOrEqual(11, $automations->count());

        foreach ($automations as $automation) {
            $response = $this->actingAs($admin)
                ->postJson("/admin/email-automations/{$automation->id}/preview");

            $response->assertOk()
                ->assertJson([
                    'success' => true,
                ]);

            $html = $response->json('html');
            $this->assertIsString($html, "Preview HTML missing for {$automation->key}");
            $this->assertNotEmpty(trim($html), "Preview HTML empty for {$automation->key}");
            $this->assertStringContainsString('<!DOCTYPE html>', $html, "Invalid HTML document for {$automation->key}");
            $this->assertStringNotContainsString('Undefined variable', $html, "Template error found in {$automation->key}");
        }
    }

    public function test_admin_can_send_test_email_for_every_email_automation(): void
    {
        Mail::fake();
        $admin = User::factory()->create(['role' => 'admin']);
        $automations = EmailAutomation::orderBy('id')->get();

        foreach ($automations as $automation) {
            $response = $this->actingAs($admin)
                ->post("/admin/email-automations/{$automation->id}/test", [
                    'test_email' => 'tester@example.com',
                ]);

            $response->assertRedirect();
            $this->assertNull(session('error'), "Send test failed for {$automation->key}: " . (string) session('error'));
            $response->assertSessionHas('status');
        }
    }
}
