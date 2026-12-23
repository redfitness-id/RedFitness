import { trialCopy } from 'src/content/commercial-copy.mjs';
import { useState, useEffect, useId, useRef } from 'react';
import { classifyTrialOutcome, unconfirmedTrialMessages } from 'src/analytics/trial-outcome';
import { useTrialAnalytics } from 'src/analytics/use-trial-analytics';
// @mui
import { alpha, useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import CircularProgress from '@mui/material/CircularProgress';
// components
import Iconify from 'src/components/iconify';
// utils
import { supabase } from 'src/utils/supabase';

// ----------------------------------------------------------------------

type Club = { id: string; name: string };

const fieldSx = (theme: any) => ({
  '& .MuiOutlinedInput-root': {
    color: '#fff',
    fontSize: '0.875rem',
    '& fieldset': { borderColor: 'rgba(255,255,255,0.12)' },
    '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
    '&.Mui-focused fieldset': { borderColor: '#DF2026' },
  },
  '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.68)', fontSize: '0.875rem' },
  '& .MuiInputLabel-root.Mui-focused': { color: '#FF8588' },
  '& .MuiSelect-icon': { color: 'rgba(255,255,255,0.68)' },
});

// ----------------------------------------------------------------------

export default function StickyFreeTrial() {
  const theme = useTheme();
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '', club_id: '' });
  const trialAnalytics = useTrialAnalytics('sticky_free_trial');
  const submissionLocked = useRef(false);
  const emailInput = useRef<HTMLInputElement>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase.from('clubs').select('id, name').order('id').then(({ data }) => {
      if (!Array.isArray(data)) return;
      setClubs(data.filter((club): club is Club =>
        typeof club?.id === 'string' && Boolean(club.id.trim()) &&
        typeof club.name === 'string' && Boolean(club.name.trim())
      ));
    });
  }, []);

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (!unconfirmed) setError('');
    trialAnalytics.start();
  };

  const handleSubmit = async () => {
    if (submissionLocked.current) return;
    if (!form.first_name.trim() || !form.email.trim()) {
      setError(trialCopy.required);
      return;
    }
    if (emailInput.current?.validity.typeMismatch) {
      setError('Masukkan alamat email yang valid.');
      emailInput.current.focus();
      return;
    }
    if (import.meta.env.VITE_COPY_REVIEW === 'true') {
      setError('Mode Preview. Pengajuan ini tidak dikirim.');
      return;
    }
    submissionLocked.current = true;
    setSubmitting(true);
    setError('');
    const eligibleClub = clubs.find((club) => String(club.id) === form.club_id);
    const completeAnalytics = trialAnalytics.begin(eligibleClub?.id);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('send-registration-email', {
        body: {
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim() || null,
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          club_id: form.club_id || null,
          source: 'free_trial',
        },
      });
      const outcome = classifyTrialOutcome(data, fnError);
      completeAnalytics(outcome);
      if (outcome !== 'success') {
        setUnconfirmed(true);
        setError(unconfirmedTrialMessages[outcome]);
        return;
      }

      setSuccess(true);
      trialAnalytics.reset();
      setForm({ first_name: '', last_name: '', email: '', phone: '', club_id: '' });
    } catch {
      completeAnalytics('request_failed');
      setUnconfirmed(true);
      setError(unconfirmedTrialMessages.request_failed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      sx={{
        '--trial-panel-width': 'min(380px, calc(100vw - 52px))',
        position: 'fixed',
        top: { xs: open ? 12 : 'auto', sm: '20%' },
        bottom: { xs: open ? 'auto' : 12, sm: 'auto' },
        transform: { xs: 'none', sm: open ? 'translateX(0)' : 'translateX(var(--trial-panel-width))' },
        transition: 'transform 240ms ease-out',
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        left: { xs: open ? 0 : 'auto', sm: 'max(0px, calc(100vw - 432px))' },
        right: { xs: open ? 'auto' : 12, sm: 'auto' },
        width: { xs: open ? '100vw' : 'auto', sm: 'min(432px, 100vw)' },
        zIndex: 9999,
        display: 'flex',
        alignItems: 'flex-start',
      }}
    >
      {/* TRIGGER TAB */}
      <Box
        component="button"
        type="button"
        ref={triggerRef}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        sx={{
          cursor: 'pointer',
          border: 0,
          width: { xs: open ? 52 : 'auto', sm: 52 },
          flexShrink: 0,
          bgcolor: '#DF2026',
          color: 'common.white',
          p: 2,
          borderTopLeftRadius: 8,
          borderBottomLeftRadius: 8,
          boxShadow: theme.customShadows.z24,
          writingMode: { xs: open ? 'vertical-rl' : 'horizontal-tb', sm: 'vertical-rl' },
          textOrientation: 'mixed',
          transform: { xs: open ? 'rotate(180deg)' : 'none', sm: 'rotate(180deg)' },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: { xs: open ? 120 : 44, sm: 120 },
          fontWeight: 800,
          letterSpacing: 2,
          fontSize: 13,
          fontFamily: 'monospace',
          textTransform: 'uppercase',
          '&:hover': { bgcolor: '#A8171C' },
        }}
      >
        {open ? 'TUTUP' : 'AJUKAN FREE TRIAL'}
      </Box>

      {/* FORM PANEL */}
      <Box
        id={panelId}
        role="region"
        aria-label="Free Trial"
        aria-hidden={!open}
        sx={{
          width: 'var(--trial-panel-width)',
          visibility: open ? 'visible' : 'hidden',
          maxHeight: { xs: 'calc(100dvh - 24px)', sm: 'calc(80dvh - 12px)' },
          minHeight: { xs: 0, sm: 'min(450px, calc(80dvh - 12px))' },
          overflowY: 'auto',
          bgcolor: '#111',
          p: { xs: 2, sm: 3 },

          boxShadow: `-24px 24px 72px -8px ${alpha(theme.palette.common.black, 0.48)}`,
          borderLeft: `3px solid #DF2026`,
          display: { xs: open ? 'flex' : 'none', sm: 'flex' },
          flexDirection: 'column',
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
          <Box>
            <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: '1rem', fontFamily: "'Poppins', sans-serif", textTransform: 'uppercase', letterSpacing: 0.5 }}>
              {trialCopy.title}
            </Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.68)', fontSize: '0.72rem', fontFamily: 'monospace', letterSpacing: 1 }}>
              {trialCopy.intro}
            </Typography>
          </Box>
          <IconButton aria-label="Tutup Free Trial" onClick={() => { setOpen(false); triggerRef.current?.focus(); }} size="small" sx={{ color: 'rgba(255,255,255,0.68)', '&:hover': { color: '#fff' } }}>
            <Iconify icon="eva:close-fill" />
          </IconButton>
        </Stack>

        {success ? (
          <Stack alignItems="center" justifyContent="center" spacing={2.5} sx={{ flex: 1, py: 4 }}>
            <Box sx={{ width: 56, height: 56, bgcolor: 'rgba(223,32,38,0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Iconify icon="solar:check-circle-bold-duotone" width={32} sx={{ color: '#DF2026' }} />
            </Box>
            <Typography sx={{ color: '#fff', fontWeight: 700, textAlign: 'center', fontFamily: "'Poppins', sans-serif" }}>
              <span role="status">{trialCopy.received}</span>
            </Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.68)', fontSize: '0.85rem', textAlign: 'center', lineHeight: 1.7 }}>
              {trialCopy.next}
            </Typography>
            <Button
              size="small"
              onClick={() => { submissionLocked.current = false; setSuccess(false); }}
              sx={{ color: '#DF2026', fontSize: '0.75rem', fontFamily: 'monospace', letterSpacing: 1, textTransform: 'uppercase' }}
            >
              Ajukan Lagi
            </Button>
          </Stack>
        ) : (
          <Stack spacing={2} sx={{ flex: 1 }}>
            <TextField
              fullWidth
              size="small"
              required label="Nama depan"
              value={form.first_name}
              onChange={handleChange('first_name')}
              sx={fieldSx(theme)}
            />
            <TextField
              fullWidth
              size="small"
              label="Nama belakang"
              value={form.last_name}
              onChange={handleChange('last_name')}
              sx={fieldSx(theme)}
            />
            <TextField
              fullWidth
              size="small"
              required label="Email"
              type="email" inputRef={emailInput}
              value={form.email}
              onChange={handleChange('email')}
              sx={fieldSx(theme)}
            />
            <TextField
              fullWidth
              size="small"
              label="Nomor telepon"
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={handleChange('phone')}
              sx={fieldSx(theme)}
            />
            <TextField
              select
              fullWidth
              size="small"
              label="Klub pilihan"
              value={form.club_id}
              onChange={handleChange('club_id')}
              sx={fieldSx(theme)}
              SelectProps={{ MenuProps: { sx: { zIndex: 10001 }, PaperProps: { sx: { bgcolor: '#1a1a1a', color: '#fff', '& .MuiMenuItem-root:hover': { bgcolor: 'rgba(223,32,38,0.08)' } } } } }}
            >
              <MenuItem value="">Pilih klub (opsional)</MenuItem>
              {clubs.map((c) => (
                <MenuItem key={c.id} value={String(c.id)}>{c.name}</MenuItem>
              ))}
            </TextField>

            {error && (
              <Typography role="alert" sx={{ color: '#FF8588', fontSize: '0.78rem', fontFamily: 'monospace' }}>
                {error}
              </Typography>
            )}

            <Button
              variant="contained"
              size="large"
              onClick={handleSubmit}
              disabled={unconfirmed || submitting}
              endIcon={!submitting && <Iconify icon="solar:arrow-right-up-bold" />}
              sx={{
                mt: 1,
                bgcolor: '#DF2026',
                color: '#fff',
                borderRadius: 0,
                fontWeight: 800,
                fontSize: '0.72rem',
                letterSpacing: 2,
                textTransform: 'uppercase',
                fontFamily: 'monospace',
                boxShadow: 'none',
                py: 1.5,
                '&:hover': { bgcolor: '#A8171C', boxShadow: 'none' },
                '&.Mui-disabled': { bgcolor: 'rgba(223,32,38,0.4)', color: 'rgba(255,255,255,0.5)' },
              }}
            >
              {submitting ? <CircularProgress size={20} color="inherit" /> : trialCopy.submit}
            </Button>

            <Typography sx={{ color: 'rgba(255,255,255,0.68)', fontSize: '0.7rem', textAlign: 'center', lineHeight: 1.6 }}>
              Gunakan email yang bisa kamu akses untuk pengajuan ini.
            </Typography>
          </Stack>
        )}
      </Box>
    </Box>
  );
}
