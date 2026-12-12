import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { JNotificationBell, JNotificationCenter, JButton } from '../src/index.ts';
import { useModel } from '../src/runtime.ts';

describe('Vue notification surfaces', () => {
  it('restores an undo entry, including the explicit empty state', async () => {
    const html = await renderToString(createSSRApp(() => h(JNotificationCenter, {
      notifications: [], undoEntry: { kind: 'read', ids: ['private-id'] },
    })));
    expect(html).toContain('Undo');
    expect(html).not.toContain('private-id');
    const cleared = useModel<string | null>(() => null, 'previous', () => {});
    expect(cleared.value).toBeNull();
  });

  it('announces the full count independently of the badge cap or muted state', async () => {
    const markup = await renderToString(createSSRApp(() => h(JNotificationBell, { count: 174, muted: true })));
    expect(markup).toContain('Notifications, 174 unread');
    expect(markup).toContain('data-muted="true"');
    expect(markup).toContain('99+');
  });

  it('uses the same empty state and translated controls before hydration', async () => {
    const markup = await renderToString(createSSRApp(() => h(JNotificationCenter, {
      title: '消息', filter: 'unread', notifications: [], labels: { empty: '没有未读消息', showAll: '查看全部' },
    })));
    expect(markup).toContain('没有未读消息');
    expect(markup).toContain('查看全部');
    expect(markup).toContain('data-empty="true"');
  });

  it('reserves a leading icon slot in both busy and idle states', async () => {
    const render = (loading: boolean) => renderToString(createSSRApp(() =>
      h(JButton, { loading }, { leading: () => h('svg'), default: () => 'Continue' }),
    ));
    for (const loading of [false, true]) {
      const html = await render(loading);
      expect(html).toContain('data-has-leading="true"');
      expect(html).toContain('class="j-btn-leading"');
      expect(html).toContain('j-btn-spinner');
      expect(html).toContain('Continue');
    }
  });
});
