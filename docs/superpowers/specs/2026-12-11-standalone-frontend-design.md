# Standalone Frontend

## Goal

Deploy the existing Prosera interface as a static frontend on Vercel and run Laravel and MySQL on ArenHost. The frontend owns the HTML entry point and serves its compiled assets. It loads page data, runs forms, and uses Laravel sessions through requests on the frontend origin.

## Approaches

- Build a static HTML entry point around the current React pages and reuse Laravel's Inertia JSON responses. This is the implementation choice. It gives the frontend a separate deployment while retaining routes, forms, validation, role checks, and the existing theme.
- Introduce a second set of Laravel JSON endpoints and replace the Inertia client router. This would replace navigation and form contracts throughout the existing application and would require migrating the features that depend on them.

## Request flow

- Vercel serves the shell on document navigation. The shell requests the current path and query as an Inertia page, handles an auth redirect, and mounts the existing React entry.
- Vercel proxies Inertia and JSON requests, form submissions, OAuth, backend downloads, and uploaded files to Laravel. The proxy uses a configured frontend URL for redirects, signed links, and cookies. Application responses must bypass edge caching.
- Laravel handles authentication, CSRF, role checks, and all database reads and writes. A bootstrap request can start without an Inertia asset version. Ordinary Inertia requests still use the version returned by Laravel.
- The existing Laravel-rendered entry remains available when accessing the backend directly.

## Build and verification

- Build the standalone artifact with PHP 8.3+, Composer, and Node 22 using the existing Vite and Wayfinder pipeline. Deploy the prebuilt artifact from the active feature branch.
- Publish only the shell, compiled frontend assets, and intentionally public images and icons. Uploaded files stay on the backend.
- Verify first loads, deep links, redirect and session behavior, validation, role restrictions, and file routes. Build assets locally and verify both the standalone and Laravel entry points.
