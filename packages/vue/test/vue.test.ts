import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createRenderer, createSSRApp, defineComponent, h, nextTick, ref } from 'vue';
import { renderToString } from 'vue/server-renderer';
import type { JuiceAgentBridge } from '@tokenroll/juice/core';

let juice: typeof import('../src/index.ts');
const browser: { __juiceAgent?: JuiceAgentBridge } = {};

beforeAll(async () => {
  vi.stubGlobal('window', browser);
  try {
    juice = await import('../src/index.ts');
  } finally {
    vi.unstubAllGlobals();
  }
});

afterAll(() => vi.unstubAllGlobals());

describe('@juice-ui/vue SSR', () => {
  it('renders native field descriptions, a mixed checkbox and a locked review without leaking to the bridge',async()=>{
    const {JTextField,JCheckbox,JChangeReview,JButton}=juice;
    const html=await renderToString(createSSRApp({
      render:()=>h('section',[
        h(JTextField,{id:'address',label:'Address',modelValue:'my studio',hint:'Hyphens only',error:'Replace the space'}),
        h(JCheckbox,{label:'Select all',indeterminate:true}),
        h(JButton,{type:'submit',loading:true},()=> 'Save'),
        h(JChangeReview,{id:'fields',label:'Changes',status:'applied',modelValue:['title'],
          changes:[{id:'title',label:'Title',before:'Draft',after:'Final'}],canUndo:true}),
      ])
    }));
    expect(html).toContain('aria-describedby="address-hint address-error"');
    expect(html).toContain('for="address"');
    expect(html).toContain('value="my studio"');
    expect(html).toContain('aria-checked="mixed"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('1 change applied');
    expect(html).toContain('Undo');
    expect(browser.__juiceAgent?.query('address')).toEqual([]);
  });

  it('renders provider tokens, concentric blocks and the React odometer structure', async () => {
    const { JProvider, JStateButton, JScrubPanel, JRollingNumber, JComposer,
      JToolApprovalGate, JGroundedAnswer, JSubagentSwarmBoard } = juice;

    const html = await renderToString(createSSRApp({
      render: () => h(JProvider, { theme: 'light', fill: 'solid', animate: false }, () => [
        h(JStateButton, { id: 'ssr-transfer', stage: 'confirming', amount: 12.5 }),
        h(JScrubPanel, { tension: 60, snapGrid: false }),
        h(JRollingNumber, { value: -1234.5, prefix: '$', decimals: 2, suffix: ' USD' }),
        h(JComposer, { modelValue: '<draft>', model: 'Codex' }),
        h(JToolApprovalGate, { status: 'denied', tool: 'search.docs', command: 'index <draft>' }),
        h(JGroundedAnswer, { activeCitation: 2 }),
        h(JSubagentSwarmBoard, { allDone: true }),
      ]),
    }));

    expect(html).toContain('class="juice-root" data-theme="light" data-fill="dark" data-tone="solid" data-animate="off"');
    expect(html).toContain('class="j-slab j-state-card" data-state="confirming"');
    expect(html).toContain('j-slab j-scrub-panel');
    expect(html).toContain('aria-valuenow="60"');
    expect(html).toContain('data-checked="false"');
    expect(html).toContain('aria-label="$-1,234.50 USD"');
    expect(html).toMatch(/class="j-rolling-digit-col"[^>]*><span class="j-rolling-digit-ribbon" style="transform:translateY\(-10%\);"><span>0<\/span><span>1<\/span>/);
    expect(html).toContain('j-slab j-composer');
    expect(html).toContain('&lt;draft&gt;');
    expect(html).toContain('Codex');
    expect(html).toContain('class="j-slab j-ai-card" data-state="denied"');
    expect(html).toContain('index &lt;draft&gt;');
    expect(html).toContain('data-citation="2"');
    expect(html).toContain('ui-sdk.dev/behaviors');
    expect(html).toContain('class="j-slab j-ai-card" data-state="done"');
    expect(html).toContain('3 completed');
    expect(browser.__juiceAgent?.query('ssr-transfer')).toEqual([]);
  });

  it('renders the remaining tactile and agent primitives', async () => {
    const { JBadge, JKbd, JSwitch, JSegmentedControl, JSlideConfirm, JDynamicIsland,
      JMorphCard, JToastStack, JThinkingMorph, JContextBudgetMeter } = juice;
    const html = await renderToString(createSSRApp({
      render: () => h('main', [
        h(JBadge, { tone: 'signal' }, () => 'Live'),
        h(JKbd, null, () => 'Enter'),
        h(JSwitch, { defaultChecked: true }),
        h(JSegmentedControl, { options: [{ value: 'one', label: 'One' }] }),
        h(JSlideConfirm, { confirmed: true }),
        h(JDynamicIsland, { mode: 'expanded' }),
        h(JMorphCard, { opened: true }),
        h(JToastStack),
        h(JThinkingMorph, { step: 1 }),
        h(JContextBudgetMeter, { compacted: true }),
      ]),
    }));

    for (const name of ['j-badge', 'j-kbd', 'j-switch', 'j-seg', 'j-slide-wrap',
      'j-island-stage', 'j-morph-card', 'j-toast-stage', 'j-thinking-card', 'j-ai-stack-bar']) {
      expect(html).toContain(name);
    }
    expect(html).toContain('data-checked="true"');
    expect(html).toContain('data-confirmed="true"');
    expect(html).toContain('data-mode="expanded"');
    expect(html).toContain('data-opened="true"');
    expect(html).toContain('data-step="1"');
    expect(html).toContain('aria-valuenow="42"');
  });

  it('renders a static, accessible selection and inherits provider settings before hydration', async () => {
    const { JProvider, JSegmentedControl, JSwitch, JRollingNumber } = juice;
    const html = await renderToString(createSSRApp({
      render: () => h(JProvider, { theme: 'dark', fill: 'solid', animate: false }, () =>
        h(JProvider, { animate: true }, () => [
          h(JSegmentedControl, {
            options: [
              { value: 'day', label: 'Day', disabled: true },
              { value: 'week', label: 'Week', id: 'week-tab', controls: 'week-panel' },
            ],
          }),
          h(JSwitch, { label: 'Email updates', name: 'updates', value: 'email', defaultChecked: true }),
          h(JRollingNumber, { value: 12, format: value => `${value} 件` }),
        ]),
      ),
    }));

    expect(html.match(/data-theme="dark" data-fill="dark" data-tone="solid" data-animate="off"/g)).toHaveLength(2);
    expect(html).toContain('class="j-seg-indicator" aria-hidden="true" style="visibility:hidden;"');
    expect(html).not.toContain('data-motion="true"');
    expect(html).toMatch(/<button[^>]+disabled[^>]+aria-selected="false"[^>]+tabindex="-1"/);
    expect(html).toMatch(/id="week-tab"[^>]+aria-controls="week-panel"[^>]+aria-selected="true"[^>]+tabindex="0"/);
    expect(html).toContain('Email updates');
    expect(html).toMatch(/<input[^>]+name="updates"[^>]+value="email"[^>]+checked/);
    expect(html).toContain('aria-label="12 件"');
  });
});

type HostNode = {
  parent: HostNode | null;
  children: HostNode[];
};

function hostNode(): HostNode {
  return { parent: null, children: [] };
}

// A minimal Vue renderer exercises mount, reactive props and unmount in Node.
const renderer = createRenderer<HostNode, HostNode>({
  createElement: hostNode,
  createText: hostNode,
  createComment: hostNode,
  setText() {},
  setElementText() {},
  patchProp() {},
  parentNode: node => node.parent,
  nextSibling: node => node.parent?.children[node.parent.children.indexOf(node) + 1] ?? null,
  insert(node, parent, anchor = null) {
    node.parent = parent;
    const index = anchor ? parent.children.indexOf(anchor) : parent.children.length;
    parent.children.splice(index, 0, node);
  },
  remove(node) {
    if (!node.parent) return;
    node.parent.children.splice(node.parent.children.indexOf(node), 1);
    node.parent = null;
  },
});

describe('@juice-ui/vue Agent Bridge', () => {
  function bridge() {
    const installed = browser.__juiceAgent;
    if (!installed) throw new Error('Juice did not install the Agent Bridge');
    return installed;
  }

  it('re-exports the shared bridge and sound runtime', async () => {
    const react = await import('@tokenroll/juice');
    expect(juice.JUICE_SOUND_CATALOG).toBe(react.JUICE_SOUND_CATALOG);
    expect(juice.playJuiceSound).toBe(react.playJuiceSound);
    expect(juice.registerJuiceAgentNode).toBe(react.registerJuiceAgentNode);

    let count = 0;
    const unregister = juice.registerJuiceAgentNode({
      id: 'external', type: 'Counter',
      getState: () => ({ count }),
      act(action, payload) {
        if (action !== 'add' || typeof payload !== 'number') return false;
        count += payload;
        return true;
      },
    });
    try {
      expect(bridge().act('external', 'add', 2)).toBe(true);
      expect(bridge().snapshot().external).toEqual({ type: 'Counter', state: { count: 2 } });
      expect(bridge().act('external', 'missing')).toBe(false);
    } finally {
      unregister();
    }
    expect(bridge().query('external')).toEqual([]);
  });

  it('publishes reactive changes even when only a nested slot consumes the new value',async()=>{
    const host=renderer.createApp(defineComponent({
      setup:()=>()=>h(juice.JMorphCard,{id:'vue-limit'}),
    }));
    host.mount(hostNode());
    const notify=vi.fn();
    const stop=bridge().subscribe!('vue-limit',notify);
    try{
      expect(bridge().act('vue-limit','setLimit',5000)).toBe(true);
      expect(notify).not.toHaveBeenCalled();
      await nextTick();
      expect(notify).toHaveBeenCalledOnce();
      expect(bridge().snapshot()['vue-limit']?.state.limit).toBe(5000);
    }finally{
      stop();host.unmount();
    }
  });

  it('drives Vue state and emits controlled updates, then unregisters on ID change and unmount', async () => {
    const { JSwitch, JComposer, JToolApprovalGate, JGroundedAnswer,
      JContextBudgetMeter, JSubagentSwarmBoard, useJuiceAgentNode } = juice;
    const checked = ref(false);
    const nodeId = ref<string | undefined>('vue-switch');
    const sent = vi.fn();
    const host = renderer.createApp(defineComponent({
      setup() {
        const calls = ref(0);
        useJuiceAgentNode('vue-counter', 'Counter', () => ({ calls: calls.value }), {
          increment: () => { calls.value++; },
        });
        return () => h('main', [
          h(JSwitch, {
            id: nodeId.value, modelValue: checked.value,
            'onUpdate:modelValue': (value: boolean) => { checked.value = value; },
          }),
          h(JComposer, { id: 'vue-composer', onSend: sent }),
          h(JToolApprovalGate, { id: 'vue-gate', allowAgentDecision: true }),
          h(JToolApprovalGate, { id: 'vue-private', command: 'private details' }),
          h(JGroundedAnswer, { id: 'vue-answer' }),
          h(JContextBudgetMeter, { id: 'vue-budget' }),
          h(JSubagentSwarmBoard, { id: 'vue-swarm' }),
        ]);
      },
    }));

    host.mount(hostNode());
    try {
      const agent = bridge();
      expect(agent.act('vue-switch', 'toggle')).toBe(true);
      expect(checked.value).toBe(true);
      await nextTick();
      expect(agent.query('Switch')).toEqual([{ id: 'vue-switch', type: 'Switch', state: { checked: true } }]);
      expect(agent.act('vue-counter', 'constructor')).toBe(false);
      expect(agent.act('vue-counter', 'increment')).toBe(true);
      expect(agent.snapshot()['vue-counter']?.state.calls).toBe(1);

      expect(agent.act('vue-composer', 'submit')).toBe(true);
      expect(sent).not.toHaveBeenCalled();
      expect(agent.act('vue-composer', 'type', 'Check token contrast')).toBe(true);
      expect(agent.act('vue-composer', 'cycleModel')).toBe(true);
      expect(agent.act('vue-composer', 'submit')).toBe(true);
      expect(sent).toHaveBeenCalledExactlyOnceWith('Check token contrast');
      expect(agent.snapshot()['vue-composer']?.state).toEqual({
        text: 'Check token contrast', model: 'Gemini 4', sentCount: 1,
      });

      expect(agent.actions?.('vue-private')).toEqual([]);
      expect(agent.act('vue-private','approve')).toBe(false);
      expect(agent.snapshot()['vue-private']?.state).not.toHaveProperty('command');
      expect(agent.act('vue-gate', 'approve')).toBe(true);
      expect(agent.act('vue-answer', 'selectCitation', 3)).toBe(true);
      expect(agent.act('vue-budget', 'compact')).toBe(true);
      expect(agent.act('vue-swarm', 'completeAll')).toBe(true);
      const state = agent.snapshot();
      expect(state['vue-gate']?.state.status).toBe('approved');
      expect(state['vue-answer']?.state.activeCitation).toBe(3);
      expect(state['vue-budget']?.state.used).toBe(42);
      expect(state['vue-swarm']?.state.allDone).toBe(true);

      nodeId.value = 'vue-switch-renamed';
      await nextTick();
      expect(agent.act('vue-switch', 'toggle')).toBe(false);
      expect(agent.query('vue-switch-renamed')[0]?.state.checked).toBe(true);
    } finally {
      host.unmount();
    }
    expect(bridge().query()).toEqual([]);
  });

  it('lists actions, publishes committed state, and tracks reactive agent IDs', async () => {
    const { JSegmentedControl, JSwitch, useJuiceAgentNode } = juice;
    const id = ref('motion-example');
    const selected = ref('day');
    const disabled = ref(false);
    const options = ref([
      { value: 'day', label: 'Day' },
      { value: 'week', label: 'Week', disabled: true },
      { value: 'month', label: 'Month' },
    ]);
    const host = renderer.createApp({
      setup() {
        useJuiceAgentNode(id, 'Example', () => ({ value: selected.value }), { blocked: () => false });
        return () => h('main', [
          h(JSegmentedControl, {
            id: 'period', options: options.value, modelValue: selected.value, disabled: disabled.value,
            'onUpdate:modelValue': value => { selected.value = value; },
          }),
          h(JSwitch, { id: 'switch', disabled: disabled.value }),
        ]);
      },
    });

    const agent = bridge();
    const changes = vi.fn(() => agent.snapshot().period?.state.value);
    const unsubscribe = agent.subscribe?.('period', changes);
    host.mount(hostNode());
    try {
      expect(agent.actions?.('period')).toEqual(['select']);
      expect(agent.actions?.('switch')).toEqual(['toggle', 'set']);
      expect(changes.mock.results.map(result => result.value)).toEqual(['day']);
      expect(agent.act('period', 'select', 'day')).toBe(false);
      expect(agent.act('period', 'select', 'week')).toBe(false);
      expect(agent.act('period', 'select', { value: 'month' })).toBe(false);
      expect(agent.act('period', 'select', 'month')).toBe(true);
      expect(changes).toHaveBeenCalledTimes(1);
      await nextTick();
      expect(agent.snapshot().period?.state).toEqual({ value: 'month' });
      expect(changes.mock.results.map(result => result.value)).toEqual(['day', 'month']);

      id.value = 'custom-motion';
      disabled.value = true;
      await nextTick();
      expect(agent.query('motion-example')).toEqual([]);
      expect(agent.query('custom-motion')[0]?.state.value).toBe('month');
      expect(agent.act('custom-motion', 'blocked')).toBe(false);
      expect(agent.act('period', 'select', 'day')).toBe(false);
      expect(agent.act('switch', 'toggle')).toBe(false);
      expect(changes).toHaveBeenCalledTimes(2);

      options.value = options.value.slice(0, 2);
      await nextTick();
      expect(agent.snapshot().period?.state.value).toBe('day');
    } finally {
      host.unmount();
      unsubscribe?.();
    }
    expect(bridge().query()).toEqual([]);
    expect(changes.mock.results.map(result => result.value)).toEqual(['day', 'month', 'day', undefined]);
  });

  it('only settles an outstanding transfer for the reviewed recipient', async () => {
    const recipient = ref('one@example.com');
    const host = renderer.createApp({ render: () => h(juice.JStateButton, {
      id: 'vue-transfer', recipient: recipient.value,
    }) });
    vi.useFakeTimers();
    host.mount(hostNode());
    try {
      const agent = bridge();
      const stage = () => agent.snapshot()['vue-transfer']?.state.stage;
      expect(agent.act('vue-transfer', 'press')).toBe(true);
      expect(stage()).toBe('confirming');
      expect(agent.act('vue-transfer', 'press')).toBe(true);
      expect(stage()).toBe('pending');
      await vi.advanceTimersByTimeAsync(650);
      expect(stage()).toBe('success');
      agent.act('vue-transfer', 'reset');
      agent.act('vue-transfer', 'press');
      agent.act('vue-transfer', 'press');
      agent.act('vue-transfer', 'reset');
      await vi.advanceTimersByTimeAsync(650);
      expect(stage()).toBe('idle');
      agent.act('vue-transfer', 'press');
      agent.act('vue-transfer', 'press');
      recipient.value = 'two@example.com';
      await nextTick();
      expect(stage()).toBe('idle');
      await vi.advanceTimersByTimeAsync(650);
      expect(stage()).toBe('idle');
    } finally {
      host.unmount();
      vi.useRealTimers();
    }
    expect(bridge().query('vue-transfer')).toEqual([]);
  });
});

describe('@juice-ui/vue motion policy', () => {
  it('shares one media listener across nested providers and cleans up after unmount', async () => {
    const { JProvider, useJuice, useJuiceMotion } = juice;
    const preference = Object.assign(new EventTarget(), { matches: false });
    const matchMedia = vi.fn(() => preference);
    const removeListener = vi.spyOn(preference, 'removeEventListener');
    const enabled = ref(true);
    const active = vi.fn();
    const theme = ref<'dark' | 'light'>('dark');
    const child = defineComponent({
      setup() {
        const motion = useJuiceMotion();
        const settings = useJuice();
        return () => {
          active(motion.active.value, settings.theme.value);
          return h('div');
        };
      },
    });
    const host = renderer.createApp({
      render: () => h(JProvider, { animate: enabled.value, theme: theme.value }, () =>
        h(JProvider, { animate: true }, () => h(child)),
      ),
    });

    vi.stubGlobal('window', { matchMedia });
    host.mount(hostNode());
    try {
      expect(active).toHaveBeenLastCalledWith(true, 'dark');
      expect(matchMedia).toHaveBeenCalledExactlyOnceWith('(prefers-reduced-motion: reduce)');
      enabled.value = false;
      theme.value = 'light';
      await nextTick();
      expect(active).toHaveBeenLastCalledWith(false, 'light');
      enabled.value = true;
      await nextTick();
      expect(active).toHaveBeenLastCalledWith(true, 'light');
      preference.matches = true;
      preference.dispatchEvent(new Event('change'));
      await nextTick();
      expect(active).toHaveBeenLastCalledWith(false, 'light');
    } finally {
      host.unmount();
      vi.unstubAllGlobals();
    }
    expect(removeListener).toHaveBeenCalledExactlyOnceWith('change', expect.any(Function));
  });
});
