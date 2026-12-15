import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

type GoogleCodeClient = {
    initCodeClient: (options: {
        client_id: string;
        scope: string;
        ux_mode: 'popup';
        callback: (response: { code?: string }) => void;
        error_callback: (error: { type: string }) => void;
    }) => { requestCode: () => void };
};

type GoogleWindow = Window & { google?: { accounts?: { oauth2?: GoogleCodeClient } } };
type GoogleRequest =
    | { intent: 'login' }
    | { intent: 'register'; role: 'pelamar' | 'perusahaan'; disability_types: string[] };

const loadError = 'Google belum bisa dimuat. Muat ulang halaman atau lanjutkan dengan email.';
const loginError = 'Akun Google belum bisa diverifikasi. Coba lagi atau lanjutkan dengan email.';
let sdk: Promise<GoogleCodeClient> | undefined;

function loadGoogle(): Promise<GoogleCodeClient> {
    const oauth = (window as GoogleWindow).google?.accounts?.oauth2;
    if (oauth) {
        return Promise.resolve(oauth);
    }

    sdk ??= new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.onload = () => {
            const client = (window as GoogleWindow).google?.accounts?.oauth2;
            if (client) {
                resolve(client);
            } else {
                reject(new Error(loadError));
            }
        };
        script.onerror = () => reject(new Error(loadError));
        document.head.append(script);
    });

    return sdk;
}

export function useGooglePopup(clientId?: string | null) {
    const [oauth, setOauth] = useState<GoogleCodeClient>();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!clientId) {
            return;
        }

        let active = true;
        void loadGoogle().then(
            (client) => { if (active) setOauth(client); },
            () => { if (active) setError(loadError); },
        );

        return () => { active = false; };
    }, [clientId]);

    const start = (data: GoogleRequest): void => {
        if (!clientId || !oauth || pending) {
            return;
        }

        setPending(true);
        setError('');
        const fail = (message: string) => {
            setError(message);
            setPending(false);
        };

        try {
            oauth.initCodeClient({
                client_id: clientId,
                scope: 'openid profile email',
                ux_mode: 'popup',
                callback: ({ code }) => {
                    if (!code) {
                        fail(loginError);
                        return;
                    }

                    router.post('/auth/google/popup', { ...data, code }, {
                        onError: (errors) => setError(errors.google ?? loginError),
                        onHttpException: () => {
                            setError(loginError);
                            return false;
                        },
                        onNetworkError: () => {
                            setError('Koneksi terputus. Coba lagi atau lanjutkan dengan email.');
                            return false;
                        },
                        onFinish: () => setPending(false),
                    });
                },
                error_callback: ({ type }) => fail(type === 'popup_closed'
                    ? 'Jendela Google ditutup. Klik tombol Google untuk mencoba lagi.'
                    : 'Jendela Google gagal dibuka. Izinkan popup atau lanjutkan dengan email.'),
            }).requestCode();
        } catch {
            fail(loginError);
        }
    };

    return { start, disabled: Boolean(clientId && (!oauth || pending)), error };
}
