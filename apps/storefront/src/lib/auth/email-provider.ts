/**
 * External Email / OTP Provider Abstraction
 *
 * Mirrors sms-provider.ts to deliver verification OTPs to the user's
 * registered email address across all OTP flows (login, register, profile, checkout)
 * with zero mandatory external dependencies.
 */
import net from 'node:net';
import tls from 'node:tls';
import { isValidEmail } from '@ecom/types';
import type { EmailSendResult, OtpType } from '@ecom/types';

export interface IEmailProvider {
  name: string;
  sendOtp(email: string, otp: string, otpType: OtpType): Promise<EmailSendResult>;
}

const OTP_TYPE_COPY: Record<OtpType, { subjectLabel: string; actionText: string }> = {
  login: {
    subjectLabel: 'Sign In Verification Code',
    actionText: 'signing in to your Ateevra account',
  },
  register: {
    subjectLabel: 'Account Registration Verification Code',
    actionText: 'completing your Ateevra account registration',
  },
  profile: {
    subjectLabel: 'Profile Update Verification Code',
    actionText: 'updating your Ateevra account profile details',
  },
  checkout: {
    subjectLabel: 'Checkout Verification Code',
    actionText: 'verifying your Ateevra checkout session',
  },
};

export interface RenderedOtpEmail {
  subject: string;
  text: string;
  html: string;
}

/**
 * Render consistent, branded plain-text and HTML OTP email bodies per OtpType.
 */
export function buildOtpEmailContent(otp: string, otpType: OtpType): RenderedOtpEmail {
  const copy = OTP_TYPE_COPY[otpType] || OTP_TYPE_COPY.login;
  const siteName = process.env.NEXT_PUBLIC_SITE_NAME || 'Ateevra';
  const safeOtp = otp.replace(/[^\d]/g, '').slice(0, 8);

  const subject = `${safeOtp} is your ${siteName} ${copy.subjectLabel}`;
  const text = [
    `Hello,`,
    ``,
    `Your 6-digit verification code for ${copy.actionText} is: ${safeOtp}`,
    ``,
    `This OTP is valid for 5 minutes. Do not share this code with anyone.`,
    ``,
    `If you did not request this code, you can safely ignore this email.`,
    ``,
    `- ${siteName} Security Team`,
  ].join('\n');

  const html = `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;background-color:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111827;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:10px;padding:28px;">
    <div style="font-size:18px;font-weight:800;letter-spacing:0.06em;color:#7a1c2e;margin-bottom:16px;">${siteName.toUpperCase()}</div>
    <h1 style="font-size:18px;font-weight:700;margin:0 0 10px 0;color:#111827;">${copy.subjectLabel}</h1>
    <p style="font-size:14px;line-height:1.5;color:#4b5563;margin:0 0 20px 0;">
      Use the 6-digit verification code below for ${copy.actionText}:
    </p>
    <div style="background:#f3f4f6;border:1px dashed #d1d5db;border-radius:8px;padding:16px;text-align:center;margin-bottom:20px;">
      <span style="font-size:30px;font-weight:800;letter-spacing:0.28em;color:#111827;">${safeOtp}</span>
    </div>
    <p style="font-size:13px;line-height:1.5;color:#6b7280;margin:0 0 8px 0;">
      This code is valid for <strong>5 minutes</strong>. For your security, never share this OTP with anyone.
    </p>
    <p style="font-size:12px;color:#9ca3af;margin:16px 0 0 0;">
      If you did not request this code, please ignore this email.
    </p>
  </div>
</body>
</html>`.trim();

  return { subject, text, html };
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]/g, '').trim();
}

/**
 * Shared HTTP POST transport helper with an 8-second timeout used by HTTP email APIs.
 */
async function postEmailApi(params: {
  provider: string;
  url: string;
  headers: Record<string, string>;
  payload: Record<string, any>;
  extractId?: (json: any) => string | undefined;
}): Promise<EmailSendResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(params.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...params.headers,
      },
      body: JSON.stringify(params.payload),
      signal: controller.signal,
    });

    if (!res.ok) {
      let errDetail = '';
      try {
        const errText = await res.text();
        if (errText) {
          try {
            const parsed = JSON.parse(errText);
            errDetail = parsed?.message || parsed?.error || errText;
          } catch {
            errDetail = errText;
          }
        }
      } catch {}
      return {
        success: false,
        error: errDetail
          ? `${params.provider} returned HTTP ${res.status}: ${errDetail}`
          : `${params.provider} returned HTTP ${res.status}`,
        provider: params.provider,
      };
    }

    let messageId: string | undefined;
    try {
      const text = await res.text();
      if (text) {
        const json = JSON.parse(text);
        messageId = params.extractId ? params.extractId(json) : json?.id || json?.messageId;
      }
    } catch {
      // Some APIs return 202 empty body (e.g. SendGrid)
    }

    return {
      success: true,
      messageId: messageId || `${params.provider}-${Date.now()}`,
      provider: params.provider,
    };
  } catch (err: any) {
    const isTimeout = err?.name === 'AbortError';
    return {
      success: false,
      error: isTimeout
        ? `${params.provider} request timed out`
        : err?.message || `${params.provider} network error`,
      provider: params.provider,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export class MockEmailProvider implements IEmailProvider {
  name = 'mock';

  async sendOtp(email: string, otp: string, otpType: OtpType): Promise<EmailSendResult> {
    if (!isValidEmail(email)) {
      return { success: false, error: 'INVALID_EMAIL', provider: 'mock' };
    }
    const cleanEmail = sanitizeHeaderValue(email).toLowerCase();
    console.log(
      `[MockEmailProvider] Simulated Email OTP sent to ${cleanEmail}: OTP is ${otp} (${otpType})`
    );
    return {
      success: true,
      messageId: `mock-email-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      provider: 'mock',
    };
  }
}

export class ResendEmailProvider implements IEmailProvider {
  name = 'resend';
  private apiKey: string;
  private fromEmail: string;

  constructor(apiKey: string, fromEmail: string) {
    this.apiKey = apiKey;
    this.fromEmail = fromEmail;
  }

  async sendOtp(email: string, otp: string, otpType: OtpType): Promise<EmailSendResult> {
    if (!this.apiKey || !this.fromEmail) {
      return { success: false, error: 'Resend email credentials incomplete', provider: 'resend' };
    }
    if (!isValidEmail(email)) {
      return { success: false, error: 'INVALID_EMAIL', provider: 'resend' };
    }

    const content = buildOtpEmailContent(otp, otpType);
    return postEmailApi({
      provider: 'resend',
      url: 'https://api.resend.com/emails',
      headers: { Authorization: `Bearer ${this.apiKey}` },
      payload: {
        from: sanitizeHeaderValue(this.fromEmail),
        to: [sanitizeHeaderValue(email).toLowerCase()],
        subject: content.subject,
        text: content.text,
        html: content.html,
      },
      extractId: (json) => json?.id,
    });
  }
}

export class SendGridEmailProvider implements IEmailProvider {
  name = 'sendgrid';
  private apiKey: string;
  private fromEmail: string;

  constructor(apiKey: string, fromEmail: string) {
    this.apiKey = apiKey;
    this.fromEmail = fromEmail;
  }

  async sendOtp(email: string, otp: string, otpType: OtpType): Promise<EmailSendResult> {
    if (!this.apiKey || !this.fromEmail) {
      return { success: false, error: 'SendGrid email credentials incomplete', provider: 'sendgrid' };
    }
    if (!isValidEmail(email)) {
      return { success: false, error: 'INVALID_EMAIL', provider: 'sendgrid' };
    }

    const content = buildOtpEmailContent(otp, otpType);
    return postEmailApi({
      provider: 'sendgrid',
      url: 'https://api.sendgrid.com/v3/mail/send',
      headers: { Authorization: `Bearer ${this.apiKey}` },
      payload: {
        personalizations: [{ to: [{ email: sanitizeHeaderValue(email).toLowerCase() }] }],
        from: { email: sanitizeHeaderValue(this.fromEmail) },
        subject: content.subject,
        content: [
          { type: 'text/plain', value: content.text },
          { type: 'text/html', value: content.html },
        ],
      },
    });
  }
}

export class BrevoEmailProvider implements IEmailProvider {
  name = 'brevo';
  private apiKey: string;
  private fromEmail: string;

  constructor(apiKey: string, fromEmail: string) {
    this.apiKey = apiKey;
    this.fromEmail = fromEmail;
  }

  async sendOtp(email: string, otp: string, otpType: OtpType): Promise<EmailSendResult> {
    if (!this.apiKey || !this.fromEmail) {
      return { success: false, error: 'Brevo email credentials incomplete', provider: 'brevo' };
    }
    if (!isValidEmail(email)) {
      return { success: false, error: 'INVALID_EMAIL', provider: 'brevo' };
    }

    const content = buildOtpEmailContent(otp, otpType);
    return postEmailApi({
      provider: 'brevo',
      url: 'https://api.brevo.com/v3/smtp/email',
      headers: { 'api-key': this.apiKey },
      payload: {
        sender: { email: sanitizeHeaderValue(this.fromEmail), name: 'Ateevra' },
        to: [{ email: sanitizeHeaderValue(email).toLowerCase() }],
        subject: content.subject,
        textContent: content.text,
        htmlContent: content.html,
      },
      extractId: (json) => json?.messageId,
    });
  }
}

export interface SmtpConfig {
  host: string;
  port: number;
  secure?: boolean;
  user?: string;
  pass?: string;
  fromEmail: string;
}

/**
 * Lightweight native-Node SMTP client supporting plain local SMTP, STARTTLS (587),
 * and implicit TLS (465) without third-party runtime dependencies.
 */
export class SmtpEmailProvider implements IEmailProvider {
  name = 'smtp';
  private cfg: SmtpConfig;

  constructor(cfg: SmtpConfig) {
    this.cfg = cfg;
  }

  async sendOtp(email: string, otp: string, otpType: OtpType): Promise<EmailSendResult> {
    if (!this.cfg.host || !this.cfg.fromEmail) {
      return { success: false, error: 'SMTP host or sender address not configured', provider: 'smtp' };
    }
    if (!isValidEmail(email)) {
      return { success: false, error: 'INVALID_EMAIL', provider: 'smtp' };
    }

    const cleanTo = sanitizeHeaderValue(email).toLowerCase();
    const cleanFrom = sanitizeHeaderValue(this.cfg.fromEmail);
    const content = buildOtpEmailContent(otp, otpType);
    const boundary = `ateevra_otp_${Date.now()}`;
    const rawMessage = [
      `From: ${cleanFrom}`,
      `To: ${cleanTo}`,
      `Subject: ${sanitizeHeaderValue(content.subject)}`,
      `MIME-Version: 1.0`,
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      ``,
      `--${boundary}`,
      `Content-Type: text/plain; charset="utf-8"`,
      ``,
      content.text,
      ``,
      `--${boundary}`,
      `Content-Type: text/html; charset="utf-8"`,
      ``,
      content.html,
      ``,
      `--${boundary}--`,
      ``,
    ]
      .join('\r\n')
      // RFC 5321 dot-stuffing for lines beginning with '.'
      .replace(/\r\n\./g, '\r\n..');

    return new Promise((resolve) => {
      let settled = false;
      let socket: net.Socket | tls.TLSSocket | null = null;
      const done = (result: EmailSendResult) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        try {
          socket?.destroy();
        } catch {}
        resolve(result);
      };

      const timeoutId = setTimeout(() => {
        done({ success: false, error: 'SMTP request timed out', provider: 'smtp' });
      }, 8000);

      const readResponse = (sock: net.Socket | tls.TLSSocket): Promise<{ code: number; lines: string }> =>
        new Promise((resResp, rejResp) => {
          let buffer = '';
          const onData = (chunk: Buffer) => {
            buffer += chunk.toString('utf8');
            const lines = buffer.split('\r\n');
            for (let i = 0; i < lines.length - 1; i++) {
              const line = lines[i];
              // Multi-line SMTP responses continue with '-', final line uses ' ' at index 3
              if (/^\d{3} /.test(line)) {
                cleanup();
                resResp({ code: parseInt(line.slice(0, 3), 10), lines: buffer });
                return;
              }
            }
          };
          const onErr = (e: Error) => {
            cleanup();
            rejResp(e);
          };
          const cleanup = () => {
            sock.off('data', onData);
            sock.off('error', onErr);
          };
          sock.on('data', onData);
          sock.on('error', onErr);
        });

      const sendCmd = async (
        sock: net.Socket | tls.TLSSocket,
        cmd: string,
        expectedCodes: number[]
      ): Promise<{ code: number; lines: string }> => {
        const respPromise = readResponse(sock);
        sock.write(`${cmd}\r\n`);
        const resp = await respPromise;
        if (!expectedCodes.includes(resp.code)) {
          throw new Error(`SMTP error (${resp.code}) after "${cmd.split(' ')[0]}": ${resp.lines.trim()}`);
        }
        return resp;
      };

      const runSession = async () => {
        const useImplicitTls = this.cfg.secure ?? this.cfg.port === 465;
        let currentSocket: net.Socket | tls.TLSSocket = useImplicitTls
          ? tls.connect({ host: this.cfg.host, port: this.cfg.port, servername: this.cfg.host })
          : net.connect({ host: this.cfg.host, port: this.cfg.port });
        socket = currentSocket;

        const greeting = await readResponse(currentSocket);
        if (greeting.code !== 220) {
          throw new Error(`Unexpected SMTP greeting ${greeting.code}`);
        }

        const ehlo = await sendCmd(currentSocket, 'EHLO ateevra.local', [250]);

        // Upgrade via STARTTLS if not using implicit TLS and server supports it
        if (!useImplicitTls && /STARTTLS/i.test(ehlo.lines)) {
          await sendCmd(currentSocket, 'STARTTLS', [220]);
          currentSocket = await new Promise<tls.TLSSocket>((resTls, rejTls) => {
            const tlsSock = tls.connect(
              { socket: currentSocket as net.Socket, servername: this.cfg.host },
              () => resTls(tlsSock)
            );
            tlsSock.once('error', rejTls);
          });
          socket = currentSocket;
          await sendCmd(currentSocket, 'EHLO ateevra.local', [250]);
        }

        if (this.cfg.user && this.cfg.pass) {
          const authToken = Buffer.from(`\u0000${this.cfg.user}\u0000${this.cfg.pass}`, 'utf8').toString('base64');
          await sendCmd(currentSocket, `AUTH PLAIN ${authToken}`, [235]);
        }

        await sendCmd(currentSocket, `MAIL FROM:<${cleanFrom}>`, [250]);
        await sendCmd(currentSocket, `RCPT TO:<${cleanTo}>`, [250, 251]);
        await sendCmd(currentSocket, 'DATA', [354]);
        await sendCmd(currentSocket, `${rawMessage}\r\n.`, [250]);
        try {
          await sendCmd(currentSocket, 'QUIT', [221, 250]);
        } catch {
          // Best-effort QUIT after 250 queued confirmation
        }

        done({
          success: true,
          messageId: `smtp-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          provider: 'smtp',
        });
      };

      runSession().catch((err: any) => {
        done({
          success: false,
          error: err?.message || 'SMTP delivery failed',
          provider: 'smtp',
        });
      });
    });
  }
}

export function getEmailProvider(): IEmailProvider {
  const fromEmail = process.env.EMAIL_FROM || 'no-reply@ateevra.in';
  const configuredProvider = process.env.EMAIL_PROVIDER?.toLowerCase();

  if (configuredProvider === 'resend' || (!configuredProvider && process.env.RESEND_API_KEY)) {
    return new ResendEmailProvider(process.env.RESEND_API_KEY || '', fromEmail);
  }

  if (configuredProvider === 'sendgrid' || (!configuredProvider && process.env.SENDGRID_API_KEY)) {
    return new SendGridEmailProvider(process.env.SENDGRID_API_KEY || '', fromEmail);
  }

  if (configuredProvider === 'brevo' || (!configuredProvider && process.env.BREVO_API_KEY)) {
    return new BrevoEmailProvider(process.env.BREVO_API_KEY || '', fromEmail);
  }

  if (configuredProvider === 'smtp' || (!configuredProvider && process.env.SMTP_HOST)) {
    return new SmtpEmailProvider({
      host: process.env.SMTP_HOST || '',
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true' ? true : undefined,
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
      fromEmail,
    });
  }

  return new MockEmailProvider();
}
