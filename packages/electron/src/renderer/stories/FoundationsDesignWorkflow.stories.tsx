import type { CSSProperties, ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { getBaseThemeColors } from '@nimbalyst/runtime/editor/themes/registry';
import type { ExtendedThemeColors } from '@nimbalyst/runtime/editor/themes/types';
import crystalDarkTheme from '@nimbalyst/runtime/themes/builtin/crystal-dark/theme.json';

const foundationsSourceFiles = [
  'packages/electron/src/renderer/index.css',
  'packages/electron/.storybook/preview.tsx',
  'packages/electron/.storybook/preview.css',
  'packages/runtime/src/editor/themes/NimbalystTheme.css',
  'packages/runtime/src/editor/themes/AgentElementsThemeAliases.css',
  'packages/runtime/src/editor/themes/registry.ts',
  'packages/runtime/src/themes/builtin/crystal-dark/theme.json',
  'packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css',
  'packages/electron/THEMING.md',
  'DESIGN.md',
  'PRODUCT.md',
  'docs/design-iteration-source-map.json',
];

const crystalDarkColors: ExtendedThemeColors = {
  ...getBaseThemeColors(true),
  ...(crystalDarkTheme.colors as Partial<ExtendedThemeColors>),
};

const themePalettes = [
  {
    id: 'light',
    name: 'Light',
    colors: getBaseThemeColors(false),
    scene: 'Daytime app review with dense panels and readable code.',
  },
  {
    id: 'dark',
    name: 'Dark',
    colors: getBaseThemeColors(true),
    scene: 'Long agent session in the desktop app without high-contrast glare.',
  },
  {
    id: 'crystal-dark',
    name: 'Crystal Dark',
    colors: crystalDarkColors,
    scene: 'Slate extension theme, useful for contrast drift checks.',
  },
] as const;

const tokenBridgeRows = [
  {
    role: 'Canvas',
    nim: '--nim-bg',
    an: '--an-background',
    use: 'app surface, transcript background',
  },
  {
    role: 'Panel',
    nim: '--nim-bg-secondary',
    an: '--an-background-secondary',
    use: 'sidebars, tool cards, review frames',
  },
  {
    role: 'Text',
    nim: '--nim-text',
    an: '--an-foreground',
    use: 'primary UI text and transcript copy',
  },
  {
    role: 'Muted text',
    nim: '--nim-text-muted',
    an: '--an-foreground-muted',
    use: 'identity rows, labels, metadata',
  },
  {
    role: 'Border',
    nim: '--nim-border',
    an: '--an-border-color',
    use: 'quiet panel boundaries and tool shells',
  },
  {
    role: 'Focus',
    nim: '--nim-border-focus',
    an: '--an-focus-ring',
    use: 'keyboard focus and active affordances',
  },
  {
    role: 'Primary',
    nim: '--nim-primary',
    an: '--an-primary-color',
    use: 'selected state, send button, links',
  },
  {
    role: 'Code',
    nim: '--nim-code-bg',
    an: '--an-code-background',
    use: 'terminal, markdown code, raw disclosure',
  },
] as const;

const semanticRows = [
  {
    label: 'Success',
    token: '--nim-success',
    bg: '--nim-diff-add-bg',
    detail: 'completed edit, healthy runtime, synced state',
  },
  {
    label: 'Warning',
    token: '--nim-warning',
    bg: '--nim-bg-tertiary',
    detail: 'degraded capability, risky permission, retry path',
  },
  {
    label: 'Error',
    token: '--nim-error',
    bg: '--nim-diff-remove-bg',
    detail: 'failed tool, blocked provider, rejected patch',
  },
  {
    label: 'Info',
    token: '--nim-info',
    bg: '--nim-bg-selected',
    detail: 'runtime notice, selected file, active model',
  },
] as const;

const radiusRows = [
  ['--an-radius-xs', '4px', 'dense chrome, swatches'],
  ['--an-radius-sm', '6px', 'tabs, status chips'],
  ['--an-tool-border-radius', '10px', 'Agent Elements tool cards'],
  ['--an-border-radius', '16px', 'composer and direct Agent Elements primitives'],
] as const;

const spacingRows = [
  ['--an-spacing-xxs', '2px'],
  ['--an-spacing-xs', '4px'],
  ['--an-spacing-sm', '8px'],
  ['--an-spacing-md', '10px'],
  ['--an-spacing-lg', '12px'],
  ['--an-spacing-xl', '14px'],
  ['--an-spacing-xxl', '16px'],
] as const;

const typographyRows = [
  {
    label: 'UI body',
    sample: 'Agent transcript copy uses 14px system UI at 1.45 line height.',
    meta: 'system sans, 14px, 400, 1.45',
    mono: false,
  },
  {
    label: 'Metadata',
    sample: 'provider, model, status, timestamp',
    meta: 'system sans, 12px, 400 to 500, 1.35',
    mono: false,
  },
  {
    label: 'Code',
    sample: 'npm run build-storybook --workspace packages/electron',
    meta: 'ui-monospace, 12px, 400, 1.333',
    mono: true,
  },
] as const;

const motionRows = [
  ['--an-motion-duration-fast', '150ms', 'hover, focus, control feedback'],
  ['--an-motion-duration-entry', '180ms', 'row and disclosure entry'],
  ['--an-motion-duration-emphasis', '220ms', 'attention and error feedback'],
  ['--an-motion-duration-pulse', '1.2s', 'streaming and running status pulse'],
  ['--an-motion-stagger-row', '60ms', 'transcript row cadence'],
  ['--an-motion-stagger-item', '80ms', 'tool update cadence'],
  ['--an-motion-ease-out', 'cubic-bezier(0.16, 1, 0.3, 1)', 'product ease-out'],
  ['--an-motion-ease-pulse', 'ease-out', 'streaming pulse fallback'],
] as const;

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

const meta = {
  title: 'Design Workflow/Foundations/Tokens and Themes',
  parameters: {
    designWorkflow: {
      sourceMapId: 'foundations-tokens-themes',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: foundationsSourceFiles,
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: '60:2',
        sharedPluginDataKey: 'sourceMapManifest',
      },
      codeConnect: {
        status: 'waived-deferred',
        realStatus: 'blocked',
        milestoneDecision: 'waived',
        actionNeeded: false,
        equivalent: 'docs/design-iteration-source-map.json',
      },
      selectors: [
        '[data-testid="foundations-design-workflow"]',
        '[data-testid="foundations-theme-matrix"]',
        '[data-testid="foundations-token-bridge"]',
        '[data-testid="foundations-motion-tokens"]',
        '[data-testid="foundations-semantic-states"]',
        '[data-testid="foundations-compact-stress"]',
        '[data-testid="foundations-motion-trace"]',
      ],
      motionTokens: motionRows.map(([name]) => name),
      proofArtifacts: [
        'output/playwright/design-iteration-foundations-lab/foundations-state-matrix.png',
        'output/playwright/design-iteration-foundations-lab/foundations-reduced-motion.png',
        'output/playwright/design-iteration-foundations-lab/foundations-compact-stress.png',
        'output/playwright/design-iteration-foundations-lab/foundations-motion-trace.webm',
      ],
      proofTargets: [
        'light dark crystal-dark tokens',
        'Nimbalyst to Agent Elements aliases',
        'typography radius spacing foundations',
        'semantic status states',
        'compact narrow token review stress',
        'empty no-drift token audit state',
        'error recovery alias mismatch state',
        'loading progress token sync state',
        'long overflow token path stress',
        'motion video trace',
        'normal and reduced motion tokens',
      ],
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function cssVariableStyle(colors: ExtendedThemeColors): CSSProperties {
  const style: Record<string, string> = {};

  for (const [name, value] of Object.entries(colors)) {
    if (value) {
      style[`--nim-${name}`] = value;
    }
  }

  for (const [alias, colorKey] of agentElementsAliasMap) {
    const value = colors[colorKey];
    if (value) {
      style[alias] = value;
    }
  }

  return style as CSSProperties;
}

function variableStyle(variableName: string, property = '--smarty-foundations-swatch'): CSSProperties {
  return { [property]: `var(${variableName})` } as CSSProperties;
}

function FoundationsShell({
  children,
  label,
  layout,
  scopeMotion,
}: {
  children: ReactNode;
  label: string;
  layout?: 'compact';
  scopeMotion?: 'reduced' | 'slow';
}) {
  return (
    <main className="smarty-storybook-canvas">
      <section
        className="smarty-storybook-surface smarty-foundations-lab-surface smarty-motion-scope"
        data-component="FoundationsDesignWorkflow"
        data-layout={layout}
        data-motion={scopeMotion}
        data-testid="foundations-design-workflow"
      >
        <header className="smarty-storybook-meta">
          <div>
            <h1>Foundations / Tokens and Themes</h1>
            <p>
              Runtime theme colors, Agent Elements aliases, spacing, radius,
              typography, semantic states, and motion tokens for design review.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{label}</span>
        </header>
        {children}
      </section>
    </main>
  );
}

function FoundationsPanel({
  children,
  label,
  testId,
}: {
  children: ReactNode;
  label: string;
  testId?: string;
}) {
  return (
    <section className="smarty-foundations-panel" data-component="FoundationsPanel" data-testid={testId}>
      <div className="smarty-foundations-panel-label">{label}</div>
      <div className="smarty-foundations-panel-body">{children}</div>
    </section>
  );
}

function ThemeMatrix() {
  return (
    <FoundationsPanel label="theme matrix" testId="foundations-theme-matrix">
      <div className="smarty-foundations-theme-grid">
        {themePalettes.map((theme) => (
          <article
            className="smarty-foundations-theme-card"
            data-theme={theme.id}
            key={theme.id}
            style={cssVariableStyle(theme.colors)}
          >
            <div className="smarty-foundations-theme-card-header">
              <strong>{theme.name}</strong>
              <code>{theme.id}</code>
            </div>
            <p>{theme.scene}</p>
            <div className="smarty-foundations-theme-swatches">
              {tokenBridgeRows.slice(0, 7).map((row) => (
                <div className="smarty-foundations-theme-swatch-row" key={`${theme.id}-${row.nim}`}>
                  <span
                    className="smarty-foundations-swatch"
                    style={variableStyle(row.nim)}
                  />
                  <code>{row.nim}</code>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </FoundationsPanel>
  );
}

function TokenBridge() {
  return (
    <FoundationsPanel label="token bridge" testId="foundations-token-bridge">
      <div className="smarty-foundations-token-table">
        {tokenBridgeRows.map((row) => (
          <div className="smarty-foundations-token-row" key={row.nim}>
            <span className="smarty-foundations-token-role">{row.role}</span>
            <span
              className="smarty-foundations-swatch"
              style={variableStyle(row.nim)}
            />
            <code>{row.nim}</code>
            <code>{row.an}</code>
            <span>{row.use}</span>
          </div>
        ))}
      </div>
    </FoundationsPanel>
  );
}

function TypeScale() {
  return (
    <FoundationsPanel label="typography">
      <div className="smarty-foundations-type-stack">
        {typographyRows.map((row) => (
          <div className="smarty-foundations-type-row" data-mono={row.mono} key={row.label}>
            <span>{row.label}</span>
            <p>{row.sample}</p>
            <code>{row.meta}</code>
          </div>
        ))}
      </div>
    </FoundationsPanel>
  );
}

function SpacingAndRadius() {
  return (
    <FoundationsPanel label="spacing and radius">
      <div className="smarty-foundations-scale-grid">
        <div className="smarty-foundations-scale-column">
          {spacingRows.map(([token, value]) => (
            <div className="smarty-foundations-scale-row" key={token}>
              <code>{token}</code>
              <span>{value}</span>
              <div
                className="smarty-foundations-spacing-bar"
                style={variableStyle(token, '--smarty-foundations-size')}
              />
            </div>
          ))}
        </div>
        <div className="smarty-foundations-scale-column">
          {radiusRows.map(([token, value, use]) => (
            <div className="smarty-foundations-radius-row" key={token}>
              <div
                className="smarty-foundations-radius-sample"
                style={variableStyle(token, '--smarty-foundations-radius')}
              />
              <div>
                <code>{token}</code>
                <span>{value}</span>
                <p>{use}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </FoundationsPanel>
  );
}

function SemanticStates() {
  return (
    <FoundationsPanel label="semantic states" testId="foundations-semantic-states">
      <div className="smarty-foundations-semantic-grid">
        {semanticRows.map((row) => (
          <article
            className="smarty-foundations-semantic-card"
            key={row.label}
            style={{
              ...variableStyle(row.token, '--smarty-foundations-status'),
              ...variableStyle(row.bg, '--smarty-foundations-status-bg'),
            }}
          >
            <span
              className="smarty-foundations-status-dot"
              style={variableStyle(row.token)}
            />
            <div>
              <strong>{row.label}</strong>
              <code>{row.token}</code>
              <p>{row.detail}</p>
            </div>
          </article>
        ))}
      </div>
    </FoundationsPanel>
  );
}

function MotionTokens() {
  return (
    <FoundationsPanel label="motion tokens" testId="foundations-motion-tokens">
      <div className="smarty-foundations-motion-layout">
        <div className="smarty-foundations-motion-list">
          {motionRows.map(([token, value, use]) => (
            <div className="smarty-foundations-motion-row" key={token}>
              <code>{token}</code>
              <span>{value}</span>
              <p>{use}</p>
            </div>
          ))}
        </div>
        <div className="smarty-foundations-motion-stage" aria-label="motion token preview">
          <div className="smarty-foundations-motion-probe">
            <span />
            <strong>Streaming state</strong>
            <p>Entry, pulse, and stagger tokens collapse under reduced motion.</p>
          </div>
        </div>
      </div>
    </FoundationsPanel>
  );
}

function FoundationsStressStates() {
  const longTokenPath = 'packages/runtime/src/editor/themes/AgentElementsThemeAliases.css -> --an-background-secondary -> --nim-bg-secondary -> color-mix(in_srgb,var(--nim-bg)_96%,var(--nim-text)_4%)';

  return (
    <div className="smarty-foundations-stress-grid" data-testid="foundations-compact-stress">
      <FoundationsPanel label="compact token review">
        <div className="smarty-foundations-compact-token-stack">
          {tokenBridgeRows.slice(0, 5).map((row) => (
            <div className="smarty-foundations-compact-token-row" key={row.nim}>
              <span
                className="smarty-foundations-swatch"
                style={variableStyle(row.nim)}
              />
              <code>{row.nim}</code>
              <code>{row.an}</code>
            </div>
          ))}
        </div>
      </FoundationsPanel>

      <FoundationsPanel label="empty no-drift audit">
        <div className="smarty-foundations-state-card" data-status="empty">
          <strong>No unmapped Agent Elements aliases</strong>
          <span>
            Empty audit state remains visible so agents do not invent a second
            token system when there is nothing to fix.
          </span>
        </div>
      </FoundationsPanel>

      <FoundationsPanel label="error recovery">
        <div className="smarty-foundations-state-card" data-status="error">
          <strong>Alias mismatch recovery</strong>
          <span>
            If a token drifts, the review path points back to `--nim-*` source
            variables before any visual change lands.
          </span>
        </div>
      </FoundationsPanel>

      <FoundationsPanel label="loading progress">
        <div className="smarty-foundations-state-card" data-status="loading">
          <span className="smarty-foundations-progress-dot" />
          <div>
            <strong>Refreshing theme variable inventory</strong>
            <span>Storybook, source map, and proof gallery are being reconciled.</span>
          </div>
        </div>
      </FoundationsPanel>

      <FoundationsPanel label="long overflow source path">
        <div className="smarty-foundations-state-card" data-status="long">
          <strong>Overflow path stress</strong>
          <code>{longTokenPath}</code>
        </div>
      </FoundationsPanel>
    </div>
  );
}

function FoundationsMotionTrace() {
  return (
    <div className="smarty-foundations-grid" data-testid="foundations-motion-trace">
      <MotionTokens />
      <FoundationsPanel label="motion trace checkpoint">
        <div className="smarty-foundations-motion-trace-stage">
          <span className="smarty-foundations-progress-dot" />
          <div>
            <strong>Token motion trace</strong>
            <span>
              Duration, pulse, stagger, and reduced-motion behavior stay
              source-backed and reviewable as proof artifacts.
            </span>
          </div>
        </div>
      </FoundationsPanel>
    </div>
  );
}

function FoundationsMatrix() {
  return (
    <div className="smarty-foundations-grid">
      <ThemeMatrix />
      <TokenBridge />
      <div className="smarty-foundations-two-column">
        <TypeScale />
        <SpacingAndRadius />
      </div>
      <div className="smarty-foundations-two-column">
        <SemanticStates />
        <MotionTokens />
      </div>
    </div>
  );
}

export const FoundationsStateMatrix: Story = {
  render: () => (
    <FoundationsShell label="state matrix">
      <FoundationsMatrix />
    </FoundationsShell>
  ),
};

export const ReducedMotionSnapshot: Story = {
  render: () => (
    <FoundationsShell label="reduced" scopeMotion="reduced">
      <FoundationsMatrix />
    </FoundationsShell>
  ),
};

export const ThemeSystemMatrix: Story = {
  render: () => (
    <FoundationsShell label="themes">
      <ThemeMatrix />
      <TokenBridge />
      <SemanticStates />
    </FoundationsShell>
  ),
};

export const CompactStressStates: Story = {
  render: () => (
    <FoundationsShell label="compact empty error loading overflow" layout="compact" scopeMotion="slow">
      <FoundationsStressStates />
    </FoundationsShell>
  ),
};

export const MotionTraceReview: Story = {
  render: () => (
    <FoundationsShell label="motion trace" scopeMotion="slow">
      <FoundationsMotionTrace />
    </FoundationsShell>
  ),
};
