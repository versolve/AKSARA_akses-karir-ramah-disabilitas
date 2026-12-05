<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $emailSubject }} - {{ $companyName }} via Prosera</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: #F4F5F7;
            margin: 0;
            padding: 24px;
            color: #111827;
            -webkit-text-size-adjust: 100%;
        }
        .container {
            max-width: 560px;
            margin: 0 auto;
            background-color: #FFFFFF;
            border-radius: 16px;
            overflow: hidden;
            border: 1px solid #E5E7EB;
            box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06);
        }
        .header {
            background: linear-gradient(135deg, #0F172A 0%, #1D4ED8 100%);
            padding: 28px 24px;
            text-align: center;
        }
        .logo-text {
            color: #FFFFFF;
            font-size: 24px;
            font-weight: 800;
            letter-spacing: -0.5px;
            margin: 0;
        }
        .logo-sub {
            color: #BFDBFE;
            font-size: 13px;
            font-weight: 600;
            margin-top: 6px;
        }
        .content {
            padding: 28px;
        }
        h2 {
            font-size: 18px;
            font-weight: 700;
            color: #111827;
            margin: 0 0 12px 0;
        }
        p {
            font-size: 14px;
            line-height: 1.65;
            color: #374151;
            margin: 0 0 16px 0;
        }
        .context-badge {
            display: inline-block;
            background-color: #EFF6FF;
            color: #1D4ED8;
            border: 1px solid #BFDBFE;
            border-radius: 9999px;
            padding: 5px 12px;
            font-size: 12px;
            font-weight: 700;
            margin-bottom: 16px;
        }
        .message-box {
            background-color: #F8FAFC;
            border-left: 4px solid #1D4ED8;
            border-radius: 8px;
            padding: 16px 18px;
            margin: 16px 0 22px 0;
            font-size: 14px;
            line-height: 1.65;
            color: #1F2937;
        }
        .cta-wrap {
            text-align: center;
            margin: 24px 0 8px 0;
        }
        .cta-btn {
            display: inline-block;
            background-color: #1D4ED8;
            color: #FFFFFF !important;
            text-decoration: none;
            font-size: 13px;
            font-weight: 700;
            padding: 12px 24px;
            border-radius: 10px;
        }
        .footer {
            background-color: #F9FAFB;
            border-top: 1px solid #E5E7EB;
            padding: 18px 24px;
            text-align: center;
            font-size: 12px;
            color: #6B7280;
            line-height: 1.5;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <p class="logo-text">Prosera</p>
            <p class="logo-sub">Pesan Resmi Atas Nama {{ $companyName }}</p>
        </div>

        <div class="content">
            <div class="context-badge">
                {{ $vacancyTitle }} · {{ $companyName }}
            </div>

            <h2>Halo, {{ $candidateName }}</h2>
            <p>
                Tim rekrutmen <strong>{{ $companyName }}</strong> mengirimkan pesan berikut kepada Anda melalui sistem email resmi Prosera:
            </p>

            <div class="message-box">
                {!! nl2br(e($messageBody)) !!}
            </div>

            <div class="cta-wrap">
                <a href="{{ $applicationUrl }}" class="cta-btn">
                    Lihat Status Lamaran di Prosera
                </a>
            </div>
        </div>

        <div class="footer">
            Email ini dikirim melalui <strong>Prosera (Profesi Setara)</strong> atas nama <strong>{{ $companyName }}</strong>.<br>
            Anda dapat membalas email ini secara langsung atau melanjutkan percakapan di menu Pesan Prosera.
        </div>
    </div>
</body>
</html>
