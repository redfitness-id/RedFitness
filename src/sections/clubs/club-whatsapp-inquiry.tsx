import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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
  const navigate = useNavigate();
  const query = new URLSearchParams(search);
  const inquiryRef = useRef<HTMLElement>(null);
  const requestedService = query.get('service');
  const defaultService = fixedClub?.services.includes('membership') ? 'membership' : '';
  const service = serviceOptions.find(option => option === (requestedService ?? defaultService)) ?? '';
  const clubKeyFromUrl = query.get('club');
  const clubs = service ? eligibleClubs(service) : [];
  const club = fixedClub ?? clubs.find(contact => contact.key === clubKeyFromUrl);
  const url = club && service ? whatsappUrl(club, service) : null;

  function changeSelection(key: 'service' | 'club', value: string) {
    const next = new URLSearchParams(query);
    next.set(key, value);
    navigate({ search: next.toString(), hash }, { replace: true, preventScrollReset: true });
  }

  useEffect(() => {
    if (hash !== '#club-inquiry') return undefined;

    const frame = window.requestAnimationFrame(() => inquiryRef.current?.scrollIntoView());
    return () => window.cancelAnimationFrame(frame);
  }, [hash]);

  if (!serviceOptions.length) return null;

  return (
    <Container component="section" ref={inquiryRef} id="club-inquiry" maxWidth="md" disableGutters={Boolean(fixedClub)} sx={{ py: fixedClub ? 0 : { xs: 4, md: 6 }, scrollMarginTop: 100 }}>
      <Stack spacing={2}>
        <Typography variant={fixedClub ? "h5" : "h4"} component="h2">Hubungi Klub via WhatsApp</Typography>
        {fixedClub && requestedService && !service && (
          <Typography variant="body2">Pilih layanan yang tersedia di klub ini.</Typography>
        )}
        <Stack
          spacing={{ xs: 2, sm: 0 }}
          sx={{
            display: { sm: 'grid' },
            gridTemplateColumns: { sm: fixedClub ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 250px)' },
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
              if (selected) changeSelection('service', selected);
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
            value={club?.key ?? ''}
            onChange={event => changeSelection('club', event.target.value)}
          >
            {clubs.map(contact => (
              <MenuItem key={contact.name} value={contact.key}>{contact.name}</MenuItem>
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
                minHeight: { sm: 56 },
                fontWeight: { sm: 700 },
                '&.Mui-focusVisible': {
                  outline: { sm: '2px solid currentColor' },
                  outlineOffset: { sm: -4 },
                },
              }}
            >
              Tanya {services[service]} via WhatsApp
            </Button>
          )}
        </Stack>
      </Stack>
    </Container>
  );
}
