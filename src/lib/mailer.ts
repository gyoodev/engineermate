import nodemailer from 'nodemailer';
import { adminDb } from '@/firebase/admin';

export interface SmtpConfig {
  smtpHost?: string;
  smtpPort?: number;
  smtpSecure?: boolean;
  smtpUser?: string;
  smtpPass?: string;
  smtpSenderName?: string;
  smtpSenderEmail?: string;
  smtpEnabled?: boolean;
}

export async function getSmtpConfig(): Promise<SmtpConfig | null> {
  try {
    if (!adminDb) return null;
    const settingsDoc = await adminDb.collection('app_settings').doc('general').get();
    if (!settingsDoc.exists) return null;
    const data = settingsDoc.data();
    if (!data) return null;

    return {
      smtpHost: data.smtpHost || process.env.SMTP_HOST || '',
      smtpPort: Number(data.smtpPort) || Number(process.env.SMTP_PORT) || 587,
      smtpSecure: data.smtpSecure !== undefined ? Boolean(data.smtpSecure) : process.env.SMTP_SECURE === 'true',
      smtpUser: data.smtpUser || process.env.SMTP_USER || '',
      smtpPass: data.smtpPass || process.env.SMTP_PASS || '',
      smtpSenderName: data.smtpSenderName || process.env.SMTP_SENDER_NAME || 'EngineerMate Support',
      smtpSenderEmail: data.smtpSenderEmail || process.env.SMTP_SENDER_EMAIL || data.smtpUser || 'support@engineermate.com',
      smtpEnabled: data.smtpEnabled !== undefined ? Boolean(data.smtpEnabled) : true,
    };
  } catch (error) {
    console.error('[Mailer] Failed to load SMTP config from Firestore:', error);
    return null;
  }
}

export function createTransporter(config: SmtpConfig) {
  const host = (config.smtpHost || '').trim();
  const port = Number(config.smtpPort) || 587;
  const secure = config.smtpSecure ?? (port === 465);
  const user = (config.smtpUser || '').trim();
  // Strip any accidental spaces, quotes, or dashes from app passwords
  const pass = (config.smtpPass || '').trim().replace(/[\s\-"]/g, '');

  if (!host || !user || !pass) {
    throw new Error('SMTP credentials incomplete. Host, username, and password are required.');
  }

  // If using Gmail, use Nodemailer's built-in 'service: gmail' which handles all TLS/Port/Auth nuances automatically
  const isGmail = host.toLowerCase().includes('gmail') || user.toLowerCase().endsWith('@gmail.com') || user.toLowerCase().endsWith('@googlemail.com');

  if (isGmail) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user,
        pass,
      },
    });
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });
}

export function parseSmtpError(error: any): string {
  const msg = error?.message || String(error);

  if (msg.includes('535') || msg.includes('5.7.8') || msg.includes('BadCredentials') || msg.includes('Username and Password not accepted')) {
    return 'Gmail / Google Authentication Failed (535 5.7.8): Google requires a 16-character App Password (not your standard Google account password). Go to https://myaccount.google.com/apppasswords with 2-Step Verification enabled, create an App Password named "EngineerMate", and paste the 16-character code into the SMTP Password field.';
  }

  if (msg.includes('ECONNREFUSED') || msg.includes('ETIMEDOUT')) {
    return `Connection to ${error.address || 'SMTP server'} timed out or was refused. Please verify your SMTP Host and Port (use Port 587 for TLS or Port 465 for SSL).`;
  }

  return msg;
}

export function generateContactReplyHtml({
  recipientName,
  subject,
  replyText,
  originalMessage,
  adminName,
}: {
  recipientName: string;
  subject: string;
  replyText: string;
  originalMessage?: string;
  adminName?: string;
}) {
  const formattedReply = replyText.replace(/\n/g, '<br />');
  const formattedOriginal = originalMessage ? originalMessage.replace(/\n/g, '<br />') : null;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #0b1329;
      color: #e2e8f0;
      margin: 0;
      padding: 24px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #111e38;
      border: 1px solid #1e3a66;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.4);
    }
    .header {
      background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
      padding: 24px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      color: #ffffff;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.5px;
    }
    .header p {
      margin: 4px 0 0 0;
      color: #bae6fd;
      font-size: 12px;
    }
    .content {
      padding: 28px 24px;
    }
    .greeting {
      font-size: 15px;
      font-weight: 600;
      color: #f8fafc;
      margin-bottom: 16px;
    }
    .reply-body {
      font-size: 14px;
      line-height: 1.65;
      color: #cbd5e1;
      background-color: #162646;
      border-left: 4px solid #38bdf8;
      padding: 16px 20px;
      border-radius: 8px;
      margin-bottom: 24px;
    }
    .original-quote {
      font-size: 12px;
      color: #94a3b8;
      background-color: #0e172a;
      border: 1px solid #1e293b;
      border-radius: 8px;
      padding: 12px 16px;
      margin-bottom: 24px;
    }
    .original-quote strong {
      color: #cbd5e1;
    }
    .footer {
      background-color: #0b1329;
      padding: 20px 24px;
      border-top: 1px solid #1e293b;
      text-align: center;
      font-size: 11px;
      color: #64748b;
    }
    .footer a {
      color: #38bdf8;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>EngineerMate</h1>
      <p>Industrial Engineering Platform & Diagnostic Desk</p>
    </div>
    <div class="content">
      <div class="greeting">Hello ${recipientName || 'Engineer'},</div>
      <div class="reply-body">
        ${formattedReply}
      </div>

      ${
        formattedOriginal
          ? `
      <div class="original-quote">
        <strong>Your Original Inquiry:</strong><br />
        <span style="font-style: italic;">${formattedOriginal}</span>
      </div>
      `
          : ''
      }

      <p style="font-size: 12px; color: #94a3b8; margin: 0;">
        Best regards,<br />
        <strong style="color: #f1f5f9;">${adminName || 'EngineerMate Engineering Support'}</strong>
      </p>
    </div>
    <div class="footer">
      <p style="margin: 0 0 6px 0;">This email was sent in response to your inquiry submitted on EngineerMate.</p>
      <p style="margin: 0;">&copy; ${new Date().getFullYear()} EngineerMate. All rights reserved. &bull; <a href="https://engineermate.com">engineermate.com</a></p>
    </div>
  </div>
</body>
</html>
  `;
}
