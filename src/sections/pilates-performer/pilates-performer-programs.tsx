import { m } from 'framer-motion';
// @mui
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
// components
import { MotionViewport, varFade } from 'src/components/animate';
// hooks
import { useSectionContent } from 'src/hooks/use-page-content';

import InquiryInfoLink from 'src/routes/components/inquiry-info-link';

// ----------------------------------------------------------------------

const RED = '#DF2026';
const BLACK = '#060606';

// ----------------------------------------------------------------------

export default function PilatesPerformerPrograms() {
  const content = useSectionContent('pilates-performer', 'programs');
  return (
    <Box id="pilates-programs"
      sx={{ scrollMarginTop: 100,
        bgcolor: '#080808',
        py: { xs: 10, md: 15 },
        borderTop: `1px solid ${alpha(RED, 0.15)}`,
        borderBottom: `1px solid ${alpha(RED, 0.15)}`,
      }}
    >
      <Container component={MotionViewport}>
        {/* HEADER */}
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          alignItems={{ md: 'flex-end' }}
          justifyContent="space-between"
          spacing={3}
          sx={{ mb: 8 }}
        >
          <Box>
            <m.div variants={varFade().inLeft}>
              <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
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
              </Stack>

              <Typography
                variant="h2"
                sx={{
                  color: '#fff',
                  fontWeight: 800,
                  textTransform: 'uppercase',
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
            </m.div>
          </Box>

          <m.div variants={varFade().inRight}>
            <Typography sx={{ color: alpha('#fff', 0.5), maxWidth: 360, fontSize: '0.875rem', lineHeight: 1.8 }}>
              {content.subtitle}
            </Typography>
          </m.div>
        </Stack>

        {/* CTA */}
        <Box sx={{ textAlign: 'center', mt: 10 }}>
          <Typography variant="body2" sx={{ mt: 2, color: alpha('#fff', 0.72) }}>
            Pilih klub untuk menanyakan format, jadwal, dan ketersediaan sesi Pilates Performer.
          </Typography>
          <Button component={InquiryInfoLink} href="/clubs" service="pilates" variant="outlined" sx={{ mt: 2 }}>
            Tanya Reformer Pilates
          </Button>
        </Box>
      </Container>
    </Box>
  );
}
