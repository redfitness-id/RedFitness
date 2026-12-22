import { useEffect, useState } from 'react';
import { m } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
// @mui
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Unstable_Grid2';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import CircularProgress from '@mui/material/CircularProgress';
// components
import Image from 'src/components/image';
import Iconify from 'src/components/iconify';
import { MotionViewport, varFade } from 'src/components/animate';
import { supabase } from 'src/utils/supabase';
import { clubPath, getClubPageById } from 'src/content/club-pages.mjs';
import { Link as DetailLink, useLocation } from 'react-router-dom';
import { getCampaignSearch } from 'src/routes/campaign-search';
import InquiryInfoLink from 'src/routes/components/inquiry-info-link';
import { eligibleClubs, inquiryService, services } from './whatsapp-routing';

// ----------------------------------------------------------------------

const RED = '#DF2026';
const BLACK = '#060606';

type DirectoryClub = {
  id: string;
  name: string;
  city: string | null;
  address: string | null;
  image_url: string;
};

const contactAliases: Record<string, string> = {
  'citra 8': 'citra 8 jkt',
  'green pramuka': 'green pramuka square',
};

const inquiryServices = (Object.keys(services) as (keyof typeof services)[]).map(service => ({
  label: services[service],
  clubs: new Set(eligibleClubs(service).map(club => club.name.toLowerCase())),
}));

export default function ClubsGrid() {
  const { search: locationSearch } = useLocation();
  const routeService = inquiryService(new URLSearchParams(locationSearch).get('service'));
  const detailSearch = new URLSearchParams(getCampaignSearch(locationSearch));
  if (routeService) detailSearch.set('service', routeService);

  const [clubs, setClubs] = useState<DirectoryClub[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchClubs = async () => {
      setIsLoading(true);
      const { data, error } = await supabase.from('clubs').select('*');
      
      if (!error && data) {
        setClubs(data);
      } else {
        console.error('Error fetching clubs:', error);
      }
      setIsLoading(false);
    };
    fetchClubs();
  }, []);

  const query = search.trim().toLowerCase();
  const matchingClubs = clubs
    .filter(club => [club.name, club.city, club.address].some(value =>
      typeof value === 'string' && value.toLowerCase().includes(query)
    ))
    .map(club => {
      const directoryName = (club.name ?? '').trim().toLowerCase().replace(/^red fitness\s+/, '');
      const contactName = contactAliases[directoryName] ?? directoryName;
      const serviceLabels = inquiryServices
        .filter(({ clubs: contacts }) => contacts.has(contactName))
        .map(({ label }) => label);
      return { club, serviceLabels, detail: getClubPageById(club.id) };
    });

  const directoryItems = clubs
    .filter(club => club.name?.trim() && club.address?.trim())
    .map((club, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'HealthClub',
        name: club.name.trim(),
        address: club.address?.trim(),
      },
    }));

  return (
    <Box id="club-locations" sx={{ scrollMarginTop: 100, bgcolor: BLACK, py: { xs: 10, md: 15 }, color: '#fff', borderTop: `1px solid ${alpha(RED, 0.15)}` }}>
      {directoryItems.length > 0 && (
        <Helmet>
          <script type="application/ld+json">{JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: 'RED FITNESS Gym Locations',
            itemListElement: directoryItems,
          })}</script>
        </Helmet>
      )}
      <Container component={MotionViewport}>
        
        {/* HEADER & SEARCH */}
        <Stack spacing={5} sx={{ mb: 8 }} alignItems="center">
          <m.div variants={varFade().inDown}>
             <Stack direction="row" alignItems="center" justifyContent="center" spacing={1.5} sx={{ mb: 2 }}>
              <Box sx={{ width: 28, height: 2, bgcolor: RED }} />
              <Typography sx={{ fontSize: '0.65rem', fontWeight: 800, letterSpacing: 4, textTransform: 'uppercase', color: RED, fontFamily: 'monospace' }}>
                Lokasi RED FITNESS
              </Typography>
              <Box sx={{ width: 28, height: 2, bgcolor: RED }} />
            </Stack>
            <Typography variant="h2" sx={{ fontWeight: 800, textTransform: 'uppercase', textAlign: 'center', fontFamily: "'Poppins', sans-serif", letterSpacing: -2, lineHeight: 0.9 }}>
              Alamat <Box component="span" sx={{ color: RED, fontStyle: 'italic' }}>Klub</Box>
            </Typography>
          </m.div>

          <Typography variant="body2" sx={{ textAlign: 'center', maxWidth: 520 }}>
            Cari nama klub, kota, atau alamat. Tanyakan pilihan{' '}
            <Link component={InquiryInfoLink} href="/membership" color="inherit">membership</Link>,{' '}
            <Link component={InquiryInfoLink} href="/personal-training" color="inherit">Personal Training</Link> atau{' '}
            <Link component={InquiryInfoLink} href="/pilates-performer" color="inherit">Pilates Performer</Link> langsung ke klub pilihanmu.
          </Typography>
          <m.div variants={varFade().inUp}>
            <TextField
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              inputProps={{ 'aria-label': 'Cari lokasi klub' }}
              placeholder="Cari nama, kota, atau alamat klub"
              variant="outlined"
              sx={{
                width: { xs: 1, md: 480 },
                '& .MuiOutlinedInput-root': {
                  color: '#fff',
                  fontFamily: 'monospace',
                  fontSize: '0.8rem',
                  bgcolor: '#080808', // Dark fill
                  borderRadius: 0, // Sharp
                  border: `1px solid ${alpha('#fff', 0.1)}`,
                  transition: 'all 0.3s',
                  '& fieldset': { border: 'none' },
                  '&:hover': { 
                      borderColor: alpha('#fff', 0.3) 
                  },
                  '&.Mui-focused': { 
                      borderColor: RED,
                  },
                },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Iconify icon="solar:settings-bold-duotone" width={24} sx={{ color: alpha('#fff', 0.4), mr: 1 }} />
                  </InputAdornment>
                ),
              }}
            />
          </m.div>
        </Stack>

        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
            <CircularProgress sx={{ color: RED }} />
          </Box>
        ) : (
          <Grid container spacing={3}>
            {matchingClubs.length === 0 && (
              <Grid xs={12}>
                <Typography role="status">
                  {clubs.length ? 'Belum ada klub yang cocok dengan pencarianmu.' : 'Lokasi klub belum bisa ditampilkan. Coba lagi nanti.'}
                </Typography>
              </Grid>
            )}
            {matchingClubs.map(({ club, serviceLabels, detail }, index) => (
              <Grid key={club.id || index} xs={12} sm={6} md={3}>
                <m.div 
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1, ease: 'easeOut' }}
                >
                  <Card
                    sx={{
                      bgcolor: '#080808',
                      borderRadius: 0, // Sharp
                      border: `1px solid ${alpha(RED, 0.15)}`,
                      borderLeft: `3px solid ${RED}`,
                      overflow: 'hidden',
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        transform: 'translateY(-8px)',
                        borderColor: alpha(RED, 0.5),
                        bgcolor: '#0c0c0c',
                        '& .club-img': { transform: 'scale(1.05)' },
                      }
                    }}
                  >
                    {/* Image Container */}
                    <Box sx={{ position: 'relative', pt: '65%', overflow: 'hidden' }}>
                      <Image
                        alt={club.name}
                        src={club.image_url} 
                        className="club-img"
                        sx={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          width: 1,
                          height: 1,
                          transition: 'transform 0.5s ease',
                        }}
                      />
                       {/* Overlay Gradien pada gambar agar tidak terlalu terang */}
                       <Box sx={{ position: 'absolute', top: 0, left: 0, width: 1, height: 1, background: `linear-gradient(to bottom, transparent 40%, ${BLACK} 100%)` }} />
                    </Box>

                    {/* Content Container */}
                    <Box sx={{ p: 3, flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', bgcolor: '#080808' }}>
                      <Box>
                          <Typography variant="overline" sx={{ color: RED, fontFamily: 'monospace', mb: 0.5, display: 'block', letterSpacing: 2 }}>
                            {club.city || 'LOCATION'}
                          </Typography>
                          <Typography variant="h5" component="h3" sx={{ fontWeight: 800, textTransform: 'uppercase', mb: 1, lineHeight: 1.1, fontFamily: "'Poppins', sans-serif" }}>
                            {detail ? <Link component={DetailLink} to={{ pathname: clubPath(detail), search: detailSearch.toString(), hash: routeService ? "club-inquiry" : "" }} color="inherit">{club.name}</Link> : club.name}
                          </Typography>
                          <Typography variant="caption" sx={{ color: alpha('#fff', 0.5), lineHeight: 1.5, mb: 3, display: 'block', fontFamily: 'monospace' }}>
                            {club.address}
                          </Typography>
                          {serviceLabels.length > 0 && (
                            <Typography variant="body2" sx={{ mb: 2 }}>
                              Layanan yang bisa ditanyakan: {serviceLabels.join(' · ')}
                            </Typography>
                          )}
                      </Box>
                      {typeof club.address === 'string' && club.address.trim() && (
                        <Link
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(club.address.trim())}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Cari alamat ${club.name} di Google Maps (tab baru)`}
                          variant="body2"
                          sx={{ alignSelf: 'flex-start', color: '#fff' }}
                        >
                          Cari Alamat di Google Maps
                        </Link>
                      )}
                    </Box>
                  </Card>
                </m.div>
              </Grid>
            ))}
          </Grid>
        )}
      </Container>
    </Box>
  );
}