import { arSA, enUS, fr, vi, zhCN } from 'date-fns/locale';
// @mui
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider as MuiLocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
//
import useLocales from './use-locales';

const adapterLocales = { en: enUS, fr, vi, cn: zhCN, ar: arSA };

type Props = {
  children: React.ReactNode;
};

export default function LocalizationProvider({ children }: Props) {
  const { currentLang } = useLocales();

  return (
    <MuiLocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={adapterLocales[currentLang.value as keyof typeof adapterLocales] ?? enUS}>
      {children}
    </MuiLocalizationProvider>
  );
}
