import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { NextRequest } from 'next/server';
import { isValidEmail, maskEmail, type OtpType } from '@ecom/types';
import { OtpService } from './lib/auth/otp-service';
import { createInMemoryRedis, getRedisClient } from './lib/auth/redis-client';
import type { ISmsProvider } from './lib/auth/sms-provider';
import {
  MockEmailProvider,
  ResendEmailProvider,
  SendGridEmailProvider,
  BrevoEmailProvider,
  SmtpEmailProvider,
  buildOtpEmailContent,
  getEmailProvider,
  type IEmailProvider,
} from './lib/auth/email-provider';
import { POST as otpRequestRoute } from './app/api/auth/otp/request/route';
import { POST as customerRegisterRoute } from './app/api/auth/customer/register/route';

describe('Dual-Channel OTP (Mobile SMS + Registered Email) Suite', () => {
  after(async () => {
    try {
      await getRedisClient().quit();
    } catch {}
  });

  it('validates and masks email addresses cleanly without leaking PII', () => {
    assert.equal(isValidEmail('shubham.abbey@gmail.com'), true);
    assert.equal(isValidEmail('invalid-email'), false);
    assert.equal(isValidEmail(null), false);

    assert.equal(maskEmail('shubham.abbey@gmail.com'), 'sh***@gmail.com');
    assert.equal(maskEmail('A@example.in'), 'a***@example.in');
    assert.equal(maskEmail('bad'), undefined);
  });

  it('dispatches the identical 6-digit OTP to BOTH SMS and registered email across all OtpTypes (login, register, profile, checkout)', async () => {
    const redis = createInMemoryRedis();
    const smsDispatches: Array<{ mobile: string; otp: string; type: OtpType }> = [];
    const emailDispatches: Array<{ email: string; otp: string; type: OtpType }> = [];

    const smsSpy: ISmsProvider = {
      name: 'spy-sms',
      async sendOtp(mobile, otp, type) {
        smsDispatches.push({ mobile, otp, type });
        return { success: true, messageId: `sms-${type}`, provider: 'spy-sms' };
      },
    };

    const emailSpy: IEmailProvider = {
      name: 'spy-email',
      async sendOtp(email, otp, type) {
        emailDispatches.push({ email, otp, type });
        return { success: true, messageId: `email-${type}`, provider: 'spy-email' };
      },
    };

    const types: OtpType[] = ['login', 'register', 'profile', 'checkout'];
    for (let i = 0; i < types.length; i++) {
      const otpType = types[i];
      const mobile = `987654321${i}`;
      const email = `User.${otpType}@Example.IN`;

      const res = await OtpService.requestOtp({
        mobile,
        email,
        type: otpType,
        redis,
        smsProvider: smsSpy,
        emailProvider: emailSpy,
      });

      assert.equal(res.success, true, `Expected requestOtp success for ${otpType}`);
      assert.deepEqual(res.channels, {
        sms: true,
        email: true,
        maskedEmail: 'us***@example.in',
      });

      const lastSms = smsDispatches[smsDispatches.length - 1];
      const lastEmail = emailDispatches[emailDispatches.length - 1];

      assert.equal(lastSms.mobile, `+91${mobile}`);
      assert.equal(lastEmail.email, email.toLowerCase());
      assert.equal(lastSms.type, otpType);
      assert.equal(lastEmail.type, otpType);
      assert.equal(lastSms.otp, lastEmail.otp, `SMS and Email must carry the exact same 6-digit OTP for ${otpType}`);
      assert.match(lastEmail.otp, /^\d{6}$/);

      // Verify OTP from Email works cleanly in verifyOtp
      const verify = await OtpService.verifyOtp({
        mobile,
        otp: lastEmail.otp,
        type: otpType,
        redis,
      });
      assert.equal(verify.success, true);
      assert.equal(verify.customer?.email, email.toLowerCase());
    }
  });

  it('persists pending registration email so registration OTP resends without email still reach both mobile and email', async () => {
    const redis = createInMemoryRedis();
    const sentEmails: Array<{ email: string; otp: string }> = [];

    const smsSpy: ISmsProvider = {
      name: 'spy-sms',
      async sendOtp() {
        return { success: true, messageId: 'sms-ok', provider: 'spy-sms' };
      },
    };
    const emailSpy: IEmailProvider = {
      name: 'spy-email',
      async sendOtp(email, otp) {
        sentEmails.push({ email, otp });
        return { success: true, messageId: 'email-ok', provider: 'spy-email' };
      },
    };

    const mobile = '9811122233';
    // Initial registration request includes email
    const first = await OtpService.requestOtp({
      mobile,
      email: 'aarav.sharma@ateevra.in',
      type: 'register',
      redis,
      smsProvider: smsSpy,
      emailProvider: emailSpy,
    });
    assert.equal(first.success, true);
    assert.equal(first.channels?.email, true);
    assert.equal(sentEmails.length, 1);

    // Resend omits email in payload -> resolved automatically from otp:reg_email:+91...
    const resend = await OtpService.requestOtp({
      mobile,
      type: 'register',
      redis,
      smsProvider: smsSpy,
      emailProvider: emailSpy,
    });
    assert.equal(resend.success, true);
    assert.equal(resend.channels?.email, true);
    assert.equal(sentEmails.length, 2);
    assert.equal(sentEmails[1].email, 'aarav.sharma@ateevra.in');

    const verify = await OtpService.verifyOtp({
      mobile,
      otp: sentEmails[1].otp,
      type: 'register',
      redis,
    });
    assert.equal(verify.success, true);

    // Verify otp:reg_email cleanup occurred on verify success
    const remainingPending = await redis.get(`otp:reg_email:+91${mobile}`);
    assert.equal(remainingPending, null);
  });

  it('handles partial delivery resilience and purges Redis when all channels fail', async () => {
    const redis = createInMemoryRedis();

    const failingSms: ISmsProvider = {
      name: 'failing-sms',
      async sendOtp() {
        return { success: false, error: 'SMS_GATEWAY_DOWN', provider: 'failing-sms' };
      },
    };
    const failingEmail: IEmailProvider = {
      name: 'failing-email',
      async sendOtp() {
        return { success: false, error: 'SMTP_DOWN', provider: 'failing-email' };
      },
    };
    const workingSms: ISmsProvider = {
      name: 'ok-sms',
      async sendOtp() {
        return { success: true, messageId: 'ok', provider: 'ok-sms' };
      },
    };

    // 1. Both SMS + Email fail -> must fail closed and delete Redis OTP state
    const bothFail = await OtpService.requestOtp({
      mobile: '9822233344',
      email: 'fail@ateevra.in',
      type: 'login',
      redis,
      smsProvider: failingSms,
      emailProvider: failingEmail,
    });
    assert.equal(bothFail.success, false);
    assert.equal(await redis.get('otp:+919822233344'), null);

    // 2. SMS succeeds while Email transiently fails -> keeps OTP valid over SMS and reports email: false
    const smsOkEmailFail = await OtpService.requestOtp({
      mobile: '9833344455',
      email: 'partial@ateevra.in',
      type: 'login',
      redis,
      smsProvider: workingSms,
      emailProvider: failingEmail,
    });
    assert.equal(smsOkEmailFail.success, true);
    assert.equal(smsOkEmailFail.channels?.sms, true);
    assert.equal(smsOkEmailFail.channels?.email, false);
    assert.ok(await redis.get('otp:+919833344455'));

    // 3. No email (legacy account) -> SMS works cleanly without triggering email provider
    const legacySmsOnly = await OtpService.requestOtp({
      mobile: '9844455566',
      type: 'login',
      redis,
      smsProvider: workingSms,
      emailProvider: failingEmail,
    });
    assert.equal(legacySmsOnly.success, true);
    assert.equal(legacySmsOnly.channels?.sms, true);
    assert.equal(legacySmsOnly.channels?.email, false);
  });

  it('POST /api/auth/otp/request resolves registered email from Medusa S2S contact endpoint and blocks attacker email override', async () => {
    const mobile = `+9198555${Math.floor(10000 + Math.random() * 89999)}`;
    const registeredEmail = 'verified.owner@ateevra.in';
    const originalFetch = globalThis.fetch;

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/store/customers/contact')) {
        return new Response(
          JSON.stringify({ success: true, exists: true, email: registeredEmail }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ success: false }), { status: 404 });
    }) as typeof fetch;

    try {
      const req = new NextRequest('http://localhost:3000/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mobile,
          type: 'login',
          // Attacker tries to inject their own email at login stage:
          email: 'attacker@evil.example',
        }),
      });

      const res = await otpRequestRoute(req);
      const data = await res.json();

      assert.equal(res.status, 200);
      assert.equal(data.success, true);
      assert.equal(data.channels?.sms, true);
      assert.equal(data.channels?.email, true);
      // Must confirm masked registered email, NOT attacker email and NOT plaintext PII
      assert.equal(data.channels?.maskedEmail, 've***@ateevra.in');
      assert.equal(JSON.stringify(data).includes('attacker@evil.example'), false);
      assert.equal(JSON.stringify(data).includes(registeredEmail), false);
    } finally {
      globalThis.fetch = originalFetch;
      await getRedisClient().del(`otp:${mobile}`);
      await getRedisClient().del(`ratelimit:mobile:${mobile}:otp_request`);
    }
  });

  it('POST /api/auth/customer/register sends registration OTP to both mobile and provided email', async () => {
    const mobile = `+9198666${Math.floor(10000 + Math.random() * 89999)}`;
    const regEmail = 'Priya.K@Ateevra.IN';

    try {
      const req = new NextRequest('http://localhost:3000/api/auth/customer/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: 'Priya',
          lastName: 'Kapoor',
          email: regEmail,
          mobile,
        }),
      });

      const res = await customerRegisterRoute(req);
      const data = await res.json();

      assert.equal(res.status, 200);
      assert.equal(data.success, true);
      assert.equal(data.mobile, mobile);
      assert.equal(data.channels?.sms, true);
      assert.equal(data.channels?.email, true);
      assert.equal(data.channels?.maskedEmail, 'pr***@ateevra.in');
    } finally {
      const redis = getRedisClient();
      await redis.del(`otp:${mobile}`);
      await redis.del(`otp:reg_email:${mobile}`);
      await redis.del(`ratelimit:mobile:${mobile}:otp_request`);
    }
  });

  it('supports Mock, Resend, SendGrid, Brevo HTTP providers and real TCP SmtpEmailProvider', async () => {
    const content = buildOtpEmailContent('482913', 'login');
    assert.ok(content.subject.includes('482913'));
    assert.ok(content.text.includes('482913'));
    assert.ok(content.html.includes('482913'));

    const mockRes = await new MockEmailProvider().sendOtp('user@ateevra.in', '123456', 'checkout');
    assert.equal(mockRes.success, true);
    assert.equal(mockRes.provider, 'mock');

    const originalFetch = globalThis.fetch;
    const calledUrls: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      calledUrls.push(String(input));
      return new Response(JSON.stringify({ id: 'msg_123', messageId: 'brevo_123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    try {
      const r1 = await new ResendEmailProvider('re_test', 'no-reply@ateevra.in').sendOtp('u@test.in', '111222', 'login');
      const r2 = await new SendGridEmailProvider('sg_test', 'no-reply@ateevra.in').sendOtp('u@test.in', '333444', 'register');
      const r3 = await new BrevoEmailProvider('br_test', 'no-reply@ateevra.in').sendOtp('u@test.in', '555666', 'profile');
      assert.equal(r1.success, true);
      assert.equal(r2.success, true);
      assert.equal(r3.success, true);
      assert.deepEqual(calledUrls, [
        'https://api.resend.com/emails',
        'https://api.sendgrid.com/v3/mail/send',
        'https://api.brevo.com/v3/smtp/email',
      ]);
    } finally {
      globalThis.fetch = originalFetch;
    }

    // Spin up an in-process TCP mock SMTP server to verify real SMTP wire protocol end-to-end
    const capturedCommands: string[] = [];
    let capturedData = '';
    const server = net.createServer((socket) => {
      let inData = false;
      let buf = '';
      socket.write('220 localhost ESMTP Mock\r\n');
      socket.on('data', (chunk) => {
        buf += chunk.toString('utf8');
        if (!inData) {
          while (buf.includes('\r\n')) {
            const idx = buf.indexOf('\r\n');
            const line = buf.slice(0, idx);
            buf = buf.slice(idx + 2);
            capturedCommands.push(line);
            const upper = line.toUpperCase();
            if (upper.startsWith('EHLO')) {
              socket.write('250-localhost Hello\r\n250 AUTH PLAIN\r\n');
            } else if (upper.startsWith('AUTH PLAIN')) {
              socket.write('235 Authentication successful\r\n');
            } else if (upper.startsWith('MAIL FROM') || upper.startsWith('RCPT TO')) {
              socket.write('250 OK\r\n');
            } else if (upper === 'DATA') {
              inData = true;
              socket.write('354 End data with <CR><LF>.<CR><LF>\r\n');
              break;
            } else if (upper === 'QUIT') {
              socket.write('221 Bye\r\n');
              socket.end();
            }
          }
        }
        if (inData) {
          const endIdx = buf.indexOf('\r\n.\r\n');
          if (endIdx !== -1) {
            capturedData += buf.slice(0, endIdx);
            inData = false;
            socket.write('250 Queued\r\n');
          }
        }
      });
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const address = server.address() as net.AddressInfo;

    try {
      const smtp = new SmtpEmailProvider({
        host: '127.0.0.1',
        port: address.port,
        secure: false,
        user: 'smtp-user',
        pass: 'smtp-pass',
        fromEmail: 'no-reply@ateevra.in',
      });
      const smtpRes = await smtp.sendOtp('shubham@ateevra.in', '904321', 'login');
      assert.equal(smtpRes.success, true);
      assert.equal(smtpRes.provider, 'smtp');
      assert.ok(capturedCommands.some((c) => c.startsWith('AUTH PLAIN ')));
      assert.ok(capturedCommands.includes('MAIL FROM:<no-reply@ateevra.in>'));
      assert.ok(capturedCommands.includes('RCPT TO:<shubham@ateevra.in>'));
      assert.ok(capturedData.includes('904321'));
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }

    // Verify default factory returns MockEmailProvider when unconfigured
    const prevEmailProvider = process.env.EMAIL_PROVIDER;
    delete process.env.EMAIL_PROVIDER;
    try {
      assert.equal(getEmailProvider().name, 'mock');
    } finally {
      if (prevEmailProvider !== undefined) process.env.EMAIL_PROVIDER = prevEmailProvider;
    }
  });
});
