export async function loadPage(href, fetchPage = fetch) {
    const current = new URL(href);

    if (current.pathname === '/index.html') {
        current.pathname = '/';
    }

    const response = await fetchPage(current.pathname + current.search, {
        cache: 'no-store',
        mode: 'same-origin',
        headers: {
            Accept: 'text/html, application/xhtml+xml',
            'X-Inertia': 'true',
            'X-Prosera-Bootstrap': '1',
        },
    });
    const url = new URL(response.url);

    if (url.origin !== current.origin || response.headers.get('X-Inertia') !== 'true') {
        throw new Error('Laravel did not return an Inertia page for this origin.');
    }

    if (url.pathname === current.pathname && url.search === current.search) {
        url.hash = current.hash;
    }

    const page = await response.json();

    if (typeof page?.component !== 'string' || !page.props || typeof page.props !== 'object') {
        throw new Error('The Inertia page response was incomplete.');
    }

    return { page, url };
}

async function start() {
    const app = document.getElementById('app');
    const status = document.getElementById('loading-status');

    try {
        const { page, url } = await loadPage(window.location.href);
        window.history.replaceState(window.history.state, '', url);

        const initialPage = document.createElement('script');
        initialPage.type = 'application/json';
        initialPage.dataset.page = app.id;
        initialPage.textContent = JSON.stringify(page);
        app.before(initialPage);

        await import(app.dataset.entry);
        status.remove();
    } catch (error) {
        console.error('Prosera failed to load.', error);
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.textContent = 'Coba lagi';
        retry.className = 'mt-4 underline';
        retry.addEventListener('click', () => window.location.reload());
        status.replaceChildren('Prosera belum bisa dimuat. ', retry);
    }
}

if (typeof document !== 'undefined') {
    void start();
}
