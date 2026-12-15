// @mui
import Box from '@mui/material/Box';
// routes
import { usePathname } from 'src/routes/hooks';
import AnalyticsChoice from 'src/analytics/analytics-choice';
//
import Footer from './footer';
import Header from './header';
import StickyFreeTrial from 'src/sections/home/StickyFreeTrial';

// ----------------------------------------------------------------------

type Props = {
  children: React.ReactNode;
};

export default function MainLayout({ children }: Props) {
  const pathname = usePathname();

  const isHome = pathname === '/';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 1 }}>
      <Header />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          overflowX: 'clip',
          ...(!isHome && {
            pt: { xs: 8, md: 10 },
          }),
        }}
      >
        {children}
      </Box>

      <StickyFreeTrial />
      <AnalyticsChoice />
      <Footer />
    </Box>
  );
}
