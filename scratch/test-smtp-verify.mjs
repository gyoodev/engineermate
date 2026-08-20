import nodemailer from 'nodemailer';

console.log('Testing Nodemailer connection logic...');

function testCreateTransporter(config) {
  const host = (config.smtpHost || '').trim();
  const port = Number(config.smtpPort) || 587;
  const secure = config.smtpSecure !== undefined ? Boolean(config.smtpSecure) : (port === 465);
  const user = (config.smtpUser || '').trim();
  const pass = (config.smtpPass || '').trim().replace(/\s+/g, '');

  console.log({
    host,
    port,
    secure,
    user,
    passLength: pass.length,
    sanitizedPassPreview: pass.substring(0, 3) + '****'
  });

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
      minVersion: 'TLSv1.2',
    },
  });
}

const sampleGmailConfig = {
  smtpHost: 'smtp.gmail.com',
  smtpPort: 587,
  smtpSecure: false,
  smtpUser: 'test@gmail.com',
  smtpPass: 'abcd efgh ijkl mnop'
};

const transporter = testCreateTransporter(sampleGmailConfig);
console.log('Transporter initialized successfully:', !!transporter);
