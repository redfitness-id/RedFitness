import merge from 'lodash/merge';
import { useMemo } from 'react';
// @mui
import CssBaseline from '@mui/material/CssBaseline';
import { createTheme, ThemeProvider as MuiThemeProvider, ThemeOptions } from '@mui/material/styles';
// locales
import { useLocales } from 'src/locales';
// components
import { useSettingsContext } from 'src/components/settings';
// system
import { palette } from './palette';
import { shadows } from './shadows';
import { typography } from './typography';
import { customShadows } from './custom-shadows';
import { componentsOverrides } from './overrides';
// options
import { presets } from './options/presets';
import { darkMode } from './options/dark-mode';
import { contrast } from './options/contrast';
import RTL, { direction } from './options/right-to-left';

// ----------------------------------------------------------------------

type Props = {
  children: React.ReactNode;
};

export default function ThemeProvider({ children }: Props) {
  const { currentLang } = useLocales();

  const { themeMode, themeColorPresets, themeContrast, themeDirection } = useSettingsContext();

  const themeWithLocale = useMemo(() => {
    const contrastOption = contrast(themeContrast === 'bold', themeMode);
    const options = merge(
      {},
      {
        palette: palette('light'),
        shadows: shadows('light'),
        customShadows: customShadows('light'),
        typography,
        shape: { borderRadius: 8 },
      },
      direction(themeDirection),
      darkMode(themeMode),
      presets(themeColorPresets),
      contrastOption.theme
    );
    const theme = createTheme(options as ThemeOptions);
    theme.components = merge(componentsOverrides(theme), contrastOption.components);

    return createTheme(theme, currentLang.systemValue);
  }, [themeContrast, themeMode, themeDirection, themeColorPresets, currentLang.systemValue]);

  return (
    <MuiThemeProvider theme={themeWithLocale}>
      <RTL themeDirection={themeDirection}>
        <CssBaseline />
        {children}
      </RTL>
    </MuiThemeProvider>
  );
}
