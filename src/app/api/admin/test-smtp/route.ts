import { requestAdmin } from '@/lib/request-user';
import { NextRequest, NextResponse } from 'next/server';
import { createTransporter, getSmtpConfig, SmtpConfig, parseSmtpError } from '@/lib/mailer';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: NextRequest) {
  let user;
  try {
    user = await requestAdmin(req, true);
  } catch (error) {
    const projectMismatch =
      error instanceof Error &&
      /incorrect "(aud|iss)" claim/i.test(error.message);
    return NextResponse.json(
      {
        error: projectMismatch
          ? 'Firebase project mismatch. The browser and server Firebase projects must be identical.'
          : 'Firebase session verification failed. Check project and Admin permissions.',
      },
      { status: 503 },
    );
  }
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  try {
    const body = await req.json().catch(() => ({}));
    const { testEmail, configOverride } = body;

    // Load configuration from DB or override from request
    const dbConfig = await getSmtpConfig();
    const config: SmtpConfig = {
      ...(dbConfig || {}),
      ...(configOverride || {}),
    };

    if (!config.smtpHost || !config.smtpUser || !config.smtpPass) {
      return NextResponse.json(
        {
          success: false,
          error: 'Incomplete SMTP credentials. Please provide Host, Username/Email, and Password.',
        },
        { status: 400 }
      );
    }

    const transporter = createTransporter(config);

    // 1. Verify connection
    await transporter.verify();

    // 2. If test email target is provided, send a verification email
    const recipient = testEmail || config.smtpSenderEmail || config.smtpUser;
    if (recipient) {
      await transporter.sendMail({
        from: `"${config.smtpSenderName || 'EngineerMate Support'}" <${config.smtpSenderEmail || config.smtpUser}>`,
        to: recipient,
        subject: 'EngineerMate SMTP Test Connection Successful',
        text: `Hello,\n\nThis is a test email confirming that your EngineerMate SMTP mailer configuration is operating correctly.\n\nHost: ${config.smtpHost}\nPort: ${config.smtpPort}\nTimestamp: ${new Date().toISOString()}\n\nBest regards,\nEngineerMate Command Center`,
        html: `
          <div style="font-family: sans-serif; background-color: #0b1329; color: #f8fafc; padding: 24px; border-radius: 12px;">
            <h2 style="color: #38bdf8; margin-top: 0;">EngineerMate SMTP Test Connection</h2>
            <p style="color: #94a3b8;">This test email confirms that your outgoing SMTP mail server configuration is fully operational.</p>
            <div style="background-color: #111e38; border: 1px solid #1e3a66; padding: 12px 16px; border-radius: 8px; font-family: monospace; font-size: 13px; color: #34d399;">
              &check; Authentication & TLS Handshake Verified<br />
              &check; Host: ${config.smtpHost}:${config.smtpPort}<br />
              &check; Sender: ${config.smtpSenderName} &lt;${config.smtpSenderEmail || config.smtpUser}&gt;
            </div>
            <p style="font-size: 12px; color: #64748b; margin-top: 16px;">Sent automatically from the EngineerMate Administrator Settings page.</p>
          </div>
        `,
      });
    }

    return NextResponse.json({
      success: true,
      message: `SMTP connection established and verified successfully. Test message dispatched to ${recipient}.`,
    });
  } catch (error: any) {
    console.error('[SMTP Test Error]:', error);
    const parsedError = parseSmtpError(error);
    return NextResponse.json(
      {
        success: false,
        error: parsedError,
      },
      { status: 500 }
    );
  }
}
