/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import * as primitives from '../primitives.ts';
import * as rootEntry from '../index.ts';
import {
  isEventInsideFloatingLayer,
  JUICE_FLOATING_LAYER_SELECTOR,
} from '../components-composable.tsx';

describe('@tokenroll/juice AppShell, Sidebar, AppHeader, PageHeader, StatStrip & KeyValueList', () => {
  const distDir = resolve(import.meta.dirname, '../../dist');

  it('opts into document scrolling per shell without changing nested viewport apps', () => {
    const { AppShell } = primitives;
    const html = renderToStaticMarkup(
      <AppShell scrollMode="document">
        <AppShell.Body><AppShell.Main><AppShell /></AppShell.Main></AppShell.Body>
      </AppShell>,
    );
    expect(html.match(/data-scroll="document"/g)).toHaveLength(1);
    expect(html).toContain('<main class="j-app-shell-main"><div class="j-app-shell"');
    expect(html).not.toContain('scrollMode=');
  });

  it('exports all new app-shell primitives from both @tokenroll/juice/primitives and @tokenroll/juice with zero motion/react imports', () => {
    const expected = [
      'AppShell',
      'useAppShell',
      'Sidebar',
      'AppHeader',
      'PageHeader',
      'StatStrip',
      'KeyValueList',
    ] as const;

    for (const key of expected) {
      expect(primitives[key], `primitives.${key} should be defined`).toBeDefined();
      expect(rootEntry[key], `index.${key} should equal primitives.${key}`).toBe(primitives[key]);
    }

    const appShellDist = readFileSync(join(distDir, 'components-app-shell.js'), 'utf8');
    expect(appShellDist.startsWith('"use client";')).toBe(true);
    expect(appShellDist).not.toContain('motion/react');
  });

  it('bundles styles-app-shell.css and DX CSS fixes into styles.css, scoped.css, layered.css, and tailwind.css', () => {
    const selectors = [
      '.j-app-shell',
      '.j-app-shell-sidebar',
      '.j-app-shell-body',
      '.j-app-shell-main',
      '.j-sidebar',
      '.j-sidebar-header',
      '.j-sidebar-item',
      '.j-sidebar-item-indicator',
      '.j-app-header',
      '.j-app-header-search',
      '.j-page-header',
      '.j-stat-strip',
      '.j-stat-strip-item',
      '.j-kv-list',
      '.j-kv-row',
      '.j-empty-state[data-variant="inline"]',
      '.j-tabs-list[data-variant="line"]',
      '.j-dialog-header:has(> [data-dialog-close="true"])',
    ];

    for (const file of ['styles.css', 'scoped.css', 'layered.css', 'tailwind.css']) {
      const css = readFileSync(join(distDir, file), 'utf8');
      for (const sel of selectors) {
        expect(css, `${file} should contain ${sel}`).toContain(sel);
      }
    }
  });

  it('renders AppShell + Sidebar collapse state, Sidebar.Item asChild, CollapsibleGroup, and mobile Sheet drawer', () => {
    const onCollapsedChange = vi.fn();
    const onMobileOpenChange = vi.fn();
    let capturedCtx: ReturnType<typeof primitives.useAppShell> = null;

    function ContextProbe() {
      capturedCtx = primitives.useAppShell();
      return null;
    }

    const renderShell = (collapsed: boolean, mobileOpen: boolean) =>
      renderToStaticMarkup(
        <primitives.AppShell.Root
          collapsed={collapsed}
          onCollapsedChange={onCollapsedChange}
          mobileOpen={mobileOpen}
          onMobileOpenChange={onMobileOpenChange}
          sidebarWidth={240}
          collapsedWidth={68}
        >
          <ContextProbe />
          <primitives.AppShell.Sidebar mobileTitle="Workspace navigation" mobileDescription="Primary sections">
            <primitives.Sidebar.Root>
              <primitives.Sidebar.Header>
                <span>Tool Bridge</span>
              </primitives.Sidebar.Header>
              <primitives.Sidebar.Content>
                <primitives.Sidebar.Group>
                  <primitives.Sidebar.GroupLabel>Core</primitives.Sidebar.GroupLabel>
                  <primitives.Sidebar.Item
                    asChild
                    active
                    icon={<svg data-icon="overview" />}
                    badge={<span>4</span>}
                    label="Overview"
                  >
                    <a href="/overview">Overview</a>
                  </primitives.Sidebar.Item>
                  <primitives.Sidebar.Item icon={<svg data-icon="devices" />} label="Devices">
                    Devices
                  </primitives.Sidebar.Item>
                </primitives.Sidebar.Group>
                <primitives.Sidebar.Separator />
                <primitives.Sidebar.CollapsibleGroup label="Resources" icon={<svg data-icon="res" />} defaultOpen>
                  <primitives.Sidebar.Item href="/store" label="Store">
                    Store
                  </primitives.Sidebar.Item>
                </primitives.Sidebar.CollapsibleGroup>
              </primitives.Sidebar.Content>
              <primitives.Sidebar.Footer>
                <primitives.Sidebar.CollapseTrigger />
              </primitives.Sidebar.Footer>
            </primitives.Sidebar.Root>
          </primitives.AppShell.Sidebar>
          <primitives.AppShell.Body>
            <primitives.AppShell.Header>
              <primitives.AppHeader.Left>
                <primitives.AppHeader.MobileTrigger />
                <primitives.AppHeader.Brand title="Tool Bridge" tag="v2" />
              </primitives.AppHeader.Left>
              <primitives.AppHeader.Right>
                <primitives.AppHeader.SearchTrigger placeholder="Jump to…" shortcut="⌘K" />
              </primitives.AppHeader.Right>
            </primitives.AppShell.Header>
            <primitives.AppShell.Main>
              <div>Main workspace</div>
            </primitives.AppShell.Main>
          </primitives.AppShell.Body>
        </primitives.AppShell.Root>,
      );

    // Expanded state
    const expandedHtml = renderShell(false, false);
    expect(capturedCtx).not.toBeNull();
    expect(capturedCtx!.collapsed).toBe(false);
    expect(capturedCtx!.mobileOpen).toBe(false);
    expect(capturedCtx!.sidebarWidth).toBe(240);
    expect(capturedCtx!.collapsedWidth).toBe(68);
    expect(expandedHtml).toContain('--j-sidebar-w:240px');
    expect(expandedHtml).toContain('--j-sidebar-collapsed-w:68px');
    expect(expandedHtml).toContain('class="j-sidebar-group-label"');
    expect(expandedHtml).toContain('<a href="/overview"');
    expect(expandedHtml).toContain('j-sidebar-item-indicator');
    expect(expandedHtml).toContain('aria-current="page"');
    expect(expandedHtml).toContain('收起侧栏');
    expect(expandedHtml).toContain('aria-expanded="true"');
    expect(expandedHtml).toContain('j-app-header-search');
    expect(expandedHtml).toContain('⌘K');

    // Toggle collapse via context API
    capturedCtx!.toggleCollapsed();
    expect(onCollapsedChange).toHaveBeenCalledWith(true);

    // Toggle mobile drawer open & close via context API
    capturedCtx!.setMobileOpen(true);
    expect(onMobileOpenChange).toHaveBeenCalledWith(true);

    // Collapsed state hides group labels and exposes aria-label for icon-only items
    const collapsedHtml = renderShell(true, false);
    expect(collapsedHtml).toContain('data-collapsed="true"');
    expect(collapsedHtml).not.toContain('class="j-sidebar-group-label"');
    expect(collapsedHtml).toContain('aria-label="Overview"');
    expect(collapsedHtml).toContain('aria-label="展开侧栏"');

    // Mobile drawer open state
    const mobileOpenHtml = renderShell(false, true);
    expect(mobileOpenHtml).toContain('data-mobile-open="true"');
    capturedCtx!.setMobileOpen(false);
    expect(onMobileOpenChange).toHaveBeenCalledWith(false);
  });

  it('renders AppHeader standalone, PageHeader, StatStrip (including asChild Link), and KeyValueList', () => {
    const html = renderToStaticMarkup(
      <div>
        <primitives.AppHeader.Root>
          <primitives.AppHeader.Left>
            <primitives.AppHeader.Brand asChild icon={<span data-brand-icon="" />} title="Gateway" tag="PROD">
              <a href="/" />
            </primitives.AppHeader.Brand>
          </primitives.AppHeader.Left>
          <primitives.AppHeader.Center>
            <span>Cluster A</span>
          </primitives.AppHeader.Center>
          <primitives.AppHeader.Right>
            <primitives.AppHeader.SearchTrigger placeholder="Search tools…" shortcut="Ctrl K" />
          </primitives.AppHeader.Right>
        </primitives.AppHeader.Root>

        <primitives.PageHeader
          bordered
          breadcrumbs={<primitives.Breadcrumbs items={[{ label: 'Devices', href: '/devices' }, { label: 'Mac Studio' }]} />}
          backAction={<a href="/devices">Back</a>}
          title="Mac Studio"
          badge={<span>Online</span>}
          titleMeta={<button type="button" aria-label="Favorite">★</button>}
          subtitle="/devices/mac-studio-01"
          description="Connected edge worker node"
          actions={<button type="button">Restart</button>}
        />

        <primitives.StatStrip.Root columns={4}>
          <primitives.StatStrip.Item label="Active Nodes" value={12} meta="+2 today" tone="ok" />
          <primitives.StatStrip.Item asChild label="Queued Jobs" value={3} tone="signal">
            <a href="/jobs" />
          </primitives.StatStrip.Item>
          <primitives.StatStrip.Item label="Warnings" value={1} tone="warn" onClick={() => {}} />
          <primitives.StatStrip.Item label="Errors" value={0} tone="danger" />
        </primitives.StatStrip.Root>

        <primitives.KeyValueList.Root>
          <primitives.KeyValueList.Item
            label="Gateway URL"
            value="https://tb.example.com/v1"
            action={<button type="button">Copy</button>}
          />
          <primitives.KeyValueList.Item label="Region" mono={false}>
            Tokyo (NRT)
          </primitives.KeyValueList.Item>
        </primitives.KeyValueList.Root>
      </div>,
    );

    // AppHeader
    expect(html).toContain('<header class="j-app-header"');
    expect(html).toContain('<a href="/" class="j-app-header-brand"');
    expect(html).toContain('Gateway');
    expect(html).toContain('PROD');
    expect(html).toContain('Ctrl K');

    // PageHeader
    expect(html).toContain('class="j-page-header"');
    expect(html).toContain('data-bordered="true"');
    expect(html).toContain('j-page-header-meta');
    expect(html).toContain('/devices/mac-studio-01');
    expect(html).toContain('Connected edge worker node');
    expect(html).toContain('Restart');

    // StatStrip
    expect(html).toContain('class="j-stat-strip"');
    expect(html).toContain('data-columns="4"');
    expect(html).toContain('data-tone="ok"');
    expect(html).toContain('<a href="/jobs" class="j-stat-strip-item"');
    expect(html).toContain('data-interactive="true"');
    expect(html).toContain('Queued Jobs');
    expect(html).toContain('<button type="button" class="j-stat-strip-item"');

    // KeyValueList
    expect(html).toContain('<dl class="j-kv-list"');
    expect(html).toContain('<dt class="j-kv-label">Gateway URL</dt>');
    expect(html).toContain('data-mono="true"');
    expect(html).toContain('https://tb.example.com/v1');
    expect(html).toContain('Copy');
    expect(html).toContain('Tokyo (NRT)');
  });
});

describe('@tokenroll/juice upstream DX fixes', () => {
  it('supports EmptyState variant="inline" alongside backward-compatible default "card"', () => {
    const defaultHtml = renderToStaticMarkup(
      <primitives.EmptyState title="No items" description="Nothing here yet." />,
    );
    expect(defaultHtml).toContain('data-variant="card"');

    const inlineHtml = renderToStaticMarkup(
      <primitives.EmptyState variant="inline" title="No logs" description="Waiting for events." />,
    );
    expect(inlineHtml).toContain('data-variant="inline"');
    expect(inlineHtml).toContain('No logs');
  });

  it('supports Tabs variant="line" and leaves .j-morph-pill positioning to CSS (no inline inset:0)', () => {
    const lineHtml = renderToStaticMarkup(
      <primitives.Tabs.Root defaultValue="logs" variant="line">
        <primitives.Tabs.List>
          <primitives.Tabs.Trigger value="logs">Logs</primitives.Tabs.Trigger>
          <primitives.Tabs.Trigger value="metrics">Metrics</primitives.Tabs.Trigger>
        </primitives.Tabs.List>
        <primitives.Tabs.Panel value="logs">Log output</primitives.Tabs.Panel>
        <primitives.Tabs.Panel value="metrics">Metric charts</primitives.Tabs.Panel>
      </primitives.Tabs.Root>,
    );

    expect(lineHtml).toContain('data-variant="line"');
    expect(lineHtml).toContain('j-tabs-list');
    expect(lineHtml).toContain('class="j-morph-pill"');
    // .j-morph-pill must not carry inline inset:0 which would override the bottom underline bar
    expect(lineHtml).not.toMatch(/class="j-morph-pill"[^>]*style="[^"]*inset:\s*0/);
  });

  it('renders Select.Value human label eagerly on initial render before the dropdown ever opens', () => {
    const autoWalkHtml = renderToStaticMarkup(
      <primitives.Select.Root defaultValue="prod">
        <primitives.Select.Trigger>
          <primitives.Select.Value placeholder="Choose environment" />
        </primitives.Select.Trigger>
        <primitives.Select.Portal>
          <primitives.Select.Content>
            <primitives.Select.Group>
              <primitives.Select.Label>Environments</primitives.Select.Label>
              <primitives.Select.Item value="dev">Development</primitives.Select.Item>
              <primitives.Select.Item value="prod">Production US-East</primitives.Select.Item>
            </primitives.Select.Group>
          </primitives.Select.Content>
        </primitives.Select.Portal>
      </primitives.Select.Root>,
    );

    expect(autoWalkHtml).toContain('Production US-East');
    expect(autoWalkHtml).not.toContain('Choose environment');
    expect(autoWalkHtml).not.toContain('data-placeholder="true"');

    const explicitLabelsHtml = renderToStaticMarkup(
      <primitives.Select.Root value="eu-west" labels={{ 'eu-west': 'Europe West' }}>
        <primitives.Select.Trigger>
          <primitives.Select.Value placeholder="Choose region" />
        </primitives.Select.Trigger>
        <primitives.Select.Portal>
          <primitives.Select.Content />
        </primitives.Select.Portal>
      </primitives.Select.Root>,
    );

    expect(explicitLabelsHtml).toContain('Europe West');
    expect(explicitLabelsHtml).not.toContain('Choose region');
  });

  it('treats clicks inside portalled floating layers (.j-select-content, .j-menu-content, etc.) as inside Dialog/Sheet so modals stay open', () => {
    const modalNode = {
      matches: () => false,
      closest: () => null,
      contains: () => false,
    } as unknown as HTMLElement;

    const floatingSelectors = [
      '.j-select-content',
      '.j-menu-content',
      '.j-popover-content',
      '[data-juice-floating]',
      '[role="listbox"]',
      '[role="menu"]',
    ];

    for (const selector of floatingSelectors) {
      expect(JUICE_FLOATING_LAYER_SELECTOR).toContain(selector);
      const floatingEl = {
        matches: (sel: string) => sel.includes(selector),
        closest: () => null,
        contains: () => false,
      } as unknown as Element;
      const optionEl = {
        matches: () => false,
        closest: (sel: string) => (sel.includes(selector) ? floatingEl : null),
        contains: () => false,
      } as unknown as Element;

      // Full composedPath containing floating container
      expect(isEventInsideFloatingLayer([optionEl, floatingEl], modalNode)).toBe(true);
      // Even a minimal path containing only the child target inside the floating container
      expect(isEventInsideFloatingLayer([optionEl], modalNode)).toBe(true);
    }

    // Clicking genuine backdrop / outside element returns false so modal still dismisses
    const backdropEl = {
      matches: () => false,
      closest: () => null,
      contains: () => false,
    } as unknown as Element;
    expect(isEventInsideFloatingLayer([backdropEl], modalNode)).toBe(false);

    // Dialog.Close & Sheet.Close emit data-dialog-close="true" for header alignment
    const dialogHeaderHtml = renderToStaticMarkup(
      <primitives.Dialog.Root open>
        <primitives.Dialog.Content>
          <primitives.Dialog.Header>
            <primitives.Dialog.Title>Edit Route</primitives.Dialog.Title>
            <primitives.Dialog.Close aria-label="Close">×</primitives.Dialog.Close>
          </primitives.Dialog.Header>
        </primitives.Dialog.Content>
      </primitives.Dialog.Root>,
    );
    expect(dialogHeaderHtml).toContain('j-dialog-header');
    expect(dialogHeaderHtml).toContain('data-dialog-close="true"');
  });

  it('supports Breadcrumbs renderItem + icon and avoids duplicate / separators after root / item', () => {
    const customHtml = renderToStaticMarkup(
      <primitives.Breadcrumbs
        separator="/"
        items={[
          { label: '/', href: '/store', icon: <span data-root-icon="" /> },
          { label: 'docs', href: '/store/docs' },
          { label: 'guide.md' },
        ]}
        renderItem={(item, index, { isCurrent }) => (
          <a
            key={index}
            data-router-link={item.href ?? 'current'}
            data-current={isCurrent ? 'true' : undefined}
            href={item.href ?? '#'}
          >
            {item.icon}
            {item.label}
          </a>
        )}
      />,
    );

    expect(customHtml).toContain('data-router-link="/store"');
    expect(customHtml).toContain('data-router-link="/store/docs"');
    expect(customHtml).toContain('data-router-link="current"');
    expect(customHtml).toContain('data-root-icon=""');

    // Only ONE `/` separator should render (between `docs` and `guide.md`), NOT between `/` and `docs`!
    const sepMatches = customHtml.match(/class="j-breadcrumbs-sep"/g) ?? [];
    expect(sepMatches.length).toBe(1);

    // Also verify segments normalization collapses duplicate `/` and empty strings
    const segHtml = renderToStaticMarkup(
      <primitives.Breadcrumbs separator="/" segments={['', '/', '/', 'etc', 'config']} />,
    );
    const segSeps = segHtml.match(/class="j-breadcrumbs-sep"/g) ?? [];
    expect(segSeps.length).toBe(1);
    expect(segHtml).toContain('etc');
    expect(segHtml).toContain('config');
  });
});
