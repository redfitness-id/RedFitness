import { useLocation } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { clubMapUrl, getClubPage } from 'src/content/club-pages.mjs';
import { RouterLink } from 'src/routes/components';
import ClubWhatsAppInquiry from 'src/sections/clubs/club-whatsapp-inquiry';

export default function ClubPage() {
  const { pathname } = useLocation();
  const club = getClubPage(pathname.replace(/\/+$/, '').toLowerCase());
  if (!club) {
    return (
      <Container sx={{ py: 8 }}>
        <Typography component="h1" variant="h3">Klub tidak ditemukan</Typography>
        <Link component={RouterLink} href="/clubs" preserveCampaignSearch>Lihat semua klub</Link>
      </Container>
    );
  }

  return (
    <Box sx={{ bgcolor: '#080808', color: '#fff', pb: 6 }}>
      <Container sx={{ py: { xs: 5, md: 9 } }}>
        <Link component={RouterLink} href="/clubs" preserveCampaignSearch color="inherit">Lihat semua klub</Link>
        <Box sx={{
          display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) minmax(0, 1fr)' },
          alignItems: 'center', gap: { xs: 3, md: 6 }, mt: 3,
        }}>
          <Stack spacing={2} alignItems="flex-start">
            <Typography variant="overline" sx={{ color: '#ff7b80' }}>{club.city}</Typography>
            <Typography component="h1" variant="h2" sx={{ fontWeight: 800 }}>{club.name}</Typography>
            <Typography component="h2" variant="h5">Alamat dan petunjuk arah</Typography>
            <Typography sx={{ color: '#ddd' }}>{club.address}</Typography>
            <Button variant="outlined" href={clubMapUrl(club)} target="_blank" rel="noopener noreferrer">
              Buka Google Maps
            </Button>
          </Stack>
          <Box component="img" src={club.image_url} alt={club.name}
            sx={{ width: 1, aspectRatio: '16 / 10', objectFit: 'cover', display: 'block' }} />
        </Box>
      </Container>
      <ClubWhatsAppInquiry key={club.id} clubKey={club.contactKey} />
    </Box>
  );
}
