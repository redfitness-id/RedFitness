import { m } from 'framer-motion';
// @mui
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Unstable_Grid2';
import Typography from '@mui/material/Typography';
// components
import Iconify from 'src/components/iconify';
import { MotionViewport, varFade } from 'src/components/animate';

// ----------------------------------------------------------------------

const RED = '#DF2026';
const BLACK = '#060606';

const PILLARS = [
  { title: 'Mobilitas', desc: 'Gerakan yang ingin kamu lakukan dengan lebih nyaman.', icon: 'solar:body-bold-duotone' },
  { title: 'Kontrol gerak', desc: 'Cara menjaga posisi tubuh saat mempelajari gerakan.', icon: 'solar:accessibility-bold-duotone' },
  { title: 'Kekuatan', desc: 'Pilihan latihan dan beban untuk dibahas dengan trainer.', icon: 'solar:dumbbell-large-bold-duotone' },
  { title: 'Kardio', desc: 'Jenis latihan dan intensitas yang sesuai dengan rutinitasmu.', icon: 'solar:heart-pulse-bold-duotone' },
];

export default function PersonalTrainingPillars() {
  return (
    <Box sx={{ bgcolor: BLACK, py: { xs: 10, md: 15 }, color: '#fff', borderTop: `1px solid ${alpha(RED, 0.15)}` }}>
      <Container component={MotionViewport}>
        
        {/* SECTION 1: 5 PILLARS */}
        <Grid container spacing={5} sx={{ mb: { xs: 10, md: 20 } }}>
          <Grid xs={12} md={4}>
            <m.div variants={varFade().inLeft}>
              <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
                  <Box sx={{ width: 28, height: 2, bgcolor: RED }} />
                  <Typography sx={{ fontSize: '0.65rem', fontWeight: 800, letterSpacing: 4, textTransform: 'uppercase', color: RED, fontFamily: 'monospace' }}>
                    Personal Training
                  </Typography>
              </Stack>
              <Typography variant="h2" sx={{ fontWeight: 800, textTransform: 'uppercase', lineHeight: 0.95, letterSpacing: -2, mb: 3, fontFamily: "'Poppins', sans-serif" }}>
                Fokus latihan <br />
                <Box component="span" sx={{ color: RED, fontStyle: 'italic' }}>yang bisa dibahas</Box>
              </Typography>
            </m.div>
          </Grid>

          <Grid xs={12} md={8}>
            <Grid container spacing={3}>
              {PILLARS.map((pillar, index) => (
                <Grid key={pillar.title} xs={12} sm={6} md={4}>
                  <m.div variants={varFade().inUp} transition={{ delay: index * 0.1 }} style={{ height: '100%' }}>
                    <Box sx={{ 
                      p: 4, 
                      height: '100%', 
                      bgcolor: '#080808',
                      border: `1px solid ${alpha('#fff', 0.05)}`,
                      borderTop: `3px solid transparent`,
                      borderRadius: 0, // Sharp
                      transition: 'all 0.3s',
                      '&:hover': { 
                          borderColor: alpha(RED, 0.2), 
                          borderTopColor: RED, 
                          bgcolor: '#0c0c0c',
                          transform: 'translateY(-5px)' 
                      }
                    }}>
                      <Iconify icon={pillar.icon} width={32} sx={{ color: RED, mb: 3 }} />
                      <Typography variant="h6" component="h3" sx={{ mb: 1.5, fontWeight: 800, fontFamily: "'Poppins', sans-serif" }}>{pillar.title}</Typography>
                      <Typography variant="body2" sx={{ color: alpha('#fff', 0.6), lineHeight: 1.7 }}>{pillar.desc}</Typography>
                    </Box>
                  </m.div>
                </Grid>
              ))}
            </Grid>
          </Grid>
        </Grid>

      </Container>
    </Box>
  );
}