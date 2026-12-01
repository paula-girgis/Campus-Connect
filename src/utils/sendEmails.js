import nodemailer from 'nodemailer';

export async function sendEmail({ to, subject, html }) {
    const { RESEND_API_KEY, EMAIL_FROM, EMAIL, EMAILPASSWORD } = process.env;

    try {
        if (RESEND_API_KEY) {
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
            await response.body?.cancel();
            if (response.ok) return true;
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
