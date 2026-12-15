import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const publishedFiles = ['images', 'legal', 'apple-touch-icon.png', 'favicon.ico', 'favicon.svg', 'favicon1.svg', 'robots.txt'];

const backendPaths = String.raw`^/((?:(?:api|storage|documents|auth/google|\.well-known)(?:/.*)?|up|email/verify/[^/]+/[^/]+|app/ai/cv-template/download|company/verification/document/[^/]+/[^/]+|company/reports/[^/]+/download|admin/(?:reports|reporting|activity-logs)/export)/?)$`;

function readOrigin(value, name) {
    const url = URL.parse(value || '');
    const isLocal = ['localhost', '127.0.0.1'].includes(url?.hostname);

    if (!url || (url.protocol !== 'https:' && !(isLocal && url.protocol === 'http:'))
        || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
        throw new Error(`${name} must be an HTTPS origin, or a local HTTP origin for testing.`);
    }

    return url.origin;
}

export function createVercelConfig(backend, frontend) {
    const backendOrigin = readOrigin(backend, 'PROSERA_BACKEND_URL');
    const frontendOrigin = readOrigin(frontend, 'STANDALONE_FRONTEND_URL');

    if (backendOrigin === frontendOrigin) {
        throw new Error('Use distinct backend and frontend origins.');
    }

    const proxy = {
        src: '^/(.*)$',
        dest: `${backendOrigin}/$1`,
        headers: {
            'cache-control': 'private, no-store',
            'x-vercel-enable-rewrite-caching': '0',
        },
        transforms: [{
            type: 'request.headers',
            op: 'set',
            target: { key: 'x-prosera-frontend-origin' },
            args: frontendOrigin,
        }],
    };

    return {
        version: 3,
        routes: [
            { src: '^/storage/(?:cvs|certifications|company_verifications)(?:/.*)?$', status: 404 },
            { ...proxy, methods: ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] },
            { ...proxy, has: [{ type: 'header', key: 'x-inertia', value: 'true' }] },
            { ...proxy, has: [{ type: 'header', key: 'x-requested-with', value: 'XMLHttpRequest' }] },
            { ...proxy, has: [{ type: 'header', key: 'accept', value: '.*application/(?:json|[^;, ]+\\+json).*' }] },
            { ...proxy, src: backendPaths },
            { handle: 'filesystem' },
            { src: '^/(?:build|images|standalone)(?:/.*)?$', status: 404 },
            { src: '^/.*$', methods: ['GET', 'HEAD'], dest: '/index.html', headers: { 'cache-control': 'no-cache' } },
        ],
    };
}

export async function packageFrontend(root, backend, frontend) {
    const config = createVercelConfig(backend, frontend);
    const publicDir = join(root, 'public');
    const buildDir = join(publicDir, 'build');
    const output = join(root, '.vercel', 'output');
    const staticDir = join(output, 'static');
    const source = join(root, 'frontend');
    const manifest = JSON.parse(await readFile(join(buildDir, 'manifest.json'), 'utf8'));
    const fontsFile = await readFile(join(buildDir, 'fonts-manifest.json'), 'utf8').catch((error) => {
        if (error.code !== 'ENOENT') throw error;
        return '{}';
    });
    const fonts = JSON.parse(fontsFile).style?.file;
    const html = (await readFile(join(source, 'index.html'), 'utf8'))
        .replace('%%ENTRY%%', `/build/${manifest['resources/js/app.tsx'].file}`)
        .replace('%%STYLES%%', `/build/${manifest['resources/css/app.css'].file}`)
        .replace('%%FONTS%%', fonts ? `<link rel="stylesheet" href="/build/${fonts}">` : '');

    await rm(output, { recursive: true, force: true });
    await mkdir(join(staticDir, 'build'), { recursive: true });
    await mkdir(join(staticDir, 'standalone'), { recursive: true });
    await cp(join(buildDir, 'assets'), join(staticDir, 'build', 'assets'), { recursive: true });
    await cp(join(source, 'start.js'), join(staticDir, 'standalone', 'start.js'));
    await Promise.all(publishedFiles.map(async (file) => {
        try {
            await cp(join(publicDir, file), join(staticDir, file), { recursive: true });
        } catch (error) {
            if (error.code !== 'ENOENT') throw error;
        }
    }));
    await writeFile(join(staticDir, 'index.html'), html);
    await writeFile(join(output, 'config.json'), JSON.stringify(config, null, 2) + '\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    await packageFrontend(
        fileURLToPath(new URL('../', import.meta.url)),
        process.env.PROSERA_BACKEND_URL,
        process.env.STANDALONE_FRONTEND_URL,
    );
    console.log('Prebuilt frontend created in .vercel/output');
}
