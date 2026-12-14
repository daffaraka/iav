<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $subjectLine ?? 'Notifikasi Sistem Avicenna' }}</title>
</head>
<body style="margin:0; padding:0; background-color:#f8fafc; font-family:'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#1e293b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc; padding:32px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px; background-color:#ffffff; border-radius:16px; border:1px solid #e2e8f0; overflow:hidden; box-shadow:0 4px 20px rgba(15, 23, 42, 0.05);">
                    {{-- Header --}}
                    <tr>
                        <td style="background-color:#0f172a; padding:24px 32px; border-bottom:4px solid #14b8a6;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td>
                                        <span style="display:inline-block; background-color:#14b8a6; color:#ffffff; font-weight:700; font-size:14px; width:28px; height:28px; line-height:28px; text-align:center; border-radius:8px; vertical-align:middle;">A</span>
                                        <span style="color:#ffffff; font-weight:700; font-size:16px; margin-left:10px; vertical-align:middle;">Avicenna School System</span>
                                    </td>
                                    <td align="right">
                                        <span style="display:inline-block; background-color:#1e293b; color:#5eead4; font-size:11px; font-weight:600; padding:4px 10px; border-radius:999px; letter-spacing:0.5px; text-transform:uppercase;">
                                            {{ $categoryLabel ?? 'Notifikasi' }}
                                        </span>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    {{-- Body --}}
                    <tr>
                        <td style="padding:32px;">
                            <p style="margin:0 0 8px 0; font-size:14px; color:#64748b;">
                                Halo <strong style="color:#0f172a;">{{ $recipientName ?? 'Rekan' }}</strong>,
                            </p>
                            <h1 style="margin:0 0 12px 0; font-size:20px; font-weight:700; color:#0f172a; line-height:1.35;">
                                {{ $title }}
                            </h1>
                            <p style="margin:0 0 24px 0; font-size:15px; color:#334155; line-height:1.6;">
                                {{ $messageBody }}
                            </p>

                            @if (!empty($details))
                                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px 0; border-collapse:collapse; border:1px solid #e2e8f0; border-radius:10px; overflow:hidden;">
                                    @foreach ($details as $label => $value)
                                        <tr>
                                            <td style="padding:10px 14px; background-color:#f8fafc; border-bottom:1px solid #e2e8f0; font-size:13px; font-weight:600; color:#475569; width:36%;">
                                                {{ $label }}
                                            </td>
                                            <td style="padding:10px 14px; background-color:#ffffff; border-bottom:1px solid #e2e8f0; font-size:13px; color:#0f172a;">
                                                {{ $value }}
                                            </td>
                                        </tr>
                                    @endforeach
                                </table>
                            @endif

                            @if (!empty($actionUrl))
                                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 8px 0;">
                                    <tr>
                                        <td style="border-radius:10px; background-color:#0d9488;">
                                            <a href="{{ $actionUrl }}" target="_blank" style="display:inline-block; padding:12px 24px; font-size:14px; font-weight:600; color:#ffffff; text-decoration:none; border-radius:10px;">
                                                {{ $actionText ?? 'Buka di Portal IAV' }}
                                            </a>
                                        </td>
                                    </tr>
                                </table>
                            @endif
                        </td>
                    </tr>

                    {{-- Footer --}}
                    <tr>
                        <td style="padding:20px 32px; background-color:#f8fafc; border-top:1px solid #e2e8f0; font-size:12px; color:#64748b; line-height:1.5;">
                            <p style="margin:0 0 6px 0;">
                                Email ini dikirim secara otomatis oleh <strong>Portal Internal Avicenna (IAV)</strong>.
                            </p>
                            <p style="margin:0;">
                                Anda dapat mengatur preferensi notifikasi email kapan saja melalui menu
                                <a href="{{ url('/notifications?tab=preferences') }}" style="color:#0d9488; text-decoration:underline;">Pengaturan Notifikasi</a>.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
