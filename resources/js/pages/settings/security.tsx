import SecurityController from '@/actions/App/Http/Controllers/Settings/SecurityController';
import InputError from '@/components/input-error';
import type { Props as ManagePasskeysProps } from '@/components/manage-passkeys';
import ManagePasskeys from '@/components/manage-passkeys';
import type { Props as ManageTwoFactorProps } from '@/components/manage-two-factor';
import ManageTwoFactor from '@/components/manage-two-factor';
import PasswordInput from '@/components/password-input';
import { UnsavedChangesGuard } from '@/components/unsaved-changes-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { edit } from '@/routes/security';
import type { Auth } from '@/types';
import { Form, Head, usePage } from '@inertiajs/react';
import { Check, Info, Lock, X } from 'lucide-react';
import { useRef, useState } from 'react';

type Props = {
    passwordRules: string;
    minimumPasswordLength?: number;
} & ManagePasskeysProps &
    ManageTwoFactorProps;

export default function Security(props: Props) {
    const page = usePage();
    const auth = page.props.auth as Auth | undefined;
    const hasPassword = Boolean(auth?.user?.has_password ?? true);
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const minimumPasswordLength = props.minimumPasswordLength ?? 8;
    const hasMinimumLength = [...password].length >= minimumPasswordLength;
    const passwordsMatch = password === confirmation;
    const PasswordLengthIcon = hasMinimumLength ? Check : X;

    return (
        <div className="space-y-6">
            <Head title="Keamanan & Sandi - Pengaturan Prosera" />

            {/* Kartu Perbarui / Buat Kata Sandi */}
            <div className="space-y-6 rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#071336]">
                <div className="border-b border-[#F1F5F9] pb-4 dark:border-white/10">
                    <h2 className="text-base font-bold text-[#102B4B] sm:text-lg dark:text-white">
                        {hasPassword ? 'Perbarui Kata Sandi' : 'Buat Kata Sandi Akun'}
                    </h2>
                    <p className="mt-1 text-xs text-[#64748B] sm:text-sm dark:text-slate-400">
                        {hasPassword
                            ? 'Anda bisa menggabungkan beberapa kata yang mudah diingat untuk membuat kata sandi sendiri.'
                            : 'Akun Anda terdaftar menggunakan Google sehingga belum memiliki kata sandi. Buat kata sandi agar Anda juga bisa masuk dengan email atau melakukan konfirmasi keamanan.'}
                    </p>
                </div>

                {!hasPassword && (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-[#1D4ED8] dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300">
                        <Info className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>
                            Anda tidak perlu memasukkan kata sandi lama. Cukup isi kata sandi baru di bawah ini untuk mengaktifkannya pada akun Anda.
                        </span>
                    </div>
                )}

                <Form
                    {...SecurityController.update.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    resetOnSuccess
                    onSuccess={() => {
                        setPassword('');
                        setConfirmation('');
                    }}
                    onError={(errors) => {
                        if (errors.password) {
                            passwordInput.current?.focus();
                        }

                        if (errors.current_password) {
                            currentPasswordInput.current?.focus();
                        }
                    }}
                    className="space-y-5"
                >
                    {({ errors, processing, isDirty, clearErrors }) => (
                        <>
                            <UnsavedChangesGuard isDirty={isDirty} isSubmitting={processing} />
                            <input
                                type="text"
                                name="username"
                                autoComplete="username"
                                value={auth?.user?.email ?? ''}
                                readOnly
                                hidden
                            />
                            {/* Kata Sandi Saat Ini (hanya jika akun sudah memiliki password) */}
                            {hasPassword && (
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="current_password"
                                        className="text-xs font-bold text-[#102B4B] dark:text-white"
                                    >
                                        Kata Sandi Saat Ini
                                    </Label>
                                    <PasswordInput
                                        id="current_password"
                                        ref={currentPasswordInput}
                                        name="current_password"
                                        autoComplete="current-password"
                                        required
                                        placeholder="Masukkan kata sandi saat ini"
                                        className="h-11 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#102B4B] transition placeholder:text-slate-400 focus:border-[#123B5D] focus:bg-white focus:ring-2 focus:ring-[#123B5D]/20 sm:text-sm dark:border-white/10 dark:bg-[#0B1736] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-[#38BDF8] dark:focus:bg-[#0B1736]"
                                    />
                                    <InputError
                                        className="text-xs text-rose-600 dark:text-rose-400"
                                        message={errors.current_password}
                                    />
                                </div>
                            )}

                            {/* Kata Sandi Baru */}
                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="password"
                                    className="text-xs font-bold text-[#102B4B] dark:text-white"
                                >
                                    Kata Sandi Baru
                                </Label>
                                <PasswordInput
                                    id="password"
                                    ref={passwordInput}
                                    name="password"
                                    autoComplete="new-password"
                                    placeholder={`Minimal ${minimumPasswordLength} karakter`}
                                    required
                                    value={password}
                                    onChange={(event) => {
                                        setPassword(event.target.value);
                                        clearErrors('password', 'password_confirmation');
                                    }}
                                    aria-describedby="settings-password-requirements settings-password-error"
                                    aria-invalid={Boolean(errors.password)}
                                    passwordrules={props.passwordRules}
                                    className="h-11 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#102B4B] transition placeholder:text-slate-400 focus:border-[#123B5D] focus:bg-white focus:ring-2 focus:ring-[#123B5D]/20 sm:text-sm dark:border-white/10 dark:bg-[#0B1736] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-[#38BDF8] dark:focus:bg-[#0B1736]"
                                />
                                <div id="settings-password-error" aria-live="polite">
                                    <InputError
                                        className="text-xs text-rose-600 dark:text-rose-400"
                                        message={errors.password}
                                    />
                                </div>
                                <ul id="settings-password-requirements" className="text-xs">
                                    <li className={`flex items-center gap-1.5 ${hasMinimumLength ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
                                        <PasswordLengthIcon className="size-3.5 shrink-0" aria-hidden="true" />
                                        <span>
                                            <span className="sr-only">{hasMinimumLength ? 'Terpenuhi: ' : 'Belum terpenuhi: '}</span>
                                            Minimal {minimumPasswordLength} karakter
                                        </span>
                                    </li>
                                </ul>
                            </div>

                            {/* Konfirmasi Kata Sandi Baru */}
                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="password_confirmation"
                                    className="text-xs font-bold text-[#102B4B] dark:text-white"
                                >
                                    Konfirmasi Kata Sandi Baru
                                </Label>
                                <PasswordInput
                                    id="password_confirmation"
                                    name="password_confirmation"
                                    autoComplete="new-password"
                                    placeholder="Ulangi kata sandi baru"
                                    required
                                    value={confirmation}
                                    onChange={(event) => {
                                        setConfirmation(event.target.value);
                                        clearErrors('password_confirmation');
                                    }}
                                    aria-describedby="settings-password-confirmation-error"
                                    aria-invalid={Boolean((confirmation && !passwordsMatch) || errors.password_confirmation)}
                                    passwordrules={props.passwordRules}
                                    className="h-11 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#102B4B] transition placeholder:text-slate-400 focus:border-[#123B5D] focus:bg-white focus:ring-2 focus:ring-[#123B5D]/20 sm:text-sm dark:border-white/10 dark:bg-[#0B1736] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-[#38BDF8] dark:focus:bg-[#0B1736]"
                                />
                                <div id="settings-password-confirmation-error" aria-live="polite">
                                    <InputError
                                        className="text-xs text-rose-600 dark:text-rose-400"
                                        message={confirmation && !passwordsMatch ? 'Konfirmasi password tidak cocok.' : errors.password_confirmation}
                                    />
                                </div>
                            </div>

                            {/* Tombol Simpan */}
                            <div className="flex items-center justify-end pt-2">
                                <Button
                                    type="submit"
                                    disabled={processing || !hasMinimumLength || !passwordsMatch}
                                    data-test="update-password-button"
                                    className="flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-cta px-6 py-2.5 text-xs font-bold text-white shadow-sm transition disabled:opacity-50 sm:text-sm"
                                >
                                    <Lock className="h-4 w-4" />
                                    <span>
                                        {processing
                                            ? 'Menyimpan...'
                                            : hasPassword
                                              ? 'Perbarui Kata Sandi'
                                              : 'Buat Kata Sandi'}
                                    </span>
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>

            {/* Two-Factor Authentication */}
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#071336]">
                <ManageTwoFactor
                    canManageTwoFactor={props.canManageTwoFactor}
                    requiresConfirmation={props.requiresConfirmation}
                    twoFactorEnabled={props.twoFactorEnabled}
                />
            </div>

            {/* Passkeys */}
            {props.canManagePasskeys && (
                <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#071336]">
                    <ManagePasskeys
                        canManagePasskeys={props.canManagePasskeys}
                        passkeys={props.passkeys}
                    />
                </div>
            )}
        </div>
    );
}

Security.layout = {
    breadcrumbs: [
        {
            title: 'Keamanan Akun',
            href: edit(),
        },
    ],
};
