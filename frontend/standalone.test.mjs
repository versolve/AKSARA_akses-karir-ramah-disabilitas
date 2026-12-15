import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { csrfHeaders } from '../resources/js/lib/csrf.ts';
import { createVercelConfig, packageFrontend } from './prepare-vercel.mjs';
import { loadPage } from './start.js';

const backend = 'https://backend.example.test';
const frontend = 'https://frontend.example.test';

test('CSRF headers use the latest session cookie and fall back to the Blade token', (context) => {
    const document = {
        cookie: 'appearance=dark; XSRF-TOKEN=first%3D',
        querySelector: () => ({ content: 'blade-token' }),
    };
    globalThis.document = document;
    context.after(() => delete globalThis.document);

    assert.deepEqual(csrfHeaders(), { 'X-XSRF-TOKEN': 'first=' });
    document.cookie = 'XSRF-TOKEN=rotated%3D';
    assert.deepEqual(csrfHeaders(), { 'X-XSRF-TOKEN': 'rotated=' });
    document.cookie = 'XSRF-TOKEN=%GG';
    assert.deepEqual(csrfHeaders(), { 'X-CSRF-TOKEN': 'blade-token' });
    document.cookie = '';
    document.querySelector = () => null;
    assert.deepEqual(csrfHeaders(), {});
});

test('page navigation and backend traffic use different destinations', () => {
    const { version, routes } = createVercelConfig(backend, frontend);
    assert.equal(version, 3);

    function routeFor(path, method = 'GET', headers = {}) {
        return routes.find((route) =>
            route.src && new RegExp(route.src).test(path)
            && (!route.methods || route.methods.includes(method))
            && (!route.has || route.has.every(({ key, value }) =>
                new RegExp(`^(?:${value})$`, 'i').test(headers[key] ?? ''))));
    }

    assert.equal(routeFor('/company/dashboard').dest, '/index.html');
    for (const [path, method, headers] of [
        ['/', 'GET', { 'x-inertia': 'true' }],
        ['/app/ai/history', 'GET', { accept: 'application/json' }],
        ['/login', 'POST', {}],
        ['/app/profile/cv', 'POST', {}],
        ['/auth/google/callback', 'GET', {}],
        ['/storage/branding/logo.png', 'GET', {}],
        ['/documents/view', 'GET', {}],
        ['/company/reports/8/download', 'GET', {}],
    ]) {
        const route = routeFor(path, method, headers);
        assert.equal(route.dest, `${backend}/$1`, path);
        assert.equal(route.dest.replace('$1', path.match(new RegExp(route.src))[1]), backend + path);
        assert.equal(route.headers['x-vercel-enable-rewrite-caching'], '0');
        assert.ok(route.transforms.some((transform) =>
            transform.target.key === 'x-prosera-frontend-origin' && transform.args === frontend));
    }
    assert.equal(routeFor('/storage/cvs/private.pdf').status, 404);
    assert.equal(routeFor('/storage/certifications/private.png').status, 404);
});

test('bootstrap follows the same-origin login redirect and accepts Inertia error pages', async () => {
    const page = { component: 'auth/login', props: {} };
    const login = await loadPage(`${frontend}/app/dashboard?tab=profile`, async (url, options) => {
        assert.equal(url, '/app/dashboard?tab=profile');
        assert.equal(options.headers['X-Inertia'], 'true');
        assert.equal(options.headers['X-Prosera-Bootstrap'], '1');
        return {
            url: `${frontend}/login`,
            headers: new Headers({ 'X-Inertia': 'true' }),
            json: async () => page,
        };
    });
    assert.equal(login.url.pathname, '/login');
    assert.deepEqual(login.page, page);

    const forbidden = await loadPage(`${frontend}/admin/dashboard`, async () => ({
        url: `${frontend}/admin/dashboard`,
        status: 403,
        headers: new Headers({ 'X-Inertia': 'true' }),
        json: async () => ({ component: 'errors/error', props: { status: 403 } }),
    }));
    assert.equal(forbidden.page.props.status, 403);

    await assert.rejects(loadPage(`${frontend}/`, async () => ({
        url: `${backend}/`,
        headers: new Headers({ 'X-Inertia': 'true' }),
    })));
});

test('artifact exposes known public assets and omits uploads and PHP', async (context) => {
    const root = await mkdtemp(join(tmpdir(), 'prosera-artifact-'));
    context.after(() => rm(root, { recursive: true, force: true }));
    await mkdir(join(root, 'public', 'build', 'assets'), { recursive: true });
    await mkdir(join(root, 'public', 'images'));
    await mkdir(join(root, 'public', 'storage'));
    await mkdir(join(root, 'frontend'));
    await cp(new URL('./index.html', import.meta.url), join(root, 'frontend', 'index.html'));
    await cp(new URL('./start.js', import.meta.url), join(root, 'frontend', 'start.js'));
    await cp(new URL('../public/legal/', import.meta.url), join(root, 'public', 'legal'), { recursive: true });
    await writeFile(join(root, 'public', 'build', 'manifest.json'), JSON.stringify({
        'resources/js/app.tsx': { file: 'assets/app.js' },
        'resources/css/app.css': { file: 'assets/app.css' },
    }));
    await writeFile(join(root, 'public', 'build', 'assets', 'app.js'), '');
    await writeFile(join(root, 'public', 'build', 'assets', 'app.css'), '');
    await writeFile(join(root, 'public', 'index.php'), '<?php');
    await writeFile(join(root, 'public', 'storage', 'cv.pdf'), 'test');

    await packageFrontend(root, backend, frontend);

    const output = join(root, '.vercel', 'output', 'static');
    assert.deepEqual((await readdir(output)).sort(), ['build', 'images', 'index.html', 'legal', 'standalone']);
    assert.match(await readFile(join(output, 'legal', 'privacy-policy.html'), 'utf8'), /<h1>Kebijakan Privasi<\/h1>/);
    assert.match(await readFile(join(output, 'legal', 'terms-of-service.html'), 'utf8'), /<h1>Syarat dan Ketentuan<\/h1>/);
    assert.match(await readFile(join(output, 'index.html'), 'utf8'), /data-entry="\/build\/assets\/app\.js"/);
    assert.match(await readFile(join(output, 'index.html'), 'utf8'), /href="\/build\/assets\/app\.css"/);
});
