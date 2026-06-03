import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/react-vite';
import { createLogger, type Logger } from 'vite';

const storybookDir = fileURLToPath(new URL('.', import.meta.url));
const packageRoot = resolve(storybookDir, '..');
const workspaceRoot = resolve(packageRoot, '../..');
const runtimeSrc = resolve(packageRoot, '../runtime/src');
const agentModeShellShims = resolve(packageRoot, 'src/renderer/stories/agentModeShellShims');
const metaAgentDelegationShims = resolve(packageRoot, 'src/renderer/stories/metaAgentDelegationShims');
const terminalHandoffShims = resolve(packageRoot, 'src/renderer/stories/terminalEditorHandoffShims');
const agentWorkstreamPanelPath = resolve(packageRoot, 'src/renderer/components/AgentMode/AgentWorkstreamPanel.tsx');
const metaAgentModePath = resolve(packageRoot, 'src/renderer/components/MetaAgentMode/MetaAgentMode.tsx');
const terminalBottomPanelPath = resolve(packageRoot, 'src/renderer/components/TerminalBottomPanel/TerminalBottomPanel.tsx');

function isTailwindGeneratedPostcssFromWarning(message: string): boolean {
  return message.includes('A PostCSS plugin did not pass the `from` option to `postcss.parse`')
    && message.includes('imported assets');
}

function createStorybookViteLogger(existingLogger?: Logger, logLevel: Parameters<typeof createLogger>[0] = 'info'): Logger {
  const logger = existingLogger ?? createLogger(logLevel);

  return {
    get hasWarned() {
      return logger.hasWarned;
    },
    set hasWarned(value) {
      logger.hasWarned = value;
    },
    clearScreen(type) {
      logger.clearScreen(type);
    },
    error(message, options) {
      logger.error(message, options);
    },
    hasErrorLogged(error) {
      return logger.hasErrorLogged(error);
    },
    info(message, options) {
      logger.info(message, options);
    },
    warn(message, options) {
      if (isTailwindGeneratedPostcssFromWarning(message)) {
        return;
      }
      logger.warn(message, options);
    },
    warnOnce(message, options) {
      if (isTailwindGeneratedPostcssFromWarning(message)) {
        return;
      }
      logger.warnOnce(message, options);
    },
  };
}

const agentModeShellShimByImport = new Map([
  ['./WorkstreamEditorTabs', resolve(agentModeShellShims, 'WorkstreamEditorTabs.tsx')],
  ['./WorkstreamSessionTabs', resolve(agentModeShellShims, 'WorkstreamSessionTabs.tsx')],
  ['./FilesEditedSidebar', resolve(agentModeShellShims, 'FilesEditedSidebar.tsx')],
  ['./ArchiveWorktreeDialog', resolve(agentModeShellShims, 'ArchiveWorktreeDialog.tsx')],
]);
const runtimeRootShim = resolve(agentModeShellShims, 'RuntimeRoot.tsx');

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-a11y'],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  docs: {
    autodocs: true,
  },
  staticDirs: [
    {
      from: '../src/renderer/assets',
      to: '/assets',
    },
  ],
  async viteFinal(config) {
    config.customLogger = createStorybookViteLogger(config.customLogger, config.logLevel);

    config.define = {
      ...config.define,
      '__CLAUDE_AGENT_SDK_VERSION__': JSON.stringify('storybook'),
      'process.env.IS_DEV_MODE': JSON.stringify('true'),
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV ?? 'development'),
      'process.env.OFFICIAL_BUILD': JSON.stringify('false'),
      'process.platform': JSON.stringify('darwin'),
    };

    config.plugins = [
      ...(config.plugins ?? []),
      {
        name: 'smarty-agent-mode-shell-story-shims',
        enforce: 'pre',
        resolveId(source, importer) {
          if (!importer) {
            return null;
          }
          const importerPath = importer.split('?')[0];
          if (
            source === '@nimbalyst/runtime' &&
            (importerPath === agentWorkstreamPanelPath || importerPath.startsWith(agentModeShellShims))
          ) {
            return runtimeRootShim;
          }
          if (importerPath !== agentWorkstreamPanelPath) {
            if (importerPath === metaAgentModePath && source === '../UnifiedAI/SessionTranscript') {
              return resolve(metaAgentDelegationShims, 'SessionTranscript.tsx');
            }
            if (importerPath === terminalBottomPanelPath && source === '../Terminal/TerminalPanel') {
              return resolve(terminalHandoffShims, 'TerminalPanel.tsx');
            }
            return null;
          }
          return agentModeShellShimByImport.get(source) ?? null;
        },
      },
    ];

    config.resolve = {
      ...config.resolve,
      alias: [
        ...(Array.isArray(config.resolve?.alias) ? config.resolve.alias : []),
        { find: '@nimbalyst/runtime', replacement: runtimeSrc },
        {
          find: './WorkstreamEditorTabs',
          replacement: resolve(agentModeShellShims, 'WorkstreamEditorTabs.tsx'),
        },
        {
          find: './WorkstreamSessionTabs',
          replacement: resolve(agentModeShellShims, 'WorkstreamSessionTabs.tsx'),
        },
        {
          find: './FilesEditedSidebar',
          replacement: resolve(agentModeShellShims, 'FilesEditedSidebar.tsx'),
        },
        {
          find: './ArchiveWorktreeDialog',
          replacement: resolve(agentModeShellShims, 'ArchiveWorktreeDialog.tsx'),
        },
        {
          find: /^prismjs$/,
          replacement: resolve(storybookDir, 'prismStorybookShim.ts'),
        },
      ],
      dedupe: [
        ...new Set([
          ...(config.resolve?.dedupe ?? []),
          'react',
          'react-dom',
          '@nimbalyst/runtime',
        ]),
      ],
    };

    config.server = {
      ...config.server,
      fs: {
        ...config.server?.fs,
        allow: [
          ...(config.server?.fs?.allow ?? []),
          resolve(packageRoot, 'src'),
          resolve(packageRoot, 'node_modules'),
          resolve(workspaceRoot, 'node_modules'),
          resolve(packageRoot, '../runtime/src'),
        ],
      },
    };

    return config;
  },
};

export default config;
