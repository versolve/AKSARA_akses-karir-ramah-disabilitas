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

function waitForWelcomeHero(app) {
    return new Promise((resolve) => {
        const observer = new MutationObserver(decodeHero);
        const timeout = window.setTimeout(finish, 2500);

        function finish() {
            window.clearTimeout(timeout);
            observer.disconnect();
            resolve();
        }

        function decodeHero() {
            const image = app.querySelector('img[data-welcome-hero]');
            if (!image) return;

            observer.disconnect();
            void image.decode().then(finish, finish);
        }

        observer.observe(app, { childList: true, subtree: true });
        decodeHero();
    });
}

function startLoadingTips(status) {
    const tip = status.querySelector('.startup-tip');
    const control = status.querySelector('.startup-tip-control');
    if (!tip || !control) return;

    const tips = [
        tip.textContent,
        'Cek perkembangan lamaranmu lewat menu Lamaran Saya.',
        'Gunakan Analisis CV untuk mengecek keterbacaan CV sebelum melamar.',
        'Cari label Ramah Disabilitas dan cek fasilitas yang disediakan perusahaan.',
    ];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let tipIndex = 0;
    let timer;

    function rotateTips(rotate) {
        window.clearInterval(timer);
        timer = rotate ? window.setInterval(() => {
            tipIndex = (tipIndex + 1) % tips.length;
            tip.textContent = tips[tipIndex];
        }, 6500) : undefined;
        control.textContent = rotate ? 'Jeda tips' : 'Putar tips';
    }

    function updateMotionPreference() {
        rotateTips(!reduceMotion.matches);
    }

    updateMotionPreference();
    control.hidden = false;
    control.addEventListener('click', () => rotateTips(timer === undefined));
    reduceMotion.addEventListener('change', updateMotionPreference);

    return () => {
        window.clearInterval(timer);
        reduceMotion.removeEventListener('change', updateMotionPreference);
    };
}

async function start() {
    const app = document.getElementById('app');
    const status = document.getElementById('loading-status');
    const stopTips = startLoadingTips(status);

    try {
        const { page, url } = await loadPage(window.location.href);
        window.history.replaceState(window.history.state, '', url);

        const heroUrl = page.component === 'welcome' ? page.props.heroBanner?.image_url : null;
        if (heroUrl) {
            app.inert = true;
            const preload = document.createElement('link');
            preload.rel = 'preload';
            preload.as = 'image';
            preload.href = heroUrl;
            preload.fetchPriority = 'high';
            document.head.append(preload);
        }

        const initialPage = document.createElement('script');
        initialPage.type = 'application/json';
        initialPage.dataset.page = app.id;
        initialPage.textContent = JSON.stringify(page);
        app.before(initialPage);

        await import(app.dataset.entry);
        if (heroUrl) {
            await waitForWelcomeHero(app);
            app.inert = false;
        }

        status.remove();
    } catch (error) {
        console.error('Prosera failed to load.', error);
        status.dataset.state = 'error';
        status.querySelector('[role="status"]').textContent = 'Prosera belum bisa dimuat.';
        const retry = status.querySelector('.startup-retry') ?? status.querySelector('button');
        retry.hidden = false;
        retry.addEventListener('click', () => window.location.reload());
    } finally {
        stopTips?.();
    }
}

if (typeof document !== 'undefined') {
    void start();
}
