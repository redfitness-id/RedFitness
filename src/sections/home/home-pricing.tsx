import { normalizePhone } from 'src/sections/clubs/whatsapp-routing';
import { useState, useEffect } from 'react';
import { m } from 'framer-motion';
// @mui
import { alpha, useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Unstable_Grid2';
import Stack from '@mui/material/Stack';
import Link from '@mui/material/Link';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
// hooks
import { useResponsive } from 'src/hooks/use-responsive';
// components
import Iconify from 'src/components/iconify';
import { MotionViewport, varFade } from 'src/components/animate';
// utils
import { supabase } from 'src/utils/supabase';

import { clubPath, getClubPageById } from 'src/content/club-pages.mjs';
import { RouterLink } from 'src/routes/components';
import { analytics } from 'src/analytics/gtm';

// ----------------------------------------------------------------------

const RED = '#DF2026';
const RED_DARK = '#A8171C';
const BLACK = '#060606';

// ----------------------------------------------------------------------

type Club = { id: string; name: string; city: string; whatsapp_number: string };

export default function HomeAppAndSocial() {
  const theme = useTheme();
  const mdUp = useResponsive('up', 'md');
  const [clubs, setClubs] = useState<Club[]>([]);

  useEffect(() => {
    supabase
      .from('clubs')
      .select('id, name, city, whatsapp_number')
      .not('whatsapp_number', 'is', null)
      .order('id')
      .then(({ data }) => { if (data) setClubs(data as Club[]); });
  }, []);

  const handleWhatsApp = (clubId: string, number: string, message: string) => {
    const phone = normalizePhone(number);
    if (!phone) return;
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    analytics.whatsappClick(url, clubId);
  };

  const renderWhatsAppSection = (
    <Grid container spacing={{ xs: 4, md: 10 }} alignItems="center" sx={{ mb: { xs: 12, md: 16 } }}>
      {/* Left */}
      <Grid xs={12} md={5}>
        <m.div variants={varFade().inLeft}>
          <Stack spacing={4}>
            <Box>
              {/* Overline */}
              <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
                <Box sx={{ width: 28, height: 2, bgcolor: RED, flexShrink: 0 }} />
                <Typography
                  lang="id"
                  sx={{
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    letterSpacing: 4,
                    textTransform: 'uppercase',
                    color: '#FF8588',
                    fontFamily: 'monospace',
                  }}
                >
                  Hubungi Kami
                </Typography>
              </Stack>

              {/* Heading */}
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
                  fontSize: { xs: '2.5rem', md: '4rem' },
                }}
              >
                Hubungi Klub <br />
                <Box component="span" sx={{ color: RED, fontStyle: 'italic', display: 'block' }}>
                  via WhatsApp
                </Box>
              </Typography>
              <Typography lang="id" sx={{ color: alpha('#fff', 0.6), lineHeight: 1.85, fontSize: '0.88rem' }}>
                Pilih klub untuk menanyakan biaya membership atau pilihan sesi Personal Training.
              </Typography>
            </Box>

          </Stack>
        </m.div>
      </Grid>

      {/* Right — WA Cards */}
      <Grid xs={12} md={7}>
        <Stack spacing={2.5}>
          {clubs.filter((club) => normalizePhone(club.whatsapp_number)).map(club => ({ club, detail: getClubPageById(club.id) })).map(({ club, detail }) => (
            <m.div key={club.id} variants={varFade({ distance: 30 }).inRight}>
              <Box
                sx={{
                  p: { xs: 2.5, md: 3 },
                  borderRadius: 0,
                  border: `1px solid ${alpha('#fff', 0.06)}`,
                  bgcolor: alpha('#fff', 0.02),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 2,
                  transition: 'border-color 0.25s, background 0.25s',
                  '&:hover': {
                    borderColor: alpha(RED, 0.35),
                    bgcolor: alpha(RED, 0.03),
                  },
                }}
              >
                <Stack direction="row" alignItems="center" spacing={2.5} sx={{ flex: 1 }}>
                  <Box
                    sx={{
                      width: 52,
                      height: 52,
                      borderRadius: 0,
                      bgcolor: 'transparent',
                      border: `1px solid ${alpha(RED, 0.2)}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Iconify icon="solar:buildings-2-bold-duotone" width={26} sx={{ color: RED }} />
                  </Box>
                  <Box>
                    <Typography variant="subtitle1" sx={{ color: 'common.white', fontWeight: 800, mb: 0.25, textTransform: 'uppercase', fontFamily: "'Poppins', sans-serif", fontSize: '0.95rem' }}>
                      {detail ? <Link component={RouterLink} href={clubPath(detail)} preserveCampaignSearch color="inherit">{club.name}</Link> : club.name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: alpha('#fff', 0.45), lineHeight: 1.6, fontSize: '0.8rem' }}>
                      {club.city}
                    </Typography>
                  </Box>
                </Stack>

                <Button
                  variant="contained"
                  size="small"
                  onClick={() => handleWhatsApp(club.id, club.whatsapp_number, `Halo Red Fitness ${club.name}! Saya ingin bertanya informasi lebih lanjut.`)}
                  startIcon={<Iconify icon="ic:baseline-whatsapp" width={18} />}
                  sx={{
                    bgcolor: RED,
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: '0.68rem',
                    letterSpacing: 1.5,
                    px: 2.5,
                    py: 1.25,
                    borderRadius: 0,
                    whiteSpace: 'nowrap',
                    textTransform: 'uppercase',
                    fontFamily: 'monospace',
                    boxShadow: 'none',
                    flexShrink: 0,
                    '&:hover': { bgcolor: RED_DARK, boxShadow: 'none' },
                  }}
                >
                  Chat {club.name}
                </Button>
              </Box>
            </m.div>
          ))}

          <m.div variants={varFade().inUp}>
            <Stack direction="row" alignItems="center" spacing={1.5} sx={{ px: 0.5, mt: 1 }}>
              <Iconify icon="solar:shield-check-bold-duotone" width={18} sx={{ color: alpha('#fff', 0.25) }} />
              <Typography variant="caption" sx={{ color: alpha('#fff', 0.6), lineHeight: 1.6, fontSize: '0.75rem' }}>
                Tanyakan jam buka klub sebelum datang, terutama saat hari libur.
              </Typography>
            </Stack>
          </m.div>
        </Stack>
      </Grid>
    </Grid>
  );

  return (
    <Box sx={{ bgcolor: BLACK, py: { xs: 10, md: 15 }, overflow: 'hidden', color: 'common.white' }}>
      <Container component={MotionViewport}>
        {renderWhatsAppSection}
      </Container>

      <Container maxWidth={false} sx={{ px: { xs: 0, md: 0 } }}>
      </Container>
    </Box>
  );
}