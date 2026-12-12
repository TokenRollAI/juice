export type JuiceTheme = 'light' | 'dark';
export type JuiceFill = 'slab' | 'solid';

type State = Record<string, unknown>;
type Listener = () => void;

export type JuiceAgentStep = {
  action: string;
  payload?: unknown;
  /** Fields of the committed state to verify. Arrays must match in order. */
  matches: State;
};
export type JuiceAgentResult = 'verified' | 'rejected' | 'timeout' | 'aborted' | 'unmounted';

export type JuiceAgentNodeEntry = {
  id: string;
  type: string;
  getState: () => State;
  getActions?: () => string[];
  act: (action: string, payload?: unknown) => boolean;
};

export type JuiceAgentBridge = {
  snapshot: () => Record<string, { type: string; state: State }>;
  query: (typeOrId?: string) => Array<{ id: string; type: string; state: State }>;
  act: (id: string, action: string, payload?: unknown) => boolean;
  /** Optional for compatibility with hosts implementing the original bridge. */
  actions?: (id: string) => string[];
  subscribe?: (id: string, listener: Listener) => () => void;
  /** Execute once, then wait for the same mounted node to report the requested state. */
  run?: (
    id: string,
    step: JuiceAgentStep,
    options?: { timeout?: number; signal?: AbortSignal },
  ) => Promise<JuiceAgentResult>;
};

// A project can mix npm, Vue and copied registry components. Those builds have
// separate module caches but must register against the same browser bridge.
const registryKey = Symbol.for('@tokenroll/juice/agent-registry-v1');
type Registry = {
  nodes: Map<string, JuiceAgentNodeEntry>;
  watchers: Map<string, Set<Listener>>;
};
const scope: { [registryKey]?: Registry } =
  typeof window === 'undefined' ? {} : (window as Window & { [registryKey]?: Registry });
const { nodes, watchers } = (scope[registryKey] ??= {
  nodes: new Map<string, JuiceAgentNodeEntry>(),
  watchers: new Map<string, Set<Listener>>(),
});

function equalValue(actual: unknown, expected: unknown): boolean {
  if (Object.is(actual, expected)) return true;
  if (Array.isArray(expected)) {
    return (
      Array.isArray(actual) &&
      actual.length === expected.length &&
      expected.every((value, i) => equalValue(actual[i], value))
    );
  }
  if (!actual || !expected || typeof actual !== 'object' || typeof expected !== 'object' || Array.isArray(actual))
    return false;
  return (
    Object.keys(actual).length === Object.keys(expected).length && matchesFields(actual as State, expected as State)
  );
}

function matchesFields(state: State, expected: State) {
  return Object.entries(expected).every(([key, value]) => Object.hasOwn(state, key) && equalValue(state[key], value));
}

/** Publish after committing a state change, never from a render or a state setter. */
export function notifyJuiceAgentNode(id: string) {
  watchers.get(id)?.forEach((listener) => listener());
}

const bridge: JuiceAgentBridge = {
  snapshot() {
    return Object.fromEntries(Array.from(nodes, ([id, entry]) => [id, { type: entry.type, state: entry.getState() }]));
  },
  query(typeOrId) {
    const matches = [];
    const needle = typeOrId?.toLowerCase();
    for (const [id, entry] of nodes) {
      if (!needle || id === typeOrId || entry.type.toLowerCase().includes(needle)) {
        matches.push({ id, type: entry.type, state: entry.getState() });
      }
    }
    return matches;
  },
  act(id, action, payload) {
    return nodes.get(id)?.act(action, payload) ?? false;
  },
  actions(id) {
    return nodes.get(id)?.getActions?.() ?? [];
  },
  async run(id, step, { timeout = 3000, signal } = {}) {
    if (signal?.aborted) return 'aborted';
    const node = nodes.get(id);
    if (
      !node ||
      !step?.matches ||
      typeof step.matches !== 'object' ||
      Array.isArray(step.matches) ||
      !Object.keys(step.matches).length
    )
      return 'rejected';
    if (!node.act(step.action, step.payload)) return 'rejected';
    return new Promise<JuiceAgentResult>((resolve, reject) => {
      const timer = setTimeout(() => finish('timeout'), timeout);
      const stop = bridge.subscribe!(id, check);
      signal?.addEventListener('abort', abort, { once: true });
      function cleanup() {
        clearTimeout(timer);
        stop();
        signal?.removeEventListener('abort', abort);
      }
      function abort() {
        finish('aborted');
      }
      function finish(result: JuiceAgentResult) {
        cleanup();
        resolve(result);
      }
      function check() {
        try {
          if (signal?.aborted) abort();
          else if (node !== nodes.get(id)) finish('unmounted');
          else if (matchesFields(node!.getState(), step.matches)) finish('verified');
        } catch (error) {
          cleanup();
          reject(error);
        }
      }
      // Also handle synchronous actions and idempotent updates without a notification.
      check();
    });
  },
  subscribe(id, listener) {
    let set = watchers.get(id);
    if (!set) watchers.set(id, (set = new Set()));
    set.add(listener);
    return () => {
      if (set.delete(listener) && !set.size) watchers.delete(id);
    };
  },
};

export function ensureJuiceAgentBridge(): JuiceAgentBridge | null {
  if (typeof window === 'undefined') return null;
  const host = window as Window & { __juiceAgent?: JuiceAgentBridge };
  return (host.__juiceAgent ??= bridge);
}

ensureJuiceAgentBridge();

export function registerJuiceAgentNode(entry: JuiceAgentNodeEntry): () => void {
  ensureJuiceAgentBridge();
  nodes.set(entry.id, entry);
  notifyJuiceAgentNode(entry.id);
  return () => {
    // Entering and exiting panels can briefly share an id.
    if (nodes.get(entry.id) === entry) unregisterJuiceAgentNode(entry.id);
  };
}

export function unregisterJuiceAgentNode(id: string): void {
  if (nodes.delete(id)) notifyJuiceAgentNode(id);
}
