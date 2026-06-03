import type { CSSProperties } from 'react';
import type { Decorator, Preview } from '@storybook/react-vite';
import { getBaseThemeColors } from '@nimbalyst/runtime/editor/themes/registry';
import type { ExtendedThemeColors } from '@nimbalyst/runtime/editor/themes/types';
import crystalDarkTheme from '@nimbalyst/runtime/themes/builtin/crystal-dark/theme.json';
import '../src/renderer/index.css';
import './preview.css';

type StorybookTheme = 'light' | 'dark' | 'crystal-dark';

const storybookThemes = new Set<StorybookTheme>(['light', 'dark', 'crystal-dark']);

const crystalDarkColors: ExtendedThemeColors = {
  ...getBaseThemeColors(true),
  ...(crystalDarkTheme.colors as Partial<ExtendedThemeColors>),
};

const storybookThemeColors: Record<StorybookTheme, ExtendedThemeColors> = {
  light: getBaseThemeColors(false),
  dark: getBaseThemeColors(true),
  'crystal-dark': crystalDarkColors,
};

const agentElementsAliasMap: Array<[string, keyof ExtendedThemeColors]> = [
  ['--an-background', 'bg'],
  ['--an-background-secondary', 'bg-secondary'],
  ['--an-background-tertiary', 'bg-tertiary'],
  ['--an-foreground', 'text'],
  ['--an-foreground-muted', 'text-muted'],
  ['--an-foreground-subtle', 'text-faint'],
  ['--an-border', 'border'],
  ['--an-border-color', 'border'],
  ['--an-border-color-strong', 'border-focus'],
  ['--an-primary-color', 'primary'],
  ['--an-success-color', 'success'],
  ['--an-warning', 'warning'],
  ['--an-warning-color', 'warning'],
  ['--an-info-color', 'info'],
  ['--an-user-message-bg', 'bg-secondary'],
  ['--an-user-message-text', 'text'],
  ['--an-input-background', 'bg'],
  ['--an-input-border-color', 'border'],
  ['--an-input-color', 'text'],
  ['--an-input-placeholder-color', 'text-faint'],
  ['--an-input-focus-border', 'border-focus'],
  ['--an-input-focus-outline', 'border-focus'],
  ['--an-focus-ring', 'border-focus'],
  ['--an-button-primary-bg', 'primary'],
  ['--an-button-primary-text', 'bg'],
  ['--an-send-button-bg', 'primary'],
  ['--an-send-button-color', 'bg'],
  ['--an-tool-background', 'bg-secondary'],
  ['--an-tool-border-color', 'border'],
  ['--an-tool-color', 'text'],
  ['--an-tool-color-muted', 'text-muted'],
  ['--an-code-background', 'code-bg'],
  ['--an-code-color', 'code-text'],
  ['--an-code-foreground', 'code-text'],
  ['--an-error-color', 'error'],
  ['--an-diff-added-bg', 'diff-add-bg'],
  ['--an-diff-added-border', 'diff-add-border'],
  ['--an-diff-added-text', 'success'],
  ['--an-diff-removed-bg', 'diff-remove-bg'],
  ['--an-diff-removed-border', 'diff-remove-border'],
  ['--an-diff-removed-text', 'error'],
];

function isStorybookTheme(value: unknown): value is StorybookTheme {
  return typeof value === 'string' && storybookThemes.has(value as StorybookTheme);
}

function themeClassName(theme: StorybookTheme): string {
  const classes = ['smarty-storybook-root', `${theme}-theme`];
  if (theme !== 'light') {
    classes.push('dark');
  }
  return classes.join(' ');
}

function themeStyle(theme: StorybookTheme): CSSProperties {
  const cssVars: Record<string, string> = {};
  const colors = storybookThemeColors[theme];

  for (const [name, value] of Object.entries(colors)) {
    if (value) {
      cssVars[`--nim-${name}`] = value;
    }
  }

  for (const [alias, colorKey] of agentElementsAliasMap) {
    const value = colors[colorKey];
    if (value) {
      cssVars[alias] = value;
    }
  }

  return cssVars as CSSProperties;
}

const withSmartyCodeShell: Decorator = (Story, context) => {
  const theme = isStorybookTheme(context.globals.theme) ? context.globals.theme : 'dark';
  const density = context.globals.density ?? 'comfortable';
  const motion = context.globals.motion ?? 'normal';

  return (
    <div
      className={themeClassName(theme)}
      data-agent-elements-density={density}
      data-motion={motion}
      data-theme={theme}
      style={themeStyle(theme)}
    >
      <Story />
    </div>
  );
};

const preview: Preview = {
  decorators: [withSmartyCodeShell],
  globalTypes: {
    theme: {
      name: 'Theme',
      defaultValue: 'dark',
      toolbar: {
        icon: 'circlehollow',
        items: [
          { value: 'dark', title: 'Dark' },
          { value: 'light', title: 'Light' },
          { value: 'crystal-dark', title: 'Crystal Dark' },
        ],
      },
    },
    density: {
      name: 'Density',
      defaultValue: 'comfortable',
      toolbar: {
        icon: 'sidebar',
        items: [
          { value: 'comfortable', title: 'Comfortable' },
          { value: 'compact', title: 'Compact' },
        ],
      },
    },
    motion: {
      name: 'Motion',
      defaultValue: 'normal',
      toolbar: {
        icon: 'play',
        items: [
          { value: 'normal', title: 'Normal' },
          { value: 'slow', title: 'Slow' },
          { value: 'reduced', title: 'Reduced' },
        ],
      },
    },
  },
  parameters: {
    a11y: {
      test: 'todo',
    },
    backgrounds: {
      disable: true,
    },
    controls: {
      expanded: true,
    },
    layout: 'fullscreen',
    options: {
      storySort: {
        order: ['Design Workflow', 'Agent Elements'],
      },
    },
  },
};

export default preview;
