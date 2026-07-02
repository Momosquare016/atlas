import nodemailer from 'nodemailer';
import { getSettings } from './storeService';

export async function sendNotificationEmail(
  subject: string,
  body: string
): Promise<boolean> {
  const settings = getSettings();
  const { email } = settings;

  if (!email.enabled || !email.user || !email.pass || !email.to) {
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: email.smtpHost,
      port: email.smtpPort,
      secure: email.smtpPort === 465,
      auth: {
        user: email.user,
        pass: email.pass,
      },
    });

    await transporter.sendMail({
      from: `Atlas HUD <${email.user}>`,
      to: email.to,
      subject: `[Atlas] ${subject}`,
      text: body,
      html: `<div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2 style="color: #00f0ff;">Atlas HUD Notification</h2>
        <p>${body}</p>
        <hr style="border: 1px solid #eee;" />
        <small style="color: #888;">Sent by Atlas HUD</small>
      </div>`,
    });

    return true;
  } catch (err) {
    console.error('Failed to send email:', err);
    return false;
  }
}
