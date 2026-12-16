import { m } from 'framer-motion';
import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';
// @mui
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
// components
import Iconify from 'src/components/iconify';
import { MotionViewport, varFade } from 'src/components/animate';
// hooks
import { useSectionContent } from 'src/hooks/use-page-content';

// ----------------------------------------------------------------------

const RED = '#DF2026';
const RED_DARK = '#A8171C';
const BLACK = '#060606';

export default function ClassesTimetableCTA() {
    const content = useSectionContent('classes', 'time');
    return (
        <Box sx={{ bgcolor: BLACK, overflow: 'hidden' }}>
        
        {/* SECTION 1: CLASS TIMES OF THE WEEK */}
        <Box 
            sx={{ 
            py: { xs: 10, md: 15 }, 
            textAlign: 'center',
            position: 'relative',
            borderTop: `1px solid ${alpha(RED, 0.15)}`,
            borderBottom: `1px solid ${alpha(RED, 0.15)}`
            }}
        >
            <Container component={MotionViewport}>
            <m.div variants={varFade().inUp}>
                <Stack direction="row" alignItems="center" justifyContent="center" spacing={1.5} sx={{ mb: 2 }}>
                    <Box sx={{ width: 28, height: 2, bgcolor: RED }} />
                    <Typography sx={{ fontSize: '0.65rem', fontWeight: 800, letterSpacing: 4, textTransform: 'uppercase', color: RED, fontFamily: 'monospace' }}>
                        {content.schedule_eyebrow}
                    </Typography>
                    <Box sx={{ width: 28, height: 2, bgcolor: RED }} />
                </Stack>

                <Typography variant="h2" sx={{ color: '#fff', fontWeight: 800, textTransform: 'uppercase', mb: 3, fontFamily: "'Poppins', sans-serif", letterSpacing: -2, lineHeight: 0.9 }}>
                {content.schedule_title} <br/> <Box component="span" sx={{ color: RED, fontStyle: 'italic' }}>{content.schedule_highlight}</Box>
                </Typography>

                <Typography sx={{ color: alpha('#fff', 0.6), mb: 5, fontSize: '0.9rem' }}>
                {content.schedule_description}
                </Typography>

                <Button
                component={RouterLink}
                href={paths.timetable}
                preserveCampaignSearch
                variant="contained"
                size="large"
                endIcon={<Iconify icon="solar:arrow-right-up-bold" />}
                sx={{
                    bgcolor: RED,
                    color: '#fff',
                    borderRadius: 0, // Sharp
                    px: 5,
                    py: 1.75,
                    fontWeight: 800,
                    fontSize: '0.72rem',
                    fontFamily: 'monospace',
                    textTransform: 'uppercase',
                    letterSpacing: 2,
                    boxShadow: 'none',
                    '&:hover': {
                        bgcolor: RED_DARK,
                        boxShadow: 'none',
                    }
                }}
                >
                {content.schedule_button}
                </Button>
            </m.div>
            </Container>
        </Box>

        </Box>
    );
}