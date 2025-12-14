import nodemailer from 'nodemailer';

let transporter = null;
let loggedMissingConfig = false;

function getTransporter() {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === 'true';
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const allowSelfSigned = process.env.SMTP_ALLOW_SELF_SIGNED === 'true';

  if (host && user && pass) {
    transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      tls: allowSelfSigned
        ? {
            // For development / self-signed SMTP only. Do NOT enable in production.
            rejectUnauthorized: false,
          }
        : undefined,
    });
    return transporter;
  }

  if (!loggedMissingConfig) {
    console.log(
      'Email transport not configured; set SMTP_HOST/SMTP_USER/SMTP_PASS to enable email reminders.'
    );
    loggedMissingConfig = true;
  }

  return null;
}

export async function sendReminderEmail(userDoc) {
  const t = getTransporter();
  if (!t) return;
  if (!userDoc.email) return;

  const from = process.env.EMAIL_FROM || 'no-reply@habit-tracker';

  const mailOptions = {
    from,
    to: userDoc.email,
    subject: 'Daily habit reminder',
    text: 'Time to log your habits for today in Habit Tracker.',
    html: '<p>Time to log your habits for today in <strong>Habit Tracker</strong>.</p>',
  };

  await t.sendMail(mailOptions);
}
