import nodemailer from 'nodemailer';

async function sendWithGmail({ to, subject, html, email, clientId, clientSecret, refreshToken }) {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            refresh_token: refreshToken,
            grant_type: 'refresh_token'
        }),
        signal: AbortSignal.timeout(10000)
    });
    if (!tokenResponse.ok) {
        await tokenResponse.body?.cancel();
        console.warn(JSON.stringify({ event: 'gmail_oauth_rejected', status: tokenResponse.status }));
        return false;
    }
    const { access_token: accessToken } = await tokenResponse.json();
    if (typeof accessToken !== 'string' || !accessToken) return false;

    const { message } = await nodemailer.createTransport({
        streamTransport: true, buffer: true, disableFileAccess: true, disableUrlAccess: true
    }).sendMail({ from: { name: 'Campus Connect', address: email }, to, subject, html });

    const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
            Authorization: 'Bearer ' + accessToken,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ raw: message.toString('base64url') }),
        signal: AbortSignal.timeout(10000)
    });
    await response.body?.cancel();
    if (!response.ok) {
        console.warn(JSON.stringify({ event: 'gmail_send_rejected', status: response.status }));
    }
    return response.ok;
}

export async function sendEmail({ to, subject, html }) {
    const {
        RESEND_API_KEY, EMAIL_FROM, EMAIL, EMAILPASSWORD,
        GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN
    } = process.env;

    try {
        if (GMAIL_CLIENT_ID || GMAIL_CLIENT_SECRET || GMAIL_REFRESH_TOKEN) {
            if (!EMAIL || !GMAIL_CLIENT_ID || !GMAIL_CLIENT_SECRET || !GMAIL_REFRESH_TOKEN) {
                console.warn(JSON.stringify({ event: 'gmail_configuration_incomplete' }));
            } else if (await sendWithGmail({
                to, subject, html, email: EMAIL, clientId: GMAIL_CLIENT_ID,
                clientSecret: GMAIL_CLIENT_SECRET, refreshToken: GMAIL_REFRESH_TOKEN
            })) {
                return true;
            }
        } else if (RESEND_API_KEY) {
            if (!EMAIL_FROM) throw new Error('EMAIL_FROM is required for Resend');
            const response = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${RESEND_API_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ from: EMAIL_FROM, to, subject, html }),
                signal: AbortSignal.timeout(10000)
            });
            if (response.ok) {
                await response.body?.cancel();
                return true;
            }

            const error = await response.json().catch(() => null);
            const message = typeof error?.message === 'string' ? error.message : '';
            let reason = 'provider-rejected';
            if (response.status === 401) {
                reason = 'authentication-rejected';
            } else if (response.status === 403 && /testing emails|own email address|resend\.dev/i.test(message)) {
                reason = 'testing-sender-restriction';
            } else if (response.status === 403 && /domain.*not verified|verify.*domain/i.test(message)) {
                reason = 'sender-domain-not-verified';
            } else if (response.status === 403 && /api key/i.test(message)) {
                reason = 'api-key-rejected';
            }
            console.warn(JSON.stringify({ event: 'resend_send_rejected', status: response.status, reason }));
        } else if (EMAIL && EMAILPASSWORD) {
            const transporter = nodemailer.createTransport({
                service: 'gmail',
                auth: { user: EMAIL, pass: EMAILPASSWORD },
                connectionTimeout: 10000,
                greetingTimeout: 10000,
                socketTimeout: 10000
            });
            const { accepted } = await transporter.sendMail({
                from: `"Campus Connect" <${EMAIL}>`,
                to,
                subject,
                html
            });
            if (accepted.length > 0) return true;
        }
    } catch {
        // Provider failures may include credentials or recipient details.
    }

    throw new Error('Unable to send email', { cause: 503 });
}
