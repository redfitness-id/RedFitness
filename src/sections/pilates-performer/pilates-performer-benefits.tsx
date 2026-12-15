import { m } from 'framer-motion';
// @mui
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
// components
import { MotionViewport, varFade } from 'src/components/animate';
// hooks
import { useSectionContent } from 'src/hooks/use-page-content';

// ----------------------------------------------------------------------

const RED = '#DF2026';
const BLACK = '#060606';

// ----------------------------------------------------------------------

export default function PilatesPerformerBenefits() {
  const content = useSectionContent('pilates-performer', 'benefits');
  return (
    <Box
      sx={{
        bgcolor: BLACK,
        py: { xs: 10, md: 15 },
        borderTop: `1px solid ${alpha(RED, 0.15)}`,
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
              <Box component="span" sx={{ color: RED, fontStyle: 'italic', display: 'block' }}>
                {content.title_highlight}
              </Box>
            </Typography>

            <Typography sx={{ color: alpha('#fff', 0.55), maxWidth: 480, mx: 'auto', fontSize: '0.9rem', lineHeight: 1.8 }}>
              {content.description}
            </Typography>
          </m.div>
        </Box>

      </Container>
    </Box>
  );
}
