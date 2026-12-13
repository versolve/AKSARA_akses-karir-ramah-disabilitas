<?php

namespace App\Http\Controllers\Seeker;

use App\Http\Controllers\Controller;
use App\Services\PrivateDocuments;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ProfileCvController extends Controller
{
    public function update(Request $request): RedirectResponse
    {
        $request->validate([
            'cv' => ['required', 'file', 'mimes:pdf,doc,docx', 'max:5120'],
        ]);

        $profile = $request->user()->jobSeekerProfile()->firstOrCreate([
            'user_id' => $request->user()->id,
        ]);

        $oldPath = $profile->cv_path;
        $profile->update([
            'cv_path' => PrivateDocuments::store($request->file('cv'), 'cvs/profile'),
        ]);

        if ($oldPath) {
            PrivateDocuments::delete($oldPath);
        }

        $profile->calculateCompleteness();

        return back()->with('status', 'CV berhasil diperbarui.');
    }

    public function destroy(Request $request): RedirectResponse
    {
        $profile = $request->user()->jobSeekerProfile;

        if ($profile?->cv_path) {
            PrivateDocuments::delete($profile->cv_path);
        }

        $profile?->update(['cv_path' => null]);
        $profile?->calculateCompleteness();

        return back()->with('status', 'CV berhasil dihapus.');
    }
}
