const nodemailer = require('nodemailer');
const env = require('../config/env');

let cachedTransporter = null;

function getTransporter() {
  if (!env.isSmtpConfigured) return null;
  if (cachedTransporter) return cachedTransporter;

  const port = env.SMTP_PORT || 587;
  cachedTransporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });

  return cachedTransporter;
}

async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, reason: 'SMTP_NOT_CONFIGURED' };
  }

  const fromAddress = env.SMTP_FROM || 'no-reply@sparelink.local';
  const info = await transporter.sendMail({
    from: `"SpareLink Support" <${fromAddress}>`,
    to,
    subject: 'SpareLink — Password Reset Request',
    text: `Hello ${name || 'User'},\n\nWe received a request to reset your SpareLink password.\nUse this link within 30 minutes: ${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111827;">
        <h2>SpareLink Password Reset</h2>
        <p>Hello ${name || 'User'},</p>
        <p>We received a request to reset your SpareLink account password. This link is valid for <strong>30 minutes</strong>:</p>
        <p><a href="${resetUrl}" style="display:inline-block;padding:10px 18px;background:#0f172a;color:#ffffff;text-decoration:none;border-radius:6px;">Reset Password</a></p>
        <p>Or copy this URL: <br /><code>${resetUrl}</code></p>
        <p>If you did not request a password reset, please ignore this email.</p>
      </div>
    `,
  });

  return { sent: true, messageId: info.messageId };
}

module.exports = {
  sendPasswordResetEmail,
};
