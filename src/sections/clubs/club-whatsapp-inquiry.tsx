import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { analytics } from 'src/analytics/gtm';

import { clubContacts, eligibleClubs, inquiryServiceIds, Service, services, whatsappUrl } from './whatsapp-routing';

const availableServices = (Object.keys(services) as Service[]).filter(service => eligibleClubs(service).length);

export default function ClubWhatsAppInquiry({ clubKey }: { clubKey?: string }) {
  const fixedClub = clubContacts.find(contact => contact.key === clubKey && contact.active);
  const serviceOptions = fixedClub ? availableServices.filter(option => fixedClub.services.includes(option)) : availableServices;
  const { search, hash } = useLocation();
  const inquiryRef = useRef<HTMLElement>(null);
  const requestedService = new URLSearchParams(search).get('service');
  const initialService = serviceOptions.find(option => option === requestedService) ?? '';
  const [service, setService] = useState<Service | ''>(initialService);
  const [clubName, setClubName] = useState('');
  const clubs = service ? eligibleClubs(service) : [];
  const club = fixedClub ?? clubs.find(contact => contact.name === clubName);
  const url = club && service ? whatsappUrl(club, service) : null;

  useEffect(() => {
    setService(initialService);
    setClubName('');
  }, [initialService]);

  useEffect(() => {
    if (hash !== '#club-inquiry') return undefined;

    const frame = window.requestAnimationFrame(() => inquiryRef.current?.scrollIntoView());
    return () => window.cancelAnimationFrame(frame);
  }, [hash]);

  if (!serviceOptions.length) return null;

  return (
    <Container component="section" ref={inquiryRef} id="club-inquiry" maxWidth="md" sx={{ py: { xs: 4, md: 6 }, scrollMarginTop: 100 }}>
      <Stack spacing={2}>
        <Typography variant="h4" component="h2">Hubungi Klub via WhatsApp</Typography>
        {fixedClub && <Typography>{serviceOptions.map(option => services[option]).join(" · ")}</Typography>}
        <Stack
          spacing={{ xs: 2, sm: 0 }}
          sx={{
            display: { sm: 'grid' },
            gridTemplateColumns: { sm: fixedClub ? 'minmax(0, 1fr) 180px' : 'minmax(0, 1fr) minmax(0, 1fr) 180px' },
            gap: { sm: 2 },
          }}
        >
          <TextField
            select
            fullWidth
            label="Pilih layanan"
            value={service}
            onChange={event => {
              const selected = serviceOptions.find(option => option === event.target.value);
              setService(selected ?? '');
              setClubName('');
            }}
          >
            {serviceOptions.map(option => (
              <MenuItem key={option} value={option}>{services[option]}</MenuItem>
            ))}
          </TextField>
          {!fixedClub && <TextField
            select
            fullWidth
            disabled={!service}
            label="Pilih klub"
            value={clubName}
            onChange={event => setClubName(event.target.value)}
          >
            {clubs.map(contact => (
              <MenuItem key={contact.name} value={contact.name}>{contact.name}</MenuItem>
            ))}
          </TextField>}
          {url && club && service && (
            <Button
              variant="contained"
              href={url}
              onClick={() => analytics.clubInquiryClick(url, club.name, club.key, services[service], inquiryServiceIds[service])}
              target="_blank"
              rel="noopener noreferrer"
              sx={{
                whiteSpace: 'nowrap',
                minHeight: { sm: 56 },
                fontWeight: { sm: 700 },
                '&.Mui-focusVisible': {
                  outline: { sm: '2px solid currentColor' },
                  outlineOffset: { sm: -4 },
                },
              }}
            >
              Buka WhatsApp
            </Button>
          )}
        </Stack>
      </Stack>
    </Container>
  );
}
