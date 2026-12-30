import { useLocation, useNavigation } from 'react-router-dom';
import { keyframes, styled } from '@mui/material/styles';

const advance = keyframes({
  from: { transform: 'scaleX(0.08)' },
  to: { transform: 'scaleX(0.88)' },
});

const Bar = styled('div')(({ theme }) => ({
  position: 'fixed',
  top: 0,
  left: 0,
  width: '100%',
  height: 2.5,
  zIndex: 9999,
  pointerEvents: 'none',
  background: theme.palette.primary.main,
  boxShadow: `0 0 2px ${theme.palette.primary.main}`,
  transformOrigin: 'left',
  transform: 'scaleX(0)',
  animation: `${advance} 2s ease-out 120ms forwards`,
  '@media (prefers-reduced-motion: reduce)': {
    animation: 'none',
    transform: 'scaleX(0.35)',
  },
}));

export default function ProgressBar() {
  return <Bar data-route-progress="" aria-hidden="true" />;
}

export function NavigationProgress() {
  const { pathname } = useLocation();
  const navigation = useNavigation();

  return navigation.location && navigation.location.pathname !== pathname ? <ProgressBar /> : null;
}
