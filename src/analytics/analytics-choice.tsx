import { useState } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { CONSENT_EVENT, readAnalyticsChoice, saveAnalyticsChoice } from './consent';
import { isAnalyticsEnabled } from './gtm';

const title = 'Preferensi analitik';
const description = 'Dengan izin Anda, kami mengukur kunjungan dan penggunaan situs. Pilihan ini tidak memengaruhi layanan dan bisa diubah lewat tautan di bagian bawah situs.';

export default function AnalyticsChoice() {
  const [choice, setChoice] = useState(readAnalyticsChoice);
  const [open, setOpen] = useState(false);

  if (!isAnalyticsEnabled() && import.meta.env.VITE_CONSENT_PREVIEW !== 'true') return null;

  const choose = (value: 'granted' | 'denied') => {
    saveAnalyticsChoice(value);
    setChoice(value);
    setOpen(false);
    window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: value }));
  };

  const actions = (
    <>
      <Button variant="outlined" aria-pressed={choice === 'denied'} onClick={() => choose('denied')}>
        Tolak
      </Button>
      <Button variant="outlined" aria-pressed={choice === 'granted'} onClick={() => choose('granted')}>
        Izinkan
      </Button>
    </>
  );

  return (
    <>
      <Link
        component="button"
        type="button"
        aria-haspopup="dialog"
        variant="body2"
        color="inherit"
        onClick={() => setOpen(true)}
        sx={{ minHeight: 44 }}
      >
        {title}
      </Link>

      {!choice && !open && (
        <Paper
          component="aside"
          aria-labelledby="analytics-banner-title"
          elevation={8}
          sx={{
            position: 'fixed',
            zIndex: 'appBar',
            left: '50%',
            bottom: { xs: 'calc(68px + env(safe-area-inset-bottom, 0px))', sm: 16 },
            transform: 'translateX(-50%)',
            width: 'min(640px, calc(100% - 24px))',
            maxHeight: 'calc(100dvh - 92px)',
            overflowY: 'auto',
            p: 2,
            bgcolor: 'background.paper',
          }}
        >
          <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} spacing={1.5}>
            <div>
              <Typography id="analytics-banner-title" variant="subtitle2" component="h2">{title}</Typography>
              <Typography variant="body2">{description}</Typography>
            </div>
            <Stack direction="row" justifyContent="flex-end" spacing={1}>
              {actions}
            </Stack>
          </Stack>
        </Paper>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        aria-labelledby="analytics-dialog-title"
        aria-describedby="analytics-dialog-description"
        sx={{ zIndex: 10002 }}
      >
        <DialogTitle id="analytics-dialog-title">{title}</DialogTitle>
        <DialogContent>
          <DialogContentText id="analytics-dialog-description">
            {description} {choice === 'granted' && 'Saat ini: diizinkan.'}{choice === 'denied' && 'Saat ini: ditolak.'}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ flexWrap: 'wrap' }}>
          <Button onClick={() => setOpen(false)}>Tutup</Button>
          {actions}
        </DialogActions>
      </Dialog>
    </>
  );
}
