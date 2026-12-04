/* eslint-disable @typescript-eslint/no-require-imports */

// `studio-desktop-*` tokens are partial overrides for Studio Desktop.
// Only `studio-desktop.css` emits them. The other theme outputs match `-dark` and
// `-light` by suffix, so they must not see these tokens.
const isStudioDesktopToken = (token) => token.path.some((part) => part.startsWith('studio-desktop-'));
const classicColorToken = (token) => token.attributes.category === 'color' && !isStudioDesktopToken(token);

module.exports = {
  source: ['src/tokens/**/*.json'],
  format: require('./formats'),
  platforms: {
    scss: {
      transformGroup: 'scss',
      buildPath: 'src/tokens/scss/',
      files: [
        {
          destination: '_variables.scss',
          format: 'scss/map-deep',
          options: {
            showFileHeader: false,
          },
        },
        {
          destination: 'base-host.scss',
          format: 'scss/base-host',
          filter: classicColorToken,
          options: {
            showFileHeader: false,
          },
        },
        {
          destination: 'theme-variables.scss',
          format: 'scss/theme-variables',
          filter: classicColorToken,
          options: {
            showFileHeader: false,
          },
        },
        {
          destination: 'theme.scss',
          format: 'scss/theme',
          filter: classicColorToken,
          options: {
            showFileHeader: false,
          },
        },
        {
          destination: '_scoped-theme-variables.scss',
          format: 'scss/scoped-theme-variables',
          filter: classicColorToken,
          options: {
            showFileHeader: false,
          },
        },
        {
          destination: '_css-variables.scss',
          format: 'scss/css-variables-mixin',
          options: {
            showFileHeader: false,
          },
        },
      ],
    },
    css: {
      transformGroup: 'css',
      buildPath: 'src/tokens/css/',
      files: [
        {
          format: 'css/variables-shadow-host',
          destination: 'variables.css',
          options: {
            showFileHeader: false,
          },
        },
        {
          destination: 'studio-desktop.css',
          format: 'css/studio-desktop',
          filter: isStudioDesktopToken,
          options: {
            showFileHeader: false,
          },
        },
        {
          destination: 'theme-variables.css',
          format: 'css/theme-variables',
          filter: classicColorToken,
          options: {
            showFileHeader: false,
          },
        },
      ],
    },
    less: {
      transformGroup: 'less',
      buildPath: 'src/tokens/less/',
      files: [
        {
          destination: '_variables.less',
          format: 'less/variables',
          options: {
            showFileHeader: false,
          },
        },
      ],
    },
    js: {
      transformGroup: 'js',
      buildPath: 'src/tokens/',
      files: [
        {
          destination: 'Colors.ts',
          format: 'javascript/es6',
          filter: classicColorToken,
          options: {
            showFileHeader: false,
          },
        },
        {
          format: 'javascript/es6',
          destination: 'FontFamily.ts',
          filter: {
            attributes: {
              category: 'font',
            },
          },
          options: {
            showFileHeader: false,
          },
        },
        {
          destination: 'Typography.ts',
          filter: {
            attributes: {
              category: 'font',
            },
          },
          format: 'typography',
        },
        {
          format: 'javascript/es6',
          destination: 'ScreenSizes.ts',
          filter: {
            attributes: {
              category: 'screen',
            },
          },
          options: {
            showFileHeader: false,
          },
        },
        {
          format: 'javascript/es6',
          destination: 'Padding.ts',
          filter: {
            attributes: {
              category: 'pad',
            },
          },
          options: {
            showFileHeader: false,
          },
        },
        {
          format: 'javascript/es6',
          destination: 'Shadow.ts',
          filter: {
            attributes: {
              category: 'shadow',
            },
          },
          options: {
            showFileHeader: false,
          },
        },
        {
          format: 'javascript/es6',
          destination: 'Icon.ts',
          filter: {
            attributes: {
              category: 'icon',
            },
          },
          options: {
            showFileHeader: false,
          },
        },
        {
          format: 'javascript/es6',
          destination: 'Stroke.ts',
          filter: {
            attributes: {
              category: 'stroke',
            },
          },
          options: {
            showFileHeader: false,
          },
        },
        {
          format: 'javascript/es6',
          destination: 'Border.ts',
          filter: {
            attributes: {
              category: 'border',
            },
          },
          options: {
            showFileHeader: false,
          },
        },
        {
          format: 'javascript/es6',
          destination: 'Spacing.ts',
          filter: {
            attributes: {
              category: 'spacing',
            },
          },
          options: {
            showFileHeader: false,
          },
        },
      ],
    },
    ts: {
      transformGroup: 'js',
      buildPath: 'src/tokens/jss/',
      files: [
        {
          destination: 'palette.ts',
          format: 'palette',
          filter: classicColorToken,
          options: {
            showFileHeader: false,
          },
        },
      ],
    },
  },
};
