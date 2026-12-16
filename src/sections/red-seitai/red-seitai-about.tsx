import { m } from 'framer-motion';
// @mui
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Unstable_Grid2';
import Typography from '@mui/material/Typography';
// components
import { MotionViewport, varFade } from 'src/components/animate';
// hooks
import { useSectionContent } from 'src/hooks/use-page-content';

// ----------------------------------------------------------------------

const RED = '#DF2026';
const BLACK = '#060606';

// ----------------------------------------------------------------------

export default function RedSeitaiAbout() {
  const content = useSectionContent('red-seitai', 'about');
  return (
    <Box
      sx={{
        bgcolor: BLACK,
        py: { xs: 10, md: 15 },
        borderTop: `1px solid ${alpha(RED, 0.15)}`,
      }}
    >
      <Container component={MotionViewport}>
        <Grid container spacing={{ xs: 6, md: 10 }} alignItems="center">

          {/* LEFT — TEXT */}
          <Grid xs={12} md={8}>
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
                  mb: 4,
                }}
              >
                {content.title}{' '}
                <Box component="span" sx={{ color: RED, fontStyle: 'italic', display: 'block' }}>
                  {content.title_highlight}
                </Box>
              </Typography>

              <Stack spacing={3}>
                <Typography sx={{ color: alpha('#fff', 0.6), fontSize: '0.9rem', lineHeight: 1.9 }}>
                  {content.paragraph1}
                </Typography>

                <Typography sx={{ color: alpha('#fff', 0.6), fontSize: '0.9rem', lineHeight: 1.9 }}>
                  {content.paragraph2}
                </Typography>

                <Typography sx={{ color: alpha('#fff', 0.6), fontSize: '0.9rem', lineHeight: 1.9 }}>
                  {content.paragraph3}
                </Typography>
              </Stack>
            </m.div>
          </Grid>

        </Grid>
      </Container>
    </Box>
  );
}
