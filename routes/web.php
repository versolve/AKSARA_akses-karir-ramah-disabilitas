<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return \Inertia\Inertia::render('welcome', [
        'heroBanner' => \App\Models\Banner::activeBackgroundFor(\App\Models\Banner::PLACEMENT_WELCOME_HERO),
        'showcaseBanner' => \App\Models\Banner::activeBackgroundFor(\App\Models\Banner::PLACEMENT_WELCOME_SHOWCASE),
    ]);
})->name('home');

Route::middleware('guest')->group(function () {
    Route::get('/auth/google/redirect', [\App\Http\Controllers\Auth\GoogleAuthController::class, 'redirect'])->name('auth.google.redirect');
    Route::get('/auth/google/callback', [\App\Http\Controllers\Auth\GoogleAuthController::class, 'callback'])->name('auth.google.callback');
    Route::post('/auth/google/popup', [\App\Http\Controllers\Auth\GoogleAuthController::class, 'popup'])
        ->middleware('throttle:12,1')->name('auth.google.popup');
});

Route::get('/jobs', [\App\Http\Controllers\JobListingController::class, 'index'])->name('jobs.index');
Route::get('/jobs/{slug}', [\App\Http\Controllers\JobListingController::class, 'show'])->name('jobs.show');

Route::get('/documents/view', function (Request $request) {
    abort_unless((string) $request->user()->id === $request->query('viewer'), 403);

    return \App\Services\PrivateDocuments::response($request->query('path'), $request->query('fallback'));
})->middleware(['auth', 'signed:relative'])->name('documents.show');

// Role-scoped dashboard routes
Route::prefix('app')
    ->middleware(['auth', 'role:pelamar'])
    ->group(function () {
        Route::get('/dashboard', \App\Http\Controllers\Seeker\DashboardController::class)->name('app.dashboard');
        Route::get('/profile', [App\Http\Controllers\Seeker\ProfileController::class, 'show'])->name('app.profile.show');
        Route::get('/profile/edit', [App\Http\Controllers\Seeker\ProfileController::class, 'edit'])->name('app.profile.edit');
        Route::post('/profile', [App\Http\Controllers\Seeker\ProfileController::class, 'update'])->name('app.profile.update');
        Route::post('/profile/portfolio', [App\Http\Controllers\Seeker\ProfilePortfolioController::class, 'update'])->name('app.profile.portfolio.update');
        Route::post('/profile/cv', [App\Http\Controllers\Seeker\ProfileCvController::class, 'update'])->name('app.profile.cv.update');
        Route::delete('/profile/cv', [App\Http\Controllers\Seeker\ProfileCvController::class, 'destroy'])->name('app.profile.cv.destroy');
        Route::post('/profile/certification/upload', [App\Http\Controllers\Seeker\ProfileController::class, 'uploadCertificateFile'])->name('app.profile.certification.upload');
        Route::get('/accessibility-profile', [App\Http\Controllers\Seeker\AccessibilityProfileController::class, 'edit'])->name('app.accessibility-profile.edit');
        Route::post('/accessibility-profile', [App\Http\Controllers\Seeker\AccessibilityProfileController::class, 'update'])->name('app.accessibility-profile.update');
        Route::get('/applications', [\App\Http\Controllers\Seeker\ApplicationController::class, 'index'])->name('app.applications.index');
        Route::get('/applications/{application}', [\App\Http\Controllers\Seeker\ApplicationController::class, 'show'])->name('app.applications.show');
        Route::post('/vacancies/{vacancy}/apply', [\App\Http\Controllers\Seeker\ApplicationController::class, 'apply'])->name('app.vacancies.apply');
        Route::get('/notifications', [\App\Http\Controllers\Seeker\NotificationController::class, 'index'])->name('app.notifications.index');
        Route::post('/notifications/{id}/read', [\App\Http\Controllers\Seeker\NotificationController::class, 'markAsRead'])->name('app.notifications.read');
        Route::post('/notifications/read-all', [\App\Http\Controllers\Seeker\NotificationController::class, 'markAllAsRead'])->name('app.notifications.readAll');
        Route::delete('/notifications/{id}', [\App\Http\Controllers\Seeker\NotificationController::class, 'destroy'])->name('app.notifications.destroy');
        Route::get('/ai-assistant', [\App\Http\Controllers\Seeker\AiCareerAssistantController::class, 'index'])->name('app.ai-assistant.index');
        Route::post('/ai/match/{vacancy}', [\App\Http\Controllers\Seeker\AiCareerAssistantController::class, 'matchVacancy'])->name('app.ai.match');
        Route::post('/ai/skill-gap', [\App\Http\Controllers\Seeker\AiCareerAssistantController::class, 'skillGap'])->name('app.ai.skill-gap');
        Route::post('/ai/cv-review', [\App\Http\Controllers\Seeker\AiCareerAssistantController::class, 'cvReview'])->name('app.ai.cv-review');
        Route::get('/ai/history', [\App\Http\Controllers\Seeker\AiCareerAssistantController::class, 'listAiHistory']);
        Route::delete('/ai/history/{history}', [\App\Http\Controllers\Seeker\AiCareerAssistantController::class, 'deleteAiHistory']);
        Route::get('/ai/cv-template/download', [\App\Http\Controllers\Seeker\AiCareerAssistantController::class, 'downloadCvTemplate'])->name('app.ai.cv-template.download');

        // Lowongan Favorit / Saved Vacancies
        Route::get('/favorites', [\App\Http\Controllers\Seeker\FavoriteVacancyController::class, 'index'])->name('app.favorites.index');
        Route::post('/favorites/toggle/{vacancy}', [\App\Http\Controllers\Seeker\FavoriteVacancyController::class, 'toggle'])->name('app.favorites.toggle');
        Route::delete('/favorites/{vacancy}', [\App\Http\Controllers\Seeker\FavoriteVacancyController::class, 'destroy'])->name('app.favorites.destroy');
    });

Route::post('/vacancies/{vacancy}/favorite', [\App\Http\Controllers\Seeker\FavoriteVacancyController::class, 'toggle'])
    ->middleware('auth')
    ->name('vacancies.favorite.toggle');

Route::prefix('company')
    ->middleware(['auth', 'role:perusahaan'])
    ->group(function () {
        Route::get('/dashboard', \App\Http\Controllers\Company\DashboardController::class)->name('company.dashboard');
        Route::patch('/quota-settings', [\App\Http\Controllers\Company\DashboardController::class, 'updateQuotaSettings'])->name('company.quota.update');
        Route::get('/profile', [App\Http\Controllers\Company\ProfileController::class, 'edit'])->name('company.profile.edit');
        Route::post('/profile', [App\Http\Controllers\Company\ProfileController::class, 'update'])->name('company.profile.update');
        Route::get('/verification', [\App\Http\Controllers\Company\VerificationController::class, 'show'])->name('company.verification.show');
        Route::post('/verification', [\App\Http\Controllers\Company\VerificationController::class, 'submit'])->name('company.verification.submit');
        Route::resource('vacancies', \App\Http\Controllers\Company\VacancyController::class, [
            'as' => 'company'
        ]);
        Route::patch('/vacancies/{vacancy}/status', [\App\Http\Controllers\Company\VacancyController::class, 'updateStatus'])->name('company.vacancies.updateStatus');
        Route::get('/applications', [\App\Http\Controllers\Company\ApplicationReviewController::class, 'index'])->name('company.applications.index');
        Route::patch('/applications/{application}/status', [\App\Http\Controllers\Company\ApplicationReviewController::class, 'updateStatus'])->name('company.applications.updateStatus');
        Route::post('/applications/{application}/notify', [\App\Http\Controllers\Company\ApplicationReviewController::class, 'sendNotification'])->name('company.applications.notify');
        Route::get('/candidates', [\App\Http\Controllers\Company\CandidateController::class, 'index'])->name('company.candidates.index');
        Route::get('/candidates/{id}', [\App\Http\Controllers\Company\CandidateController::class, 'show'])->name('company.candidates.show');
        Route::post('/candidates/{id}/notes', [\App\Http\Controllers\Company\CandidateController::class, 'updateNotes'])->name('company.candidates.updateNotes');
        Route::patch('/candidates/{id}/status', [\App\Http\Controllers\Company\CandidateController::class, 'updateStatus'])->name('company.candidates.updateStatus');
        Route::get('/bi', [\App\Http\Controllers\Company\BusinessIntelligenceController::class, 'index'])->name('company.bi.index');
        Route::get('/reports', [\App\Http\Controllers\Company\ReportController::class, 'index'])->name('company.reports.index');
        Route::post('/reports', [\App\Http\Controllers\Company\ReportController::class, 'store'])->name('company.reports.store');
        Route::get('/reports/{report}/download', [\App\Http\Controllers\Company\ReportController::class, 'download'])->name('company.reports.download');
        Route::delete('/reports/{report}', [\App\Http\Controllers\Company\ReportController::class, 'destroy'])->name('company.reports.destroy');
        Route::get('/notifications', [\App\Http\Controllers\Company\NotificationController::class, 'index'])->name('company.notifications.index');
        Route::post('/notifications/read-all', [\App\Http\Controllers\Company\NotificationController::class, 'markAllAsRead'])->name('company.notifications.readAll');
        Route::post('/notifications/{id}/read', [\App\Http\Controllers\Company\NotificationController::class, 'markAsRead'])->name('company.notifications.read');
        Route::delete('/notifications/{id}', [\App\Http\Controllers\Company\NotificationController::class, 'destroy'])->name('company.notifications.destroy');
    });

Route::prefix('admin')
    ->middleware(['auth', 'role:admin'])
    ->group(function () {
        Route::get('/dashboard', \App\Http\Controllers\Admin\DashboardController::class)->name('admin.dashboard');
        Route::get('/users', [\App\Http\Controllers\Admin\UserController::class, 'index'])->name('admin.users.index');
        Route::get('/companies/verification', [\App\Http\Controllers\Admin\UserController::class, 'verificationIndex'])->name('admin.companies.verification');
        Route::post('/users/{user}/deactivate', [\App\Http\Controllers\Admin\UserController::class, 'deactivate'])->name('admin.users.deactivate');
        Route::post('/users/{user}/activate', [\App\Http\Controllers\Admin\UserController::class, 'activate'])->name('admin.users.activate');
        Route::delete('/users/{user}', [\App\Http\Controllers\Admin\UserController::class, 'destroy'])->name('admin.users.destroy');
        Route::post('/companies/{company}/verify', [\App\Http\Controllers\Admin\UserController::class, 'toggleCompanyVerification'])->name('admin.companies.verify');
        Route::post('/companies/verification/{verification}/review', [\App\Http\Controllers\Admin\CompanyVerificationReviewController::class, 'review'])->name('admin.companies.verification.review');
        Route::get('/vacancies', [\App\Http\Controllers\Admin\VacancyModerationController::class, 'index'])->name('admin.vacancies.index');
        Route::patch('/vacancies/{vacancy}/status', [\App\Http\Controllers\Admin\VacancyModerationController::class, 'updateStatus'])->name('admin.vacancies.updateStatus');
        Route::delete('/vacancies/{vacancy}', [\App\Http\Controllers\Admin\VacancyModerationController::class, 'destroy'])->name('admin.vacancies.destroy');
        Route::get('/reports', [\App\Http\Controllers\Admin\ReportController::class, 'index'])->name('admin.reports.index');
        Route::get('/reports/export', [\App\Http\Controllers\Admin\ReportController::class, 'export'])->name('admin.reports.export');
        Route::get('/reporting', [\App\Http\Controllers\Admin\ReportController::class, 'reportingIndex'])->name('admin.reporting.index');
        Route::get('/reporting/export', [\App\Http\Controllers\Admin\ReportController::class, 'reportingExport'])->name('admin.reporting.export');
        Route::get('/settings', [\App\Http\Controllers\Admin\SettingController::class, 'index'])->name('admin.settings.index');
        Route::post('/settings', [\App\Http\Controllers\Admin\SettingController::class, 'update'])->name('admin.settings.update');
        Route::post('/settings/backup', [\App\Http\Controllers\Admin\SettingController::class, 'backup'])->name('admin.settings.backup');
        Route::patch('/settings/admin-profile', [\App\Http\Controllers\Admin\SettingController::class, 'updateProfile'])->name('admin.settings.profile');
        Route::put('/settings/admin-password', [\App\Http\Controllers\Admin\SettingController::class, 'updatePassword'])->name('admin.settings.password');
        Route::get('/ai-management', [\App\Http\Controllers\Admin\AiManagementController::class, 'index'])->name('admin.ai.index');
        Route::post('/ai-management', [\App\Http\Controllers\Admin\AiManagementController::class, 'store'])->name('admin.ai.store');
        Route::put('/ai-management/{config}', [\App\Http\Controllers\Admin\AiManagementController::class, 'update'])->name('admin.ai.update');
        Route::delete('/ai-management/{config}', [\App\Http\Controllers\Admin\AiManagementController::class, 'destroy'])->name('admin.ai.destroy');
        Route::post('/ai-management/{config}/toggle-active', [\App\Http\Controllers\Admin\AiManagementController::class, 'toggleActive'])->name('admin.ai.toggleActive');
        Route::post('/ai-management/{config}/primary', [\App\Http\Controllers\Admin\AiManagementController::class, 'setPrimary'])->name('admin.ai.setPrimary');
        Route::post('/ai-management/{config}/reset-stats', [\App\Http\Controllers\Admin\AiManagementController::class, 'resetStats'])->name('admin.ai.resetStats');
        Route::post('/ai-management/test-connection', [\App\Http\Controllers\Admin\AiManagementController::class, 'testConnection'])->name('admin.ai.testConnection');
        Route::post('/ai-management/{config}/test', [\App\Http\Controllers\Admin\AiManagementController::class, 'testConnection'])->name('admin.ai.testSavedConnection');
        Route::post('/ai-management/fetch-models', [\App\Http\Controllers\Admin\AiManagementController::class, 'fetchModels'])->name('admin.ai.fetchModels');
        Route::post('/ai-management/{config}/switch-model', [\App\Http\Controllers\Admin\AiManagementController::class, 'switchModel'])->name('admin.ai.switchModel');
        Route::post('/ai-management/{config}/reveal-key', [\App\Http\Controllers\Admin\AiManagementController::class, 'revealKey'])->name('admin.ai.revealKey');
        Route::delete('/ai-management/logs/clear', [\App\Http\Controllers\Admin\AiManagementController::class, 'clearLogs'])->name('admin.ai.clearLogs');
        Route::post('/ai-management/routing-settings', [\App\Http\Controllers\Admin\AiManagementController::class, 'updateRoutingSettings'])->name('admin.ai.updateRoutingSettings');
        Route::get('/activity-logs', [\App\Http\Controllers\Admin\ActivityLogController::class, 'index'])->name('admin.activityLogs.index');
        Route::get('/activity-logs/export', [\App\Http\Controllers\Admin\ActivityLogController::class, 'exportCsv'])->name('admin.activityLogs.export');
        Route::delete('/activity-logs/prune', [\App\Http\Controllers\Admin\ActivityLogController::class, 'prune'])->name('admin.activityLogs.prune');
        Route::get('/activity-logs/{activityLog}', [\App\Http\Controllers\Admin\ActivityLogController::class, 'show'])->name('admin.activityLogs.show');
        Route::get('/notifications', [\App\Http\Controllers\Admin\NotificationController::class, 'index'])->name('admin.notifications.index');
        Route::post('/notifications/read-all', [\App\Http\Controllers\Admin\NotificationController::class, 'markAllAsRead'])->name('admin.notifications.readAll');
        Route::post('/notifications/{id}/read', [\App\Http\Controllers\Admin\NotificationController::class, 'markAsRead'])->name('admin.notifications.read');
        Route::delete('/notifications/{id}', [\App\Http\Controllers\Admin\NotificationController::class, 'destroy'])->name('admin.notifications.destroy');
        Route::get('/messages', [\App\Http\Controllers\Admin\MessageController::class, 'index'])->name('admin.messages.index');
        Route::post('/messages/direct', [\App\Http\Controllers\Admin\MessageController::class, 'storeDirectMessage'])->name('admin.messages.direct');
        Route::post('/messages/announcement', [\App\Http\Controllers\Admin\MessageController::class, 'storeAnnouncement'])->name('admin.messages.announcement');
        Route::delete('/messages/announcement/{id}', [\App\Http\Controllers\Admin\MessageController::class, 'destroyAnnouncement'])->name('admin.messages.announcement.destroy');
        Route::get('/banners', [\App\Http\Controllers\Admin\BannerController::class, 'index'])->name('admin.banners.index');
        Route::post('/banners', [\App\Http\Controllers\Admin\BannerController::class, 'store'])->name('admin.banners.store');
        Route::put('/banners/{banner}', [\App\Http\Controllers\Admin\BannerController::class, 'update'])->name('admin.banners.update');
        Route::post('/banners/{banner}/toggle', [\App\Http\Controllers\Admin\BannerController::class, 'toggle'])->name('admin.banners.toggle');
        Route::post('/banners/reorder', [\App\Http\Controllers\Admin\BannerController::class, 'reorder'])->name('admin.banners.reorder');
        Route::delete('/banners/{banner}', [\App\Http\Controllers\Admin\BannerController::class, 'destroy'])->name('admin.banners.destroy');

        // Email Automations & Layout Settings
        Route::get('/email-automations', [\App\Http\Controllers\Admin\EmailAutomationController::class, 'index'])->name('admin.emailAutomations.index');
        Route::post('/email-automations/{automation}/toggle', [\App\Http\Controllers\Admin\EmailAutomationController::class, 'toggle'])->name('admin.emailAutomations.toggle');
        Route::put('/email-automations/{automation}', [\App\Http\Controllers\Admin\EmailAutomationController::class, 'update'])->name('admin.emailAutomations.update');
        Route::post('/email-automations/{automation}/preview', [\App\Http\Controllers\Admin\EmailAutomationController::class, 'preview'])->name('admin.emailAutomations.preview');
        Route::post('/email-automations/{automation}/test', [\App\Http\Controllers\Admin\EmailAutomationController::class, 'sendTest'])->name('admin.emailAutomations.test');
        Route::post('/email-automations/settings/header-footer', [\App\Http\Controllers\Admin\EmailAutomationController::class, 'updateHeaderFooter'])->name('admin.emailAutomations.updateHeaderFooter');
        Route::post('/email-automations/settings/reset', [\App\Http\Controllers\Admin\EmailAutomationController::class, 'resetHeaderFooter'])->name('admin.emailAutomations.reset');
    });

Route::get('/dashboard', fn (Request $request) => redirect($request->user()->getDashboardRoute()))
    ->middleware(['auth'])
    ->name('dashboard');

Route::middleware(['auth'])->group(function () {
    Route::post('/email/verify-code', [\App\Http\Controllers\Auth\EmailVerificationCodeController::class, 'verify'])->name('verification.verify-code');
    Route::post('/email/resend-code', [\App\Http\Controllers\Auth\EmailVerificationCodeController::class, 'resend'])->name('verification.resend-code');

    Route::post('/profile/avatar', [\App\Http\Controllers\ProfileAvatarController::class, 'update'])->name('profile.avatar.update');
    Route::delete('/profile/avatar', [\App\Http\Controllers\ProfileAvatarController::class, 'destroy'])->name('profile.avatar.destroy');
    Route::get('/messages', [\App\Http\Controllers\ApplicationMessageController::class, 'inbox'])->name('messages.inbox');
    Route::post('/messages/reply-admin', [\App\Http\Controllers\ApplicationMessageController::class, 'replyAdmin'])->name('messages.replyAdmin');
    Route::get('/applications/{application}/messages', [\App\Http\Controllers\ApplicationMessageController::class, 'index'])->name('applications.messages.index');
    Route::post('/applications/{application}/messages', [\App\Http\Controllers\ApplicationMessageController::class, 'store'])->name('applications.messages.store');
    Route::get('/company/verification/document/{verification}/{field}', [\App\Http\Controllers\Company\VerificationDocumentController::class, 'viewDocument'])->name('verification.document.view');
});

Route::post('/two-factor-challenge/resend', function (\Illuminate\Http\Request $request) {
    if (! $request->session()->has('login.id')) {
        return redirect()->route('login');
    }

    $user = \App\Models\User::find($request->session()->get('login.id'));
    if ($user) {
        $user->sendTwoFactorEmailCode();
    }

    return back()->with('status', 'Kode verifikasi 2 langkah baru telah dikirimkan ke email Anda.');
})->middleware(['throttle:5,1'])->name('two-factor.resend-email');

require __DIR__.'/settings.php';
