import { m } from 'framer-motion';
// @mui
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Unstable_Grid2';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
// routes
import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';
// _mock
import { _socials } from 'src/_mock';
// components
import Logo from 'src/components/logo';
import Iconify from 'src/components/iconify';
import { MotionViewport, varFade } from 'src/components/animate';

// ----------------------------------------------------------------------

const RED = '#DF2026';
const RED_DARK = '#A8171C';
const BLACK = '#060606';

const NAV_LINKS = [
  {
    headline: 'MEMBERSHIP',
    children: [
      { name: 'Membership', href: paths.about },
    ],
  },
  {
    headline: 'KLUB & KELAS',
    children: [
      { name: 'Classes', href: paths.classes },
      { name: 'Cari Klub', href: paths.clubs },
      { name: 'Jadwal Kelas', href: paths.timetable },
      { name: 'Artikel', href: paths.articles },
    ],
  },
  {
    headline: 'RED FITNESS',
    children: [
      { name: 'Tentang Membership', href: paths.about },
      { name: 'Kegiatan', href: paths.highlight },
    ],
  },
  {
    headline: 'HUBUNGI KAMI',
    children: [
      { name: 'Personal Training', href: paths.contact },
      { name: 'Careers', href: paths.career },
    ],
  },
];

// ----------------------------------------------------------------------

export default function Footer() {
  return (
    <Box
      component="footer"
      sx={{
        position: 'relative',
        bgcolor: BLACK,
        color: 'common.white',
        pt: { xs: 10, md: 12 },
        pb: 5,
        borderTop: `1px solid ${alpha(RED, 0.2)}`,
      }}
    >
      <Container component={MotionViewport}>
        <Grid container spacing={{ xs: 4, md: 8 }} justifyContent="space-between">
          
          {/* BAGIAN KIRI: NEWSLETTER / SUBSCRIBE */}
          <Grid xs={12} md={4}>
            <m.div variants={varFade().inUp}>
              {/* Logo Diperbesar */}
              <Box 
                sx={{ 
                  transform: { xs: 'scale(1.1)', md: 'scale(1.25)' }, 
                  transformOrigin: 'left center', 
                  mb: 4,
                  display: 'inline-block'
                }}
              >
                <Logo />
              </Box>
              
            </m.div>
          </Grid>

          {/* BAGIAN KANAN: NAVIGATION LINKS */}
          <Grid xs={12} md={7}>
            <m.div variants={varFade().inUp}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={5} justifyContent="space-between">
                {NAV_LINKS.map((list) => (
                  <Stack key={list.headline} spacing={2.5}>
                    <Typography 
                      variant="overline" 
                      sx={{ 
                        fontWeight: 800, 
                        letterSpacing: 1.5, 
                        fontFamily: 'monospace',
                        color: 'common.white'
                      }}
                    >
                      {list.headline}
                    </Typography>

                    <Stack spacing={1.5}>
                      {list.children.map((link) => (
                        <Link
                          key={link.name}
                          component={RouterLink}
                          href={link.href}
                          preserveCampaignSearch
                          color="inherit"
                          variant="body2"
                          sx={{ 
                            color: alpha('#fff', 0.6),
                            textDecoration: 'none',
                            transition: 'color 0.2s',
                            '&:hover': { color: RED } 
                          }}
                        >
                          {link.name}
                        </Link>
                      ))}
                    </Stack>
                  </Stack>
                ))}
              </Stack>
            </m.div>
          </Grid>
        </Grid>

        <Divider sx={{ my: { xs: 6, md: 8 }, borderColor: alpha('#fff', 0.08) }} />

        {/* BOTTOM FOOTER: SOCIALS & COPYRIGHT */}
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          justifyContent="space-between"
          alignItems="center"
          spacing={3}
        >
          <Typography variant="caption" sx={{ color: alpha('#fff', 0.6), textAlign: { xs: 'center', md: 'left' } }}>
            © {new Date().getFullYear()} RED FITNESS.
          </Typography>

          <Stack direction="row" spacing={0.5}>
            {[
              ['Facebook', 'eva:facebook-fill'],
              ['Instagram', 'ant-design:instagram-filled'],
              ['YouTube', 'ant-design:youtube-filled'],
            ].map(([name, icon]) => (
              <IconButton 
                key={icon}
                aria-label={name}
                disabled
                sx={{ 
                  color: alpha('#fff', 0.4), 
                  transition: 'color 0.2s',
                  '&:hover': { color: RED } 
                }}
              >
                <Iconify icon={icon} width={20} />
              </IconButton>
            ))}
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}