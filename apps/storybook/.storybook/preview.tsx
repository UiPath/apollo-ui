// Keep this import first. See the file.
import './density-boot';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import type { Preview } from '@storybook/react';
import { SUPPORTED_LOCALES } from '@uipath/apollo-react/i18n';
import {
  apolloMaterialUiThemeDark,
  apolloMaterialUiThemeDarkHC,
  apolloMaterialUiThemeFutureDark,
  apolloMaterialUiThemeFutureLight,
  apolloMaterialUiThemeLight,
  apolloMaterialUiThemeLightHC,
} from '@uipath/apollo-react/material/theme';
import { LocaleProvider } from '@uipath/apollo-wind/components/ui/locale-provider';
// biome-ignore lint/correctness/noUnusedImports: needed
import React, { useEffect } from 'react';
import {
  applyDensity,
  DENSITY_GLOBAL_TYPE,
  reloadOnDensityChange,
} from '../../../packages/apollo-wind/.storybook/density';
import { SAMPLE_DATE_PICKER_STRINGS } from '../../../packages/apollo-wind/.storybook/sample-date-picker-strings';
import { ApolloDocsContainer } from './DocsContainer';
import { GlobalStyles } from './GlobalStyles';
import { installSearchPreviewBridge } from './search/preview';
import { ALL_THEMES, clampThemeForMaterial, DEFAULT_THEME, type ThemeMode } from './themes';

installSearchPreviewBridge();

// The react-scan devtools hook is installed via previewBody in main.ts
// (must happen before React initializes). Here we configure the overlay/canvas
// and start paused — toggling happens via the toolbar global in the decorator.
try {
  const { scan, setOptions } = await import('react-scan');
  scan({ enabled: true, showToolbar: true, allowInIframe: true });
  setOptions({ enabled: false });
} catch {
  // react-scan optional; preview works without it
}

// Apollo core + canvas + chat CSS
import '@uipath/apollo-react/core/tokens/css/variables.css';
import '@uipath/apollo-react/core/tokens/css/theme-variables.css';
// The Studio Desktop contract (density and type size variables) for the Density toolbar item.
import '@uipath/apollo-react/core/tokens/css/studio-desktop.css';
import '@uipath/apollo-react/canvas/styles/variables.css';
import '@uipath/apollo-react/canvas/styles/tailwind.canvas.css';
import '@uipath/apollo-react/canvas/xyflow/style.css';
import '@uipath/apollo-react/chat/styles/tailwind.chat.css';
import '@uipath/apollo-react/decision-table/styles/tailwind.decision-table.css';

// Wind: fonts via the same subpath consumers use, plus source Tailwind CSS
// (processed by PostCSS/Tailwind at dev time)
import '@uipath/apollo-wind/fonts/font.css';
import '@/styles/tailwind.css';

// Human-readable display names for the locale toolbar.
const LOCALE_LABELS: Record<(typeof SUPPORTED_LOCALES)[number], string> = {
  en: 'English',
  es: 'Español',
  pt: 'Português',
  de: 'Deutsch',
  fr: 'Français',
  ja: '日本語',
  ko: '한국어',
  ru: 'Русский',
  tr: 'Türkçe',
  'zh-CN': '中文 (简体)',
  'zh-TW': '中文 (繁體)',
  'pt-BR': 'Português (Brasil)',
  'es-MX': 'Español (México)',
  ro: 'Română',
};

// Map every theme to its MUI equivalent (used by stories with `parameters.material`).
// Demo themes never reach Material stories (clamped in the decorator and hidden
// from the selector by the manager tool) but keep closest-match fallbacks.
const muiThemeMap: Record<ThemeMode, typeof apolloMaterialUiThemeLight> = {
  light: apolloMaterialUiThemeLight,
  dark: apolloMaterialUiThemeDark,
  'light-hc': apolloMaterialUiThemeLightHC,
  'dark-hc': apolloMaterialUiThemeDarkHC,
  'future-light': apolloMaterialUiThemeFutureLight,
  'future-dark': apolloMaterialUiThemeFutureDark,
  wireframe: apolloMaterialUiThemeLight,
  vertex: apolloMaterialUiThemeDark,
  canvas: apolloMaterialUiThemeDark,
};

// Custom viewports matching Wind's responsive presets
const customViewports = {
  'screen-xl': {
    name: 'Screen XL 1920',
    styles: { width: '1920px', height: '1080px' },
    type: 'desktop' as const,
  },
  'screen-l': {
    name: 'Screen L 1440',
    styles: { width: '1440px', height: '900px' },
    type: 'desktop' as const,
  },
  'screen-m': {
    name: 'Screen M 1024',
    styles: { width: '1024px', height: '768px' },
    type: 'tablet' as const,
  },
  'screen-s': {
    name: 'Screen S 768',
    styles: { width: '768px', height: '1024px' },
    type: 'tablet' as const,
  },
  'screen-xs': {
    name: 'Screen XS 540',
    styles: { width: '540px', height: '900px' },
    type: 'mobile' as const,
  },
};

const preview: Preview = {
  initialGlobals: {
    theme: 'future-dark',
    reactScan: 'off',
    locale: 'en',
    density: 'default',
  },
  parameters: {
    backgrounds: { disable: true },
    docs: {
      container: ApolloDocsContainer,
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    viewport: {
      options: customViewports,
    },
    options: {
      storySort: {
        order: [
          'Introduction',
          ['Overview', 'Prototyping', '*'],
          'Apollo Core',
          [
            'Getting Started',
            'Theme',
            [
              'Colors',
              'Typography',
              'Spacing',
              'Borders',
              'Shadows',
              'Screens',
              'CSS Variables',
              '*',
            ],
            'Icons',
            ['Guidance', 'Icons Apollo', 'Icons Lucide', 'Logos'],
            'Writing',
            [
              'Overview',
              'Guidelines',
              [
                'Principles',
                'Style and Grammar',
                'Components',
                'Date and Time',
                'Accessibility',
                'Localization',
                'Terminology',
                'Review Checklist',
              ],
              'Content Patterns',
              [
                'Error Message',
                'Notification',
                'Success Confirmation',
                'Empty State',
                'Loading and Progress',
                'Onboarding',
                'AI and Agents',
                '*',
              ],
            ],
            '*',
          ],
          'Apollo Wind',
          [
            'Getting Started',
            'Components',
            [
              'All Components',
              'Core',
              [
                'ButtonGroup',
                'Button',
                'Checkbox',
                'Combobox',
                'Date Picker',
                'DateTime Picker',
                'File Upload',
                'Input',
                'Input Group',
                'Label',
                'Multi Select',
                'Radio Group',
                'Select',
                'Slider',
                'Switch',
                'Textarea',
                'Toggle Group',
                'Toggle',
              ],
              'Data Display',
              ['*', 'Tree View (Files)', 'Tree View (Json)'],
              'Feedback',
              'Layout',
              'Navigation',
              'Overlays',
              'UiPath',
              [
                'Quick Form Field',
                'Variable Picker',
                'Prompt Editor',
                'Canvas',
                'Canvas Toolbar',
                'Chat Composer',
                'Chat Message',
                'Flow Node',
                'Flow Node Expandable',
                'Hover Menu',
                'Flow Properties',
                '*',
              ],
            ],
            'Chat',
            ['Patterns', 'Components', '*'],
            'Templates',
            ['Admin', 'Delegate', 'Flow', 'Maestro', 'Studio', 'Future'],
            'Forms',
            [
              'Metadata Form',
              'Value modes',
              'Field actions',
              'Custom Controls',
              'Designer',
              'Schema Viewer',
              'State Viewer',
              'Guidance Field Anatomy',
              'Guidance Field Type',
              'Guidance Field Help',
              'Guidance Field Validation',
              'Guidance Repeatable Rows',
              '*',
            ],
            'Experiments',
            'Patterns',
            [
              'Layout Patterns',
              'Code Editors',
              'Theme (Moving to Core)',
              ['Colors', 'Spacing', 'Typography', 'Future', ['Theme', 'Colors', '*']],
              '*',
            ],
            '*',
          ],
          'Apollo React',
          [
            'Getting Started',
            'Canvas',
            [
              'Theme',
              'Components',
              [
                'All Components',
                'Canvas',
                'Controls',
                'Edges',
                'Layout',
                'Nodes',
                'Panels',
                [
                  'Node Property Trigger',
                  'Node Manifest Panel',
                  'Node Flyout Panel',
                  'Node Flyout Probe',
                  '*',
                ],
                'Primitives',
                '*',
              ],
              'Templates',
              [
                'Guidance Flow Layouts',
                ['Template Types', 'Layout Previews'],
                'Flow Standalone',
                'Flow VS Code',
                [
                  'Canvas Only',
                  'w/ Right Panel',
                  'w/ Input Panel',
                  'w/ Output Panel',
                  'Multi Panel',
                  '*',
                ],
                'Canvas Performance',
                'Canvas Agent Flow',
                'Canvas Agent Flow Coded',
                '*',
              ],
              '*',
            ],
            'Decision',
            ['Table', 'Text', 'Graph Text', '*'],
            'Material (Maintenance Only)',
            ['Introduction', 'Components', ['All Components', '*'], '*'],
            '*',
          ],
        ],
      },
    },
  },
  globalTypes: {
    // Theme selection UI lives in .storybook/manager.tsx (custom tool) so the
    // item list can be filtered per story (Material stories hide demo themes).
    theme: {
      description: 'Toggle design language theme',
    },
    density: DENSITY_GLOBAL_TYPE,
    reactScan: {
      description: 'Toggle React Scan rendering highlights',
      toolbar: {
        title: 'React Scan',
        icon: 'beaker',
        items: [
          { value: 'off', title: 'React Scan: Off' },
          { value: 'on', title: 'React Scan: On' },
        ],
        dynamicTitle: true,
      },
    },
    // Locale toolbar — sets <html lang>, which `ApI18nProvider` picks up as its
    // fallback locale (see packages/apollo-react/src/i18n/ApI18nProvider.tsx),
    // and the Wind `LocaleProvider` around every story (date and time pickers).
    locale: {
      description: 'Locale for ApI18nProvider (sets <html lang>) and Wind LocaleProvider',
      toolbar: {
        title: 'Locale',
        icon: 'globe',
        items: SUPPORTED_LOCALES.map((code) => ({ value: code, title: LOCALE_LABELS[code] })),
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    (Story, context) => {
      const useMaterial = context.parameters?.material === true;
      const globalTheme = (context.globals.theme ?? DEFAULT_THEME) as ThemeMode;
      // Material stories never render with Wind-only demo themes (the manager
      // tool also auto-corrects the global; this is the same-frame guarantee).
      const theme = useMaterial ? clampThemeForMaterial(globalTheme) : globalTheme;
      const reactScanEnabled = context.globals.reactScan === 'on';
      const locale = (context.globals.locale ?? 'en') as (typeof SUPPORTED_LOCALES)[number];

      // Apply theme class to <body>. All themes (core and element) use <body>:
      // - Core themes match body.light/body.dark in apollo-core theme-variables.css
      // - Element themes match .future-dark/.vertex/etc. in Wind tailwind.consumer.css
      useEffect(() => {
        const body = document.body;
        body.classList.remove(...ALL_THEMES);
        body.classList.add(theme);
        return () => {
          body.classList.remove(...ALL_THEMES);
        };
      }, [theme, context.id]);

      // Toggle react-scan
      useEffect(() => {
        import('react-scan')
          .then(({ setOptions }) => {
            setOptions({
              enabled: reactScanEnabled,
              showToolbar: reactScanEnabled,
            });
          })
          .catch(() => {
            // react-scan optional; preview works without it
          });
      }, [reactScanEnabled]);

      // Write synchronously during the decorator render so the freshly-mounted ApI18nProvider
      // (forced by the `key={locale}` below) sees the new value on its first render.
      if (typeof document !== 'undefined' && document.documentElement.lang !== locale) {
        document.documentElement.lang = locale;
      }
      // Set during the render, so the story sees the host density in its first render. The Material
      // theme reads the density when its module loads, so a change of density reloads the preview.
      if (typeof document !== 'undefined') {
        applyDensity(context.globals.density);
        if (reloadOnDensityChange(context.globals.density)) return <div />;
      }

      const isFullscreen = context.parameters?.layout === 'fullscreen';

      // Wind's date and time pickers read LocaleProvider, not <html lang>. Their text comes
      // from sample translations, as an app passes its own.
      const story = (
        <LocaleProvider locale={locale} datePickerStrings={SAMPLE_DATE_PICKER_STRINGS[locale]}>
          <Story />
        </LocaleProvider>
      );

      // Stories with `parameters.material` get MUI ThemeProvider + CssBaseline +
      // GlobalStyles (Material Overrides stories).
      if (useMaterial) {
        const muiTheme = muiThemeMap[theme];
        // key={locale} forces a story remount so mount-time i18n (ApI18nProvider
        // reading <html lang>) picks up the new locale. Stories that receive the
        // locale as a reactive prop (e.g. Chat, whose harness owns a stateful
        // service singleton that must NOT be torn down) opt out via
        // `parameters.localeRemount: false`.
        const remountKey = context.parameters?.localeRemount === false ? 'static' : locale;
        return (
          <ThemeProvider theme={muiTheme}>
            <CssBaseline />
            <GlobalStyles />
            <div
              key={remountKey}
              style={{
                height: '100%',
                width: '100%',
                // previewHead strips #storybook-root padding globally; give
                // regular stories breathing room, keep fullscreen edge-to-edge.
                padding: isFullscreen ? 0 : 24,
                boxSizing: 'border-box',
              }}
            >
              {story}
            </div>
          </ThemeProvider>
        );
      }

      return (
        <div key={locale} className={isFullscreen ? 'h-screen' : 'p-1'}>
          {story}
        </div>
      );
    },
  ],
};

export default preview;
