# Command demo Prosera dari laptop

Jalankan MySQL dari Laragon, lalu buka tiga terminal PowerShell di VS Code.

## Terminal 1 untuk Laravel

```powershell
Set-Location 'C:\!project\project_WE\AKSARA'
php artisan config:cache
if ($LASTEXITCODE -eq 0) {
    php artisan serve --host=127.0.0.1 --port=8000 --tries=1 --no-reload
}
```

## Terminal 2 untuk Cloudflare Tunnel

```powershell
cloudflared tunnel --url http://127.0.0.1:8000
```

Salin URL `https://nama-tunnel.trycloudflare.com` yang muncul. Biarkan terminal Laravel dan Cloudflare tetap jalan selama demo.

## Terminal 3 untuk paket dan upload frontend

Isi `PROSERA_BACKEND_URL` dengan URL tunnel yang sedang jalan. Kalau lo mulai tunnel baru, ganti URL di baris itu sebelum menjalankan blok ini.

```powershell
Set-Location 'C:\!project\project_WE\AKSARA'
$env:PROSERA_BACKEND_URL = 'https://fitted-describe-utils-sophisticated.trycloudflare.com'
$env:STANDALONE_FRONTEND_URL = 'https://aksara-akses-karir-ramah-disabilita.vercel.app'
curl.exe --fail --silent --show-error "$($env:PROSERA_BACKEND_URL)/up"
```

Lanjut setelah `/up` berhasil dibuka. Kalau yang berubah cuma URL tunnel, pakai lagi hasil build yang sudah ada.

```powershell
node frontend/prepare-vercel.mjs
if ($LASTEXITCODE -eq 0) {
    npx.cmd vercel deploy --prebuilt --prod
}
```

Kalau kode berubah atau `public/build/manifest.json` belum ada, build ulang sebelum upload.

```powershell
npm.cmd run build:frontend
if ($LASTEXITCODE -eq 0) {
    npx.cmd vercel deploy --prebuilt --prod
}
```

Buka [Prosera di Vercel](https://aksara-akses-karir-ramah-disabilita.vercel.app/) setelah upload berhasil.

Kalau Vercel meminta penautan project, jalankan `npx.cmd vercel link` dan pilih project yang sudah ada bernama `aksara-akses-karir-ramah-disabilitas`.
