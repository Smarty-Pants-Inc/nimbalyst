const Prism = {
  util: {
    clone<T>(value: T): T {
      if (Array.isArray(value)) {
        return value.map((item) => Prism.util.clone(item)) as T;
      }
      if (value && typeof value === 'object') {
        return Object.fromEntries(
          Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, Prism.util.clone(item)])
        ) as T;
      }
      return value;
    },
  },
  languages: {
    markup: {
      tag: {
        addInlined() {},
        addAttribute() {},
      },
    },
    extend(language: string, definition: Record<string, unknown>) {
      return {
        ...((Prism.languages as Record<string, unknown>)[language] as Record<string, unknown> | undefined),
        ...definition,
      };
    },
    insertBefore(language: string, _before: string, insert: Record<string, unknown>) {
      (Prism.languages as Record<string, unknown>)[language] = {
        ...((Prism.languages as Record<string, unknown>)[language] as Record<string, unknown> | undefined),
        ...insert,
      };
    },
  },
  hooks: {
    add() {},
    run() {},
  },
  highlight(code: string) {
    return code;
  },
  tokenize(code: string) {
    return [code];
  },
};

(globalThis as any).Prism = (globalThis as any).Prism ?? Prism;

export default (globalThis as any).Prism;
