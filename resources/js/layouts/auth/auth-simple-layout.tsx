import { Link } from '@inertiajs/react';
import AppLogo from '@/components/app-logo';
import { AccessibilityToolbar } from '@/components/accessibility/AccessibilityToolbar';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="flex min-h-svh flex-col items-center justify-center bg-[#F4F5F7] p-6 md:p-10 font-sans text-[#111827] selection:bg-[#1D4ED8]/20 selection:text-[#1E3A8A] dark:bg-[#0A0F1A] dark:text-[#F9FAFB]">
            <a
                href="#auth-form"
                className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-[#1D4ED8] focus:p-3 focus:text-sm focus:font-bold focus:text-white"
            >
                Lewati ke formulir
            </a>

            <div className="w-full max-w-md">
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col items-center gap-4 text-center">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2"
                            aria-label="Kembali ke beranda Prosera"
                        >
                            <AppLogo />
                        </Link>

                        <div className="space-y-1">
                            <h1 className="text-xl font-bold tracking-tight text-[#111827] dark:text-white">{title}</h1>
                            {description && (
                                <p className="text-sm text-[#4B5563] dark:text-slate-300">
                                    {description}
                                </p>
                            )}
                        </div>
                    </div>

                    <div id="auth-form" className="rounded-2xl border border-[#D1D5DB] bg-white p-6 sm:p-8 shadow-sm dark:border-[#2B3750] dark:bg-[#131B2E]">
                        {children}
                    </div>
                </div>
            </div>

            {/* Global Floating Accessibility Toolbar */}
            <AccessibilityToolbar />
        </div>
    );
}
