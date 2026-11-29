<?php

namespace App\Http\Controllers;

use App\Models\Application;
use App\Models\Message;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ApplicationMessageController extends Controller
{
    private function authorizeParty(Request $request, Application $application): void
    {
        $user = $request->user();

        $isApplicant = $application->jobSeekerProfile && $application->jobSeekerProfile->user_id === $user->id;
        $isCompany = $application->vacancy && $application->vacancy->companyProfile && $application->vacancy->companyProfile->user_id === $user->id;
        $isAdmin = $user->isAdmin();

        abort_unless($isApplicant || $isCompany || $isAdmin, 403, 'Anda tidak berhak mengakses percakapan ini.');
    }

    public function inbox(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if ($user->isAdmin()) {
            return redirect()->route('admin.messages.index');
        }

        if ($user->isPelamar()) {
            $seeker = $user->jobSeekerProfile;
            $applicationsQuery = Application::where('job_seeker_profile_id', $seeker?->id ?? 0)
                ->with(['vacancy.companyProfile.user:id,name,role,avatar', 'latestMessage'])
                ->withCount(['messages as unread_messages_count' => function ($q) use ($user) {
                    $q->where('sender_id', '!=', $user->id)->where('is_read', false);
                }]);
        } elseif ($user->isPerusahaan()) {
            $company = $user->companyProfile;
            $applicationsQuery = Application::whereHas('vacancy', fn ($q) => $q->where('company_profile_id', $company?->id ?? 0))
                ->with(['jobSeekerProfile.user:id,name,role,avatar', 'vacancy', 'latestMessage'])
                ->withCount(['messages as unread_messages_count' => function ($q) use ($user) {
                    $q->where('sender_id', '!=', $user->id)->where('is_read', false);
                }]);
        } else {
            $applicationsQuery = Application::with(['jobSeekerProfile.user:id,name,role,avatar', 'vacancy.companyProfile.user:id,name,role,avatar', 'latestMessage']);
        }

        $conversations = $applicationsQuery->latest('updated_at')->get();

        $selectedAppId = $request->input('application_id');
        $activeApplication = null;
        if ($selectedAppId) {
            $activeApplication = $conversations->firstWhere('id', (int) $selectedAppId);
        }
        if (!$activeApplication && $conversations->isNotEmpty()) {
            $activeApplication = $conversations->first();
        }

        $messages = [];
        if ($activeApplication) {
            $messages = $activeApplication->messages()
                ->with(['sender' => fn ($q) => $q->select('id', 'name', 'role', 'avatar')->with('companyProfile:id,user_id,company_name,logo_path')])
                ->oldest()
                ->get();

            // Mark as read for this user
            $activeApplication->messages()
                ->where('sender_id', '!=', $user->id)
                ->where('is_read', false)
                ->update(['is_read' => true]);
        }

        // Load Admin Announcements relevant to this user
        $allAnnouncements = \App\Http\Controllers\Admin\MessageController::loadAnnouncements();
        $userAnnouncements = array_values(array_filter($allAnnouncements, function ($a) use ($user) {
            return $a['target'] === 'all' || $a['target'] === $user->role;
        }));

        // Load Admin Direct Messages for this user
        $allDirect = \App\Http\Controllers\Admin\MessageController::loadDirectMessages();
        $userDirectMessages = array_values(array_filter($allDirect, function ($m) use ($user) {
            return $m['sender_id'] == $user->id || $m['recipient_id'] == $user->id;
        }));

        // Mark direct messages from admin as read for this user
        $updatedAny = false;
        foreach ($allDirect as &$d) {
            if ($d['recipient_id'] == $user->id && empty($d['is_read'])) {
                $d['is_read'] = true;
                $updatedAny = true;
            }
        }
        unset($d);
        if ($updatedAny) {
            \App\Http\Controllers\Admin\MessageController::saveDirectMessages($allDirect);
        }

        // Enrich direct messages and admin contact with current account avatars
        $adminUser = \App\Models\User::where('role', 'admin')
            ->select('id', 'name', 'role', 'avatar')
            ->first();

        $senderIds = array_values(array_unique(array_filter(array_column($userDirectMessages, 'sender_id'))));
        $sendersById = !empty($senderIds)
            ? \App\Models\User::whereIn('id', $senderIds)
                ->with('companyProfile:id,user_id,logo_path')
                ->select('id', 'name', 'role', 'avatar')
                ->get()
                ->keyBy('id')
            : collect();

        $userDirectMessages = array_map(function ($dm) use ($sendersById) {
            $senderUser = $sendersById->get($dm['sender_id'] ?? null);
            $dm['sender_avatar'] = $senderUser?->avatar ?? ($dm['sender_avatar'] ?? null);

            return $dm;
        }, $userDirectMessages);

        return Inertia::render('applications/messages', [
            'conversations' => $conversations,
            'activeApplication' => $activeApplication ? $activeApplication->load(['vacancy.companyProfile.user:id,name,role,avatar', 'jobSeekerProfile.user:id,name,role,avatar']) : null,
            'messages' => $messages,
            'adminAnnouncements' => $userAnnouncements,
            'adminDirectMessages' => $userDirectMessages,
            'adminContact' => $adminUser ? [
                'id' => $adminUser->id,
                'name' => $adminUser->name,
                'avatar' => $adminUser->avatar,
            ] : null,
        ]);
    }

    public function replyAdmin(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $admin = \App\Models\User::where('role', 'admin')->first();
        $adminId = $admin ? $admin->id : 1;

        $allDirect = \App\Http\Controllers\Admin\MessageController::loadDirectMessages();

        $newMessage = [
            'id' => 'dm_' . time() . '_' . \Illuminate\Support\Str::random(6),
            'sender_id' => $user->id,
            'sender_name' => $user->name,
            'sender_role' => $user->role,
            'sender_avatar' => $user->avatar,
            'recipient_id' => $adminId,
            'recipient_name' => $admin ? $admin->name : 'Administrator',
            'subject' => null,
            'body' => $validated['body'],
            'is_read' => false,
            'created_at' => now()->toIso8601String(),
            'time_ago' => 'Baru saja',
        ];

        $allDirect[] = $newMessage;
        \App\Http\Controllers\Admin\MessageController::saveDirectMessages($allDirect);

        return back()->with('status', 'Pesan balasan berhasil dikirim ke Administrator.');
    }

    public function index(Request $request, Application $application)
    {
        $this->authorizeParty($request, $application);

        $messages = $application->messages()
            ->with(['sender' => fn ($q) => $q->select('id', 'name', 'role', 'avatar')->with('companyProfile:id,user_id,company_name,logo_path')])
            ->oldest()
            ->get();

        // Mark messages as read for receiver
        $application->messages()
            ->where('sender_id', '!=', $request->user()->id)
            ->where('is_read', false)
            ->update(['is_read' => true]);

        if ($request->wantsJson()) {
            return response()->json($messages);
        }

        return redirect()->route('messages.inbox', ['application_id' => $application->id]);
    }

    public function store(Request $request, Application $application): RedirectResponse
    {
        $this->authorizeParty($request, $application);

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
        ]);

        $chatMessage = $application->messages()->create([
            'sender_id' => $request->user()->id,
            'body' => $validated['body'],
            'is_read' => false,
        ]);

        // Kirim notifikasi email ke pihak lawan bicara (pelamar atau perusahaan)
        try {
            $sender = $request->user();
            $recipient = null;

            $applicantUser = $application->jobSeekerProfile?->user;
            $companyUser = $application->vacancy?->companyProfile?->user;

            if ($sender->id === $applicantUser?->id) {
                // Jika pengirim adalah pelamar, notifikasi dikirim ke HR/Perusahaan
                $recipient = $companyUser;
            } elseif ($sender->id === $companyUser?->id) {
                // Jika pengirim adalah perusahaan, notifikasi dikirim ke Pelamar
                $recipient = $applicantUser;
            }

            if ($recipient) {
                $recipient->notify(new \App\Notifications\NewChatMessageReceived($application, $chatMessage, $sender));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error("Gagal mengirim notifikasi email pesan baru: " . $e->getMessage());
        }

        return back()->with('status', 'Pesan berhasil dikirim.');
    }
}
