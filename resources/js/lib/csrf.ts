export function csrfHeaders(): Record<string, string> {
    const cookie = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/)?.[1];

    if (cookie) {
        try {
            return { 'X-XSRF-TOKEN': decodeURIComponent(cookie) };
        } catch {
            // Fall back to Blade's token when the browser cookie cannot be decoded.
        }
    }

    const token = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content;

    return token ? { 'X-CSRF-TOKEN': token } : {};
}
