import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.121.0';
import { escapeHtml, registrationHandler } from './handler.mjs';

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const resendApiKey = Deno.env.get('RESEND_API_KEY')?.trim();
const report = (message: string) => console.error(message);

async function sendEmail(apiKey: string, payload: object) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(5000),
  });
  await response.body?.cancel();
  if (!response.ok) throw new Error('Notification rejected');
}

type Submission = {
  p_first_name: string;
  p_last_name: string | null;
  p_email: string;
  p_phone: string | null;
  p_club_id: string | null;
  p_source: string;
};

async function notify(apiKey: string, submission: Submission) {
  let rawClub = '';
  if (submission.p_club_id) {
    const { data } = await supabase.from('clubs').select('name')
      .eq('id', submission.p_club_id).abortSignal(AbortSignal.timeout(2000)).maybeSingle();
    rawClub = data?.name.replace(/[\u0000-\u001f\u007f]/g, ' ') ?? '';
  }

  const from = Deno.env.get('RESEND_FROM_EMAIL') || 'Red Fitness <halo@redfitness.co.id>';
  const adminEmail = Deno.env.get('REGISTRATION_NOTIFICATION_EMAIL') || 'halo@redfitness.co.id';
  const rawName = [submission.p_first_name, submission.p_last_name].filter(Boolean).join(' ');
  const fullName = escapeHtml(rawName);
  const email = escapeHtml(submission.p_email);
  const phone = escapeHtml(submission.p_phone ?? '');
  const club_name = escapeHtml(rawClub);
  const clubLabel = club_name ? ` – ${club_name}` : '';
  const source = escapeHtml(submission.p_source);

  const messages = [
    {
      from,
      to: [submission.p_email],
      subject: 'Selamat datang di Red Fitness – Free Trial Terdaftar!',
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#0a0a0a;color:#fff;padding:40px;">
          <div style="border-left:4px solid #DF2026;padding-left:20px;margin-bottom:30px;">
            <h1 style="color:#DF2026;margin:0;font-size:28px;font-weight:900;">RED FITNESS</h1>
            <p style="color:rgba(255,255,255,0.4);margin:4px 0 0;font-size:11px;letter-spacing:3px;text-transform:uppercase;">Free Trial Confirmation</p>
          </div>
          <p style="font-size:16px;margin-bottom:8px;">Hi <strong>${fullName}</strong>,</p>
          <p style="color:rgba(255,255,255,0.65);line-height:1.8;margin-top:0;">
            Terima kasih telah mendaftar free trial di <strong>Red Fitness${clubLabel}</strong>.
            Tim kami akan segera menghubungi kamu untuk konfirmasi jadwal sesi pertamamu.
          </p>
          <div style="margin:32px 0;padding:24px;border:1px solid rgba(223,32,38,0.3);background:rgba(223,32,38,0.05);">
            <h3 style="color:#DF2026;margin:0 0 16px;font-size:12px;text-transform:uppercase;letter-spacing:2px;">Detail Pendaftaran</h3>
            <table style="width:100%;border-collapse:collapse;font-size:14px;color:rgba(255,255,255,0.65);">
              <tr><td style="padding:6px 0;width:100px;">Nama</td><td style="color:#fff;font-weight:600;">${fullName}</td></tr>
              <tr><td style="padding:6px 0;">Email</td><td style="color:#fff;">${email}</td></tr>
              ${phone ? `<tr><td style="padding:6px 0;">Telepon</td><td style="color:#fff;">${phone}</td></tr>` : ''}
              ${club_name ? `<tr><td style="padding:6px 0;">Klub</td><td style="color:#fff;">${club_name}</td></tr>` : ''}
            </table>
          </div>
          <p style="color:rgba(255,255,255,0.4);font-size:13px;">Ada pertanyaan? Balas email ini atau hubungi kami langsung via WhatsApp.</p>
          <p style="color:rgba(255,255,255,0.2);font-size:11px;margin-top:32px;border-top:1px solid rgba(255,255,255,0.08);padding-top:20px;">
            © Red Fitness Indonesia. All rights reserved.
          </p>
        </div>
      `,
    },
    {
      from,
      to: [adminEmail],
      subject: `[Free Trial] ${rawName}${rawClub ? ` – ${rawClub}` : ''}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#1a1a1a;color:#fff;padding:32px;">
          <h2 style="color:#DF2026;margin:0 0 20px;border-bottom:1px solid rgba(255,255,255,0.1);padding-bottom:16px;">New Registration</h2>
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <tr style="border-bottom:1px solid rgba(255,255,255,0.06);">
              <td style="padding:10px 0;color:rgba(255,255,255,0.45);width:110px;">Name</td>
              <td style="padding:10px 0;color:#fff;font-weight:700;">${fullName}</td>
            </tr>
            <tr style="border-bottom:1px solid rgba(255,255,255,0.06);">
              <td style="padding:10px 0;color:rgba(255,255,255,0.45);">Email</td>
              <td style="padding:10px 0;">${email}</td>
            </tr>
            <tr style="border-bottom:1px solid rgba(255,255,255,0.06);">
              <td style="padding:10px 0;color:rgba(255,255,255,0.45);">Phone</td>
              <td style="padding:10px 0;color:#fff;">${phone || '—'}</td>
            </tr>
            <tr style="border-bottom:1px solid rgba(255,255,255,0.06);">
              <td style="padding:10px 0;color:rgba(255,255,255,0.45);">Club</td>
              <td style="padding:10px 0;color:#fff;">${club_name || '—'}</td>
            </tr>
            <tr>
              <td style="padding:10px 0;color:rgba(255,255,255,0.45);">Source</td>
              <td style="padding:10px 0;color:#fff;">${source}</td>
            </tr>
          </table>
        </div>
      `,
    },
  ];
  const results = await Promise.allSettled(messages.map(message => sendEmail(apiKey, message)));
  if (results[0].status === 'rejected') report('Registration confirmation email failed');
  if (results[1].status === 'rejected') report('Registration staff notification failed');
}

Deno.serve(registrationHandler({
  async record(submission: Submission) {
    const { data, error } = await supabase.rpc('rf_record_registration', submission)
      .abortSignal(AbortSignal.timeout(8000));
    if (error) throw error;
    return data;
  },
  notify: resendApiKey ? (submission: Submission) => notify(resendApiKey, submission) : undefined,
  report,
}));
