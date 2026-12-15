import { m } from 'framer-motion';
// @mui
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
// components
import Iconify from 'src/components/iconify';
import { MotionViewport, varFade } from 'src/components/animate';
// hooks
import { useSectionContent } from 'src/hooks/use-page-content';

import InquiryInfoLink from 'src/routes/components/inquiry-info-link';

// ----------------------------------------------------------------------

const RED = '#DF2026';
const BLACK = '#060606';

// ----------------------------------------------------------------------

export default function RedSeitaiTreatments() {
  const content = useSectionContent('red-seitai', 'treatments');
  return (
    <Box id="seitai-treatments"
      sx={{ scrollMarginTop: 100,
        bgcolor: '#080808',
        py: { xs: 10, md: 15 },
        borderTop: `1px solid ${alpha(RED, 0.15)}`,
        borderBottom: `1px solid ${alpha(RED, 0.15)}`,
      }}
    >
      <Container component={MotionViewport}>
        {/* HEADER */}
        <Box sx={{ textAlign: 'center', mb: 10 }}>
          <m.div variants={varFade().inDown}>
            <Stack direction="row" alignItems="center" justifyContent="center" spacing={1.5} sx={{ mb: 2 }}>
              <Box sx={{ width: 28, height: 2, bgcolor: RED }} />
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
                {content.eyebrow}
              </Typography>
              <Box sx={{ width: 28, height: 2, bgcolor: RED }} />
            </Stack>

            <Typography
              variant="h2"
              sx={{
                color: '#fff',
                fontWeight: 800,
                textTransform: 'uppercase',
                mb: 3,
                fontFamily: "'Poppins', sans-serif",
                letterSpacing: -2,
                lineHeight: 0.9,
              }}
            >
              {content.title}{' '}
              <Box component="span" sx={{ color: RED, fontStyle: 'italic' }}>
                {content.title_highlight}
              </Box>
            </Typography>

            <Typography sx={{ color: alpha('#fff', 0.55), maxWidth: 480, mx: 'auto', fontSize: '0.9rem', lineHeight: 1.8 }}>
              {content.description}
            </Typography>
          </m.div>
        </Box>

        {/* CTA */}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center" sx={{ mt: 10, textAlign: 'center' }}>

          <m.div variants={varFade().inUp}>
            <Typography variant="body2" sx={{ mb: 2, color: alpha('#fff', 0.72) }}>
              Direktori klub memuat alamat RED FITNESS. Informasi ketersediaan dan pemesanan RED Seitai belum tersedia di direktori ini.
            </Typography>
            <Button
              component={InquiryInfoLink}
              href="/clubs"
              variant="outlined"
              size="large"
              startIcon={<Iconify icon="solar:map-point-bold" />}
              sx={{
                color: '#fff',
                borderColor: alpha('#fff', 0.2),
                borderRadius: 0,
                px: 6,
                py: 1.75,
                fontSize: '0.72rem',
                fontWeight: 800,
                letterSpacing: 2,
                textTransform: 'uppercase',
                fontFamily: 'monospace',
                '&:hover': { borderColor: RED, color: RED, bgcolor: alpha(RED, 0.06) },
              }}
            >
              Lihat Direktori Klub
            </Button>
          </m.div>
        </Stack>
      </Container>
    </Box>
  );
}
