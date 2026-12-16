import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import { useAdminAuth } from 'src/contexts/admin-auth-context';

export default function EditorialAccess({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { role, editorialRole } = useAdminAuth();
  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1120, color: '#fff' }}>
      {(role === 'admin' || (!adminOnly && editorialRole)) ? children : <Alert severity="warning">Your account does not have access to this editorial area.</Alert>}
    </Box>
  );
}
