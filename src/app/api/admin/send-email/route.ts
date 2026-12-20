import { requestUser } from '@/lib/request-user';
import { NextRequest, NextResponse } from 'next/server';
import { createTransporter, getSmtpConfig, generateContactReplyHtml, parseSmtpError } from '@/lib/mailer';
import { adminDb } from '@/firebase/admin';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: NextRequest) {
  if ((await requestUser(req))?.admin !== true) return NextResponse.json({error:'Forbidden'}, {status:403});
  try {
    const {
      to,
      recipientName,
      subject,
      replyText,
      originalMessage,
      adminName,
      submissionId,
    } = await req.json();

    if (!to || !replyText) {
      return NextResponse.json(
        { success: false, error: 'Recipient email ("to") and reply text are required.' },
        { status: 400 }
      );
    }

    // 1. Fetch SMTP configuration
    const config = await getSmtpConfig();

    if (!config || !config.smtpEnabled || !config.smtpHost || !config.smtpUser || !config.smtpPass) {
      return NextResponse.json({
        success: false,
        skipped: true,
        reason: 'SMTP mailer is not configured or disabled in Admin Settings. Email dispatch skipped.',
      });
    }

    // 2. Prepare transporter and content
    const transporter = createTransporter(config);
    const emailSubject = subject || 'Response to your EngineerMate Inquiry';

    const htmlContent = generateContactReplyHtml({
      recipientName: recipientName || 'Engineer',
      subject: emailSubject,
      replyText,
      originalMessage,
      adminName: adminName || config.smtpSenderName || 'EngineerMate Support',
    });

    const info = await transporter.sendMail({
      from: `"${config.smtpSenderName || 'EngineerMate Support'}" <${config.smtpSenderEmail || config.smtpUser}>`,
      to,
      subject: emailSubject,
      text: `${replyText}\n\n---\nEngineerMate Industrial Engineering Support\nhttps://engineermate.com`,
      html: htmlContent,
    });

    console.log(`[SMTP Mail Dispatched]: messageId=${info.messageId} to=${to} submissionId=${submissionId || 'N/A'}`);

    return NextResponse.json({
      success: true,
      messageId: info.messageId,
      recipient: to,
    });
  } catch (error: any) {
    console.error('[SMTP Send Email Error]:', error);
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
