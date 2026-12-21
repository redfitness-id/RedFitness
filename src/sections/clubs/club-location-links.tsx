import { Link as RouterLink, useLocation } from 'react-router-dom';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { clubPages, clubPath } from 'src/content/club-pages.mjs';
import { getCampaignSearch } from 'src/routes/campaign-search';
import { eligibleClubs, type Service } from './whatsapp-routing';

export default function ClubLocationLinks({ service }: { service: Service }) {
  const { search } = useLocation();
  const query = new URLSearchParams(getCampaignSearch(search));
  query.set('service', service);
  const eligible = new Set(eligibleClubs(service).map(club => club.key));
  const clubs = clubPages.filter(club => eligible.has(club.contactKey));

  return (
    <Container component="section" sx={{ py: { xs: 4, md: 6 } }}>
      <Typography component="h2" variant="h5" sx={{ mb: 2 }}>Lokasi klub RED FITNESS</Typography>
      <Stack component="ul" direction="row" flexWrap="wrap" gap={2} sx={{ m: 0, p: 0, listStyle: 'none' }}>
        {clubs.map(club => (
          <li key={club.id}>
            <Link component={RouterLink} to={{ pathname: clubPath(club), search: query.toString(), hash: 'club-inquiry' }} color="inherit">
              {club.name}
            </Link>
          </li>
        ))}
      </Stack>
    </Container>
  );
}
