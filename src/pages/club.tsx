import { Link as LocationLink, useLocation } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { clubMapUrl, getClubPage } from 'src/content/club-pages.mjs';
import { RouterLink } from 'src/routes/components';
import { getCampaignSearch } from 'src/routes/campaign-search';
import { clubServiceLinks, inquiryService } from 'src/sections/clubs/whatsapp-routing';
import ClubWhatsAppInquiry from 'src/sections/clubs/club-whatsapp-inquiry';

export default function ClubPage() {
  const { pathname, search } = useLocation();
  const club = getClubPage(pathname.replace(/\/+$/, '').toLowerCase());
  if (!club) {
    return (
      <Container sx={{ py: 8 }}>
        <Typography component="h1" variant="h3">Klub tidak ditemukan</Typography>
        <Link component={RouterLink} href="/clubs" preserveCampaignSearch>Lihat semua klub</Link>
      </Container>
    );
  }

  const serviceLinks = clubServiceLinks(club.contactKey);
  const serviceParam = new URLSearchParams(search).get('service');
  const service = inquiryService(serviceParam ?? 'membership');
  const directorySearch = new URLSearchParams(getCampaignSearch(search));
  if (service) directorySearch.set('service', service);
  directorySearch.set('club', club.contactKey);

  return (
    <Box sx={{ bgcolor: '#080808', color: '#fff', pb: 6 }}>
      <Container sx={{ py: { xs: 5, md: 9 } }}>
        <Link component={LocationLink} to={{ pathname: "/clubs", search: directorySearch.toString(), hash: "club-inquiry" }} color="inherit">Lihat semua klub</Link>
        <Box sx={{
          display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) minmax(0, 1fr)' },
          alignItems: 'center', gap: { xs: 3, md: 6 }, mt: 3,
        }}>
          <Stack spacing={2} alignItems="flex-start">
            <Typography variant="overline" sx={{ color: '#ff7b80' }}>{club.city}</Typography>
            <Typography component="h1" variant="h2" sx={{ fontWeight: 800 }}>{club.name}</Typography>
            <Typography component="h2" variant="h5">Alamat dan petunjuk arah</Typography>
            <Typography sx={{ color: '#ddd' }}>{club.address}</Typography>
            <ClubWhatsAppInquiry key={club.id} clubKey={club.contactKey} />
            <Button variant="outlined" href={clubMapUrl(club)} target="_blank" rel="noopener noreferrer">
              Buka Google Maps
            </Button>
          </Stack>
          <Box component="img" src={club.image_url} alt={club.name}
            sx={{ width: 1, aspectRatio: '16 / 10', objectFit: 'cover', display: 'block' }} />
        </Box>
        {serviceLinks.length > 0 && (
          <Box component="section" sx={{ mt: 4 }}>
            <Typography component="h2" variant="h5">Informasi layanan</Typography>
            <Box component="ul" sx={{ pl: 3 }}>
              {serviceLinks.map(({ href, label }) => (
                <li key={href}><Link component={RouterLink} href={href} preserveCampaignSearch color="inherit">{label}</Link></li>
              ))}
            </Box>
          </Box>
        )}
      </Container>
    </Box>
  );
}
