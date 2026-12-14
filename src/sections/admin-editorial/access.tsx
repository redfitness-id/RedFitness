import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import { useAdminAuth } from 'src/contexts/admin-auth-context';

export default function EditorialAccess({ children }: { children: React.ReactNode }) {
  const { role } = useAdminAuth();
  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1120, color: '#fff' }}>
      {role === 'admin' ? children : <Alert severity="warning">Editorial administration requires the admin role.</Alert>}
    </Box>
  );
}
