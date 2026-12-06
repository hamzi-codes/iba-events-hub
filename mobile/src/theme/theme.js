import { MD3LightTheme, configureFonts } from 'react-native-paper';

// One theme file for the whole app (Master Document 7.1).
// New look: navy and blue, white surfaces, amber accent, teal only for success.
// IBA branding (BR-05) is still not supplied, so the logo is our own mark (see LogoMark).
// Replace the values below when the Office of Student Societies gives the real assets,
// and keep the change logged in docs/deviations.md.
export const palette = {
  primary: '#1B4FB8',
  primaryDark: '#0E2A63',
  primarySoft: '#E8EFFC',
  onPrimary: '#FFFFFF',
  accent: '#F5A623',
  accentSoft: '#FFF3DC',
  onAccent: '#0E2A63',
  accentText: '#9A5B00',
  success: '#0B7A6B',
  successSoft: '#E1F5F1',
  background: '#F5F8FD',
  surface: '#FFFFFF',
  text: '#0F1B33',
  textMuted: '#5B6B87',
  outline: '#D5DEEE',
  outlineSoft: '#E3E9F4',
  error: '#B3261E',
  errorContainer: '#FCE8E6',
  onErrorContainer: '#5C1410',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

// Font family names as registered in App.js (Inter for body text, Poppins for headings).
// On Android the weight is part of the family name, so use these instead of fontWeight.
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  heading: 'Poppins_600SemiBold',
  headingBold: 'Poppins_700Bold',
};

const body = (fontFamily) => ({ fontFamily, fontWeight: 'normal' });

const fontConfig = {
  displayLarge: body(fonts.headingBold),
  displayMedium: body(fonts.headingBold),
  displaySmall: body(fonts.headingBold),
  headlineLarge: body(fonts.headingBold),
  headlineMedium: body(fonts.heading),
  headlineSmall: body(fonts.heading),
  titleLarge: body(fonts.heading),
  titleMedium: body(fonts.semibold),
  titleSmall: body(fonts.semibold),
  labelLarge: body(fonts.semibold),
  labelMedium: body(fonts.medium),
  labelSmall: body(fonts.medium),
  bodyLarge: body(fonts.regular),
  bodyMedium: body(fonts.regular),
  bodySmall: body(fonts.regular),
  default: body(fonts.regular),
};

export const theme = {
  ...MD3LightTheme,
  roundness: 4,
  fonts: configureFonts({ config: fontConfig }),
  colors: {
    ...MD3LightTheme.colors,
    primary: palette.primary,
    onPrimary: palette.onPrimary,
    primaryContainer: palette.primarySoft,
    onPrimaryContainer: palette.primaryDark,
    secondary: palette.accent,
    onSecondary: palette.onAccent,
    secondaryContainer: palette.primarySoft,
    onSecondaryContainer: palette.primaryDark,
    tertiary: palette.success,
    tertiaryContainer: palette.successSoft,
    background: palette.background,
    surface: palette.surface,
    surfaceVariant: palette.primarySoft,
    onSurface: palette.text,
    onSurfaceVariant: palette.textMuted,
    outline: palette.outline,
    outlineVariant: palette.outlineSoft,
    error: palette.error,
    errorContainer: palette.errorContainer,
    onErrorContainer: palette.onErrorContainer,
  },
};
