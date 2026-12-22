import { trialCopy } from 'src/content/commercial-copy.mjs';
import { useState, useEffect, useRef } from 'react';
import { classifyTrialOutcome, unconfirmedTrialMessages } from 'src/analytics/trial-outcome';
import { useTrialAnalytics } from 'src/analytics/use-trial-analytics';
import { m } from 'framer-motion';
// @mui
import { alpha, useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Unstable_Grid2';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import FormControlLabel from '@mui/material/FormControlLabel';
// hooks
import { useResponsive } from 'src/hooks/use-responsive';
// components
import Iconify from 'src/components/iconify';
import { MotionViewport, varFade } from 'src/components/animate';
// utils
import { supabase } from 'src/utils/supabase';

// ----------------------------------------------------------------------

const RED = '#DF2026';
const RED_DARK = '#A8171C';
const BLACK = '#060606';

// ----------------------------------------------------------------------

const inputSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: 0, // Input form dibuat tajam ujungnya
    color: 'common.white',
    '& fieldset': { borderColor: 'rgba(255,255,255,0.12)' },
    '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.25)' },
    '&.Mui-focused fieldset': { borderColor: RED },
  },
  '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.68)' },
  '& .MuiInputLabel-root.Mui-focused': { color: '#FF8588' },
  '& .MuiSelect-icon': { color: 'rgba(255,255,255,0.68)' },
};

// ----------------------------------------------------------------------

type Club = { id: string; name: string };

export default function HomeFreeTrial() {
  const theme = useTheme();
  const mdUp = useResponsive('up', 'md');
  const [clubs, setClubs] = useState<Club[]>([]);
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '', club_id: '', agreed: false });
  const trialAnalytics = useTrialAnalytics('inline_free_trial');
  const submissionLocked = useRef(false);
  const emailInput = useRef<HTMLInputElement>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase.from('clubs').select('id, name').order('id').then(({ data }) => {
      if (data) setClubs(data as Club[]);
    });
  }, []);

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = field === 'agreed' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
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
      setForm({ first_name: '', last_name: '', email: '', phone: '', club_id: '', agreed: false });
    } catch {
      completeAnalytics('request_failed');
      setUnconfirmed(true);
      setError(unconfirmedTrialMessages.request_failed);
    } finally {
      setSubmitting(false);
    }
  };

  const renderForm = (
    <Box
      sx={{
        p: { xs: 3, md: 4.5 },
        borderRadius: 0, // Kotak form dibuat tajam
        backdropFilter: 'blur(20px)',
        bgcolor: alpha(BLACK, 0.88),
        border: `1px solid ${alpha(RED, 0.25)}`,
        boxShadow: `-20px 20px 60px -8px ${alpha(BLACK, 0.6)}`,
      }}
    >
      <Stack spacing={3}>
        <Box>
          {/* Overline Form */}

          <Typography 
            variant="h4" component="h2"
            sx={{ 
              color: 'common.white', 
              mb: 1.5, 
              lineHeight: 1.1, 
              fontWeight: 800, 
              fontFamily: "'Poppins', sans-serif",
              textTransform: 'uppercase',
              letterSpacing: -1,
            }}
          >
            {trialCopy.title}
          </Typography>
          <Typography variant="body2" sx={{ color: alpha('#fff', 0.68), lineHeight: 1.7 }}>
            {trialCopy.intro}
          </Typography>
        </Box>

        <Divider sx={{ borderColor: alpha(RED, 0.15) }} />

        {success ? (
          <Stack alignItems="center" spacing={2.5} sx={{ py: 3 }}>
            <Box sx={{ width: 56, height: 56, bgcolor: 'rgba(223,32,38,0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Iconify icon="solar:check-circle-bold-duotone" width={32} sx={{ color: RED }} />
            </Box>
            <Typography sx={{ color: '#fff', fontWeight: 700, textAlign: 'center', fontFamily: "'Poppins', sans-serif", fontSize: '1.1rem' }}>
              <span role="status">{trialCopy.received}</span>
            </Typography>
            <Typography sx={{ color: alpha('#fff', 0.68), fontSize: '0.875rem', textAlign: 'center', lineHeight: 1.7 }}>
              {trialCopy.next}
            </Typography>
            <Button size="small" onClick={() => { submissionLocked.current = false; setSuccess(false); }} sx={{ color: RED, fontFamily: 'monospace', letterSpacing: 1, textTransform: 'uppercase', fontSize: '0.75rem' }}>
              Ajukan Lagi
            </Button>
          </Stack>
        ) : (
          <>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField fullWidth required label="Nama depan" size="small" value={form.first_name} onChange={handleChange('first_name')} sx={inputSx} />
              <TextField fullWidth label="Nama belakang" size="small" value={form.last_name} onChange={handleChange('last_name')} sx={inputSx} />
            </Stack>

            <TextField fullWidth required label="Email" type="email" inputRef={emailInput} size="small" value={form.email} onChange={handleChange('email')} sx={inputSx} />
            <TextField fullWidth label="Nomor telepon" size="small" value={form.phone} onChange={handleChange('phone')} sx={inputSx} />

            <TextField select fullWidth label="Klub pilihan" size="small" value={form.club_id} onChange={handleChange('club_id')} sx={inputSx}>
              <MenuItem value="">Pilih klub (opsional)</MenuItem>
              {clubs.map((c) => (
                <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
              ))}
            </TextField>

            {error && (
              <Typography role="alert" sx={{ color: '#FF8588', fontSize: '0.78rem', fontFamily: 'monospace' }}>{error}</Typography>
            )}

            <FormControlLabel
              control={
                <Checkbox
                  checked={form.agreed}
                  onChange={handleChange('agreed')}
                  size="small"
                  sx={{ color: alpha('#fff', 0.3), '&.Mui-checked': { color: RED } }}
                />
              }
              label={
                <Typography variant="caption" sx={{ color: alpha('#fff', 0.68) }}>
                  Saya bersedia dihubungi RED FITNESS terkait pengajuan ini.
                </Typography>
              }
            />

            <Button
              size="large"
              variant="contained"
              onClick={handleSubmit}
              disabled={unconfirmed || submitting || !form.agreed}
              endIcon={!submitting && <Iconify icon="solar:arrow-right-up-bold" width={18} />}
              sx={{
                py: 1.75,
                px: 5,
                fontSize: '0.72rem',
                fontWeight: 800,
                letterSpacing: 2.5,
                textTransform: 'uppercase',
                fontFamily: 'monospace',
                borderRadius: 0,
                bgcolor: RED,
                color: '#fff',
                boxShadow: 'none',
                '&:hover': { bgcolor: RED_DARK, boxShadow: 'none' },
                '&.Mui-disabled': { bgcolor: alpha(RED, 0.4), color: 'rgba(255,255,255,0.5)' },
              }}
            >
              {submitting ? <CircularProgress size={20} color="inherit" /> : trialCopy.submit}
            </Button>
          </>
        )}
      </Stack>
    </Box>
  );

  const renderContent = (
    <Stack spacing={4} sx={{ maxWidth: 500, mx: { xs: 'auto', md: 'unset' } }}>
      <m.div variants={varFade().inRight}>
        {/* Overline Content */}
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
            <Box sx={{ width: 28, height: 2, bgcolor: RED, flexShrink: 0 }} />
            <Typography
              sx={{
                fontSize: '0.65rem',
                fontWeight: 800,
                letterSpacing: 4,
                textTransform: 'uppercase',
                color: RED,
                fontFamily: 'monospace',
              }}
            >
              Rencana kunjungan
            </Typography>
        </Stack>

        <Typography
          variant="h2"
          sx={{
            fontWeight: 800,
            textTransform: 'uppercase',
            lineHeight: 0.95,
            letterSpacing: -2,
            mb: 3,
            color: 'common.white',
            fontFamily: "'Poppins', sans-serif",
            fontSize: { xs: '2.5rem', md: '4.5rem' },
          }}
        >
          Siapkan kunjungan <br/>
          <Box component="span" sx={{ color: RED, fontStyle: 'italic' }}>
ke klub
          </Box>
        </Typography>
        <Typography sx={{ color: alpha('#fff', 0.55), lineHeight: 1.85, fontSize: '0.88rem' }}>
          Cek lokasi klub dan jadwal kelas. Kalau ingin latihan dengan personal trainer, tanyakan pilihan sesi ke klub.
        </Typography>
      </m.div>


    </Stack>
  );

  return (
    <Box
      sx={{
        py: { xs: 10, md: 15 },
        position: 'relative',
        overflow: 'hidden',
        background: `linear-gradient(145deg, ${RED_DARK} 0%, ${BLACK} 55%, #0a0a0a 100%)`, // Gradien menggunakan merah gelap ke hitam
      }}
    >
      {/* Decorative glow — top left */}
      <Box
        sx={{
          position: 'absolute',
          top: -120,
          left: -120,
          width: 560,
          height: 560,
          borderRadius: '50%',
          background: alpha(RED, 0.12),
          filter: 'blur(110px)',
          pointerEvents: 'none',
        }}
      />
      {/* Decorative glow — bottom right */}
      <Box
        sx={{
          position: 'absolute',
          bottom: -80,
          right: -80,
          width: 400,
          height: 400,
          borderRadius: '50%',
          background: alpha(RED, 0.06),
          filter: 'blur(90px)',
          pointerEvents: 'none',
        }}
      />

      <Container component={MotionViewport}>
        <Grid container spacing={{ xs: 4, md: 10 }} alignItems="center">
          <Grid xs={12} md={5}>
            <m.div variants={varFade().inLeft}>
              {renderForm}
            </m.div>
          </Grid>

          <Grid xs={12} md={7}>
            {renderContent}
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}