import InquiryInfoLink from 'src/routes/components/inquiry-info-link';
import { m } from 'framer-motion';
import { useRef } from 'react';
// Swiper
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination } from 'swiper/modules';
// @ts-ignore
import 'swiper/css';
// @ts-ignore
import 'swiper/css/navigation';
// @ts-ignore
import 'swiper/css/pagination';
// @mui
import { alpha } from '@mui/material/styles';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import IconButton from '@mui/material/IconButton';
import Grid from '@mui/material/Unstable_Grid2';
// components
import Image from 'src/components/image';
import Iconify from 'src/components/iconify';
import { MotionViewport, varFade } from 'src/components/animate';
// hooks
import { useSectionContent } from 'src/hooks/use-page-content';

// ----------------------------------------------------------------------

const RED = '#DF2026';
const RED_DARK = '#A8171C';
const BLACK = '#060606';

const STEP_IMAGES = [
  { id: '01', img: '/assets/background/TRAINER/19.webp' },
  { id: '02', img: '/assets/background/TRAINER/17.webp' },
  { id: '03', img: '/assets/background/TRAINER/18.webp' },
];

export default function PersonalTrainingComparison() {
  const swiperRef = useRef<any>(null);
  const content = useSectionContent('contact', 'comparation');
  const STEP_SLIDES = STEP_IMAGES.map((s, i) => ({
    ...s,
    title: content[`step${i + 1}_title`] || '',
    description: content[`step${i + 1}_desc`] || '',
  }));

  return (
    <Box sx={{ bgcolor: BLACK, py: { xs: 10, md: 15 }, color: '#fff', overflow: 'hidden', borderTop: `1px solid ${alpha(RED, 0.15)}` }}>
      <Container component={MotionViewport}>
        
        {/* Header & Table Section */}
        <m.div variants={varFade().inDown}>
           <Stack direction="row" alignItems="center" justifyContent="center" spacing={1.5} sx={{ mb: 2 }}>
              <Box sx={{ width: 28, height: 2, bgcolor: RED }} />
              <Typography sx={{ fontSize: '0.65rem', fontWeight: 800, letterSpacing: 4, textTransform: 'uppercase', color: RED, fontFamily: 'monospace' }}>
                {content.eyebrow}
              </Typography>
              <Box sx={{ width: 28, height: 2, bgcolor: RED }} />
          </Stack>
          <Typography variant="h2" sx={{ textAlign: 'center', fontWeight: 800, mb: 3, textTransform: 'uppercase', fontFamily: "'Poppins', sans-serif", letterSpacing: -2, lineHeight: 0.9 }}>
            {content.title} <br /> <Box component="span" sx={{ color: RED, fontStyle: 'italic' }}>{content.title_highlight}</Box>
          </Typography>
        </m.div>

        {/* CTA Button */}
        <Box sx={{ textAlign: 'center', mt: 6, mb: 15 }}>
          <m.div variants={varFade().inUp}>
            <Button
              component={InquiryInfoLink}
              href="/clubs"
              service="personalTraining"
                variant="contained" 
                size="large" 
                endIcon={<Iconify icon="solar:arrow-right-up-bold" />}
                sx={{ 
                    bgcolor: RED, 
                    color: '#fff', 
                    px: 6, 
                    py: 1.75,
                    borderRadius: 0, 
                    fontWeight: 800, 
                    fontFamily: 'monospace',
                    letterSpacing: 2,
                    textTransform: 'uppercase',
                    boxShadow: 'none',
                    '&:hover': { bgcolor: RED_DARK, boxShadow: 'none' } 
                }}
            >
              {content.cta_button}
            </Button>
          </m.div>
        </Box>

        {/* Slider Section: WE MAKE YOUR GOAL OUR JOB */}
        <Grid container spacing={5} alignItems="center">
          <Grid xs={12} md={4}>
            <m.div variants={varFade().inLeft}>
              <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
                  <Box sx={{ width: 28, height: 2, bgcolor: RED }} />
                  <Typography sx={{ fontSize: '0.65rem', fontWeight: 800, letterSpacing: 4, textTransform: 'uppercase', color: RED, fontFamily: 'monospace' }}>
                    {content.process_eyebrow}
                  </Typography>
              </Stack>
              <Typography variant="h2" sx={{ fontWeight: 800, textTransform: 'uppercase', lineHeight: 0.95, letterSpacing: -2, mb: 3, fontFamily: "'Poppins', sans-serif" }}>
                {content.process_title} <br /> <Box component="span" sx={{ color: RED, fontStyle: 'italic' }}>{content.process_title_highlight}</Box>
              </Typography>
              <Typography sx={{ color: alpha('#fff', 0.6), mb: 4, fontSize: '0.9rem', lineHeight: 1.8 }}>
                {content.process_description}
              </Typography>
              
              <Stack direction="row" spacing={2}>
                <IconButton 
                  aria-label="Langkah sebelumnya"
                  onClick={() => swiperRef.current?.slidePrev()}
                  sx={{ borderRadius: 0, border: `1px solid ${alpha('#fff', 0.2)}`, color: '#fff', '&:hover': { bgcolor: RED, borderColor: RED } }}
                >
                  <Iconify icon="eva:arrow-back-fill" />
                </IconButton>
                <IconButton 
                  aria-label="Langkah berikutnya"
                  onClick={() => swiperRef.current?.slideNext()}
                  sx={{ borderRadius: 0, bgcolor: RED, color: '#fff', border: `1px solid ${RED}`, '&:hover': { bgcolor: RED_DARK } }}
                >
                  <Iconify icon="eva:arrow-forward-fill" />
                </IconButton>
              </Stack>
            </m.div>
          </Grid>

          <Grid xs={12} md={8}>
            <Swiper
              onSwiper={(swiper) => (swiperRef.current = swiper)}
              modules={[Navigation, Pagination]}
              spaceBetween={24}
              slidesPerView={1.2}
              breakpoints={{
                640: { slidesPerView: 1.5 },
                1024: { slidesPerView: 2.2 },
              }}
              style={{ overflow: 'visible' }}
            >
              {STEP_SLIDES.map((slide) => (
                <SwiperSlide key={slide.id}>
                  <Box sx={{ position: 'relative', borderRadius: 0, overflow: 'hidden', border: `1px solid ${alpha('#fff', 0.1)}` }}>
                    <Typography variant="h1" component="span" aria-hidden="true" sx={{
                      position: 'absolute', top: -10, left: 10, zIndex: 1, 
                      color: 'transparent', WebkitTextStroke: `1px ${alpha('#fff', 0.4)}`, 
                      fontWeight: 900, fontSize: '5rem', fontFamily: "'Poppins', sans-serif"
                    }}>
                      {slide.id}
                    </Typography>
                    
                    <Image alt={slide.title} src={slide.img} ratio="3/4" sx={{ borderRadius: 0 }} />
                    
                    <Box sx={{ 
                      position: 'absolute', bottom: 0, left: 0, width: 1, p: 3, 
                      background: `linear-gradient(to top, ${BLACK} 0%, transparent 100%)` 
                    }}>
                      <Typography variant="h5" component="h3" sx={{ fontWeight: 800, color: '#fff', mb: 1, textTransform: 'uppercase', fontFamily: "'Poppins', sans-serif" }}>{slide.title}</Typography>
                      <Typography variant="caption" sx={{ color: alpha('#fff', 0.7), display: 'block', fontSize: '0.8rem' }}>{slide.description}</Typography>
                    </Box>
                  </Box>
                </SwiperSlide>
              ))}
            </Swiper>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
