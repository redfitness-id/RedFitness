import { useEffect, useState } from 'react';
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
// components
import Image from 'src/components/image';
import Iconify from 'src/components/iconify';
import { supabase } from 'src/utils/supabase';
import { clubMapUrl, clubPages, clubPath, getClubPageById } from 'src/content/club-pages.mjs';
import { Link as DetailLink, useLocation } from 'react-router-dom';
import { getCampaignSearch } from 'src/routes/campaign-search';
import InquiryInfoLink from 'src/routes/components/inquiry-info-link';
import { eligibleClubs, inquiryService, services } from './whatsapp-routing';

// ----------------------------------------------------------------------

const RED = '#DF2026';
const BLACK = '#060606';

type DirectoryClub = Pick<(typeof clubPages)[number], 'id' | 'name' | 'city' | 'address' | 'image_url'>;

const refreshTimeoutMs = 5000;
const directoryFields = 'id,name,city,address,image_url';

const directoryText = (value: unknown) => typeof value === 'string' ? value.trim() : '';

const inquiryServices = (Object.keys(services) as (keyof typeof services)[]).map(service => ({
  label: services[service],
  clubKeys: new Set(eligibleClubs(service).map(club => club.key)),
}));

function mergeDirectory(data: unknown[]) {
  const directory = new Map<string, DirectoryClub>(clubPages.map(club => [club.id, club]));

  for (const row of data) {
    if (typeof row !== 'object' || row === null) continue;
    const fields = row as Record<string, unknown>;
    const id = directoryText(fields.id);
    const name = directoryText(fields.name);
    const address = directoryText(fields.address);
    if (!id || !name || !address) continue;

    const snapshot = getClubPageById(id);
    if (!snapshot) continue;

    directory.set(id, {
      id,
      name,
      address,
      city: directoryText(fields.city) || snapshot.city,
      image_url: directoryText(fields.image_url) || snapshot.image_url,
    });
  }

  return Array.from(directory.values());
}

export default function ClubsGrid() {
  const { search: locationSearch } = useLocation();
  const routeService = inquiryService(new URLSearchParams(locationSearch).get('service'));
  const detailSearch = new URLSearchParams(getCampaignSearch(locationSearch));
  if (routeService) detailSearch.set('service', routeService);

  const [clubs, setClubs] = useState<DirectoryClub[]>(clubPages);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const request = new AbortController();
    const timeout = window.setTimeout(() => request.abort(), refreshTimeoutMs);

    const refreshClubs = async () => {
      try {
        const { data, error } = await supabase.from('clubs').select(directoryFields).abortSignal(request.signal);
        if (request.signal.aborted || error || !Array.isArray(data)) return;

        // Keep the verified branches in their original positions even if the response is partial.
        setClubs(mergeDirectory(data));
      } catch {
        // The verified directory is already visible when the refresh fails.
      } finally {
        window.clearTimeout(timeout);
      }
    };

    void refreshClubs();
    return () => {
      request.abort();
      window.clearTimeout(timeout);
    };
  }, []);

  const query = search.trim().toLowerCase();
  const matchingClubs = clubs
    .filter(club => [club.name, club.city, club.address].some(value => value.toLowerCase().includes(query)))
    .map(club => {
      const detail = getClubPageById(club.id);
      const serviceLabels = detail ? inquiryServices
        .filter(({ clubKeys }) => clubKeys.has(detail.contactKey))
        .map(({ label }) => label) : [];
      return { club, serviceLabels, detail };
    });

  return (
    <Box id="club-locations" sx={{ scrollMarginTop: 100, bgcolor: BLACK, py: { xs: 10, md: 15 }, color: '#fff', borderTop: `1px solid ${alpha(RED, 0.15)}` }}>
      <Container>
        {/* HEADER & SEARCH */}
        <Stack spacing={5} sx={{ mb: 8 }} alignItems="center">
          <Box>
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
          </Box>

          <Typography variant="body2" sx={{ textAlign: 'center', maxWidth: 520 }}>
            Cari nama klub, kota, atau alamat. Tanyakan pilihan{' '}
            <Link component={InquiryInfoLink} href="/membership" color="inherit">membership</Link>,{' '}
            <Link component={InquiryInfoLink} href="/personal-training" color="inherit">Personal Training</Link> atau{' '}
            <Link component={InquiryInfoLink} href="/pilates-performer" color="inherit">Pilates Performer</Link> langsung ke klub pilihanmu.
          </Typography>
          <Box>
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
          </Box>
        </Stack>

        <Grid container spacing={3}>
          {matchingClubs.length === 0 && (
            <Grid xs={12}>
              <Typography role="status">Belum ada klub yang cocok dengan pencarianmu.</Typography>
            </Grid>
          )}
          {matchingClubs.map(({ club, serviceLabels, detail }) => (
            <Grid key={club.id} xs={12} sm={6} md={3}>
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
                    src={club.image_url || undefined}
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
                  <Link
                    href={clubMapUrl(club)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Cari alamat ${club.name} di Google Maps (tab baru)`}
                    variant="body2"
                    sx={{ alignSelf: 'flex-start', color: '#fff' }}
                  >
                    Cari Alamat di Google Maps
                  </Link>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
