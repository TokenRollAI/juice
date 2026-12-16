"use client";
/**
 * Production Composable App Shell, Sidebar, Header & Operator Primitives
 *
 * Exports:
 * - AppShell (Root, Sidebar, Body, Header, Main) + useAppShell
 * - Sidebar (Root, Header, Content, Group, GroupLabel, CollapsibleGroup, Item, Separator, Footer, CollapseTrigger)
 * - AppHeader (Root, Left, Center, Right, Brand, MobileTrigger, SearchTrigger)
 * - PageHeader
 * - StatStrip (Root, Item)
 * - KeyValueList (Root, Item)
 *
 * Always delegates motion primitives through `useJuiceMotion()` from `./behaviors.tsx`.
 */

import {
  Children,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useId,
  useMemo,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { clsx } from 'clsx';
import { ChevronDown, Menu, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react';
import {
  chainEvent,
  renderSlottedElement,
  useControllableState,
  useJuiceMotion,
  type SlottableProps,
} from './behaviors.tsx';
import { Kbd } from './components.tsx';
import { pressEvents } from './press.ts';
import { Button, type ButtonProps } from './button.tsx';
import { Collapsible, Separator } from './components-radix-primitives.tsx';
import { Tooltip } from './components-portal-floating.tsx';
import { Sheet } from './components-composable.tsx';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function extractText(node: ReactNode): string | undefined {
  if (typeof node === 'string' || typeof node === 'number') {
    const text = String(node).trim();
    return text.length > 0 ? text : undefined;
  }
  if (Array.isArray(node)) {
    const parts = node.map(extractText).filter(Boolean);
    return parts.length > 0 ? parts.join(' ') : undefined;
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// A. AppShell — Full-Viewport Responsive Application Frame
// ---------------------------------------------------------------------------

export type AppShellContextValue = {
  collapsed: boolean;
  setCollapsed: (next: boolean | ((prev: boolean) => boolean)) => void;
  toggleCollapsed: () => void;
  mobileOpen: boolean;
  setMobileOpen: (next: boolean | ((prev: boolean) => boolean)) => void;
  sidebarWidth: number;
  collapsedWidth: number;
};

const AppShellContext = createContext<AppShellContextValue | null>(null);
const MobileDrawerContext = createContext<boolean>(false);

export function useAppShell(): AppShellContextValue | null {
  return useContext(AppShellContext);
}

export type AppShellRootProps = HTMLAttributes<HTMLDivElement> & {
  /** Use the document scrollbar on long pages with anchor links and sticky navigation. */
  scrollMode?: 'viewport' | 'document';
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  mobileOpen?: boolean;
  defaultMobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
  sidebarWidth?: number;
  collapsedWidth?: number;
};

const AppShellRoot = forwardRef<HTMLDivElement, AppShellRootProps>(function AppShellRoot(
  {
    scrollMode = 'viewport',
    collapsed: controlledCollapsed,
    defaultCollapsed = false,
    onCollapsedChange,
    mobileOpen: controlledMobileOpen,
    defaultMobileOpen = false,
    onMobileOpenChange,
    sidebarWidth = 228,
    collapsedWidth = 64,
    className,
    style,
    children,
    ...rest
  },
  forwardedRef,
) {
  const [collapsed, setCollapsed] = useControllableState<boolean>({
    value: controlledCollapsed,
    defaultValue: defaultCollapsed,
    onChange: onCollapsedChange,
  });
  const [mobileOpen, setMobileOpen] = useControllableState<boolean>({
    value: controlledMobileOpen,
    defaultValue: defaultMobileOpen,
    onChange: onMobileOpenChange,
  });

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => !prev);
  }, [setCollapsed]);

  const ctx = useMemo<AppShellContextValue>(
    () => ({
      collapsed,
      setCollapsed,
      toggleCollapsed,
      mobileOpen,
      setMobileOpen,
      sidebarWidth,
      collapsedWidth,
    }),
    [collapsed, setCollapsed, toggleCollapsed, mobileOpen, setMobileOpen, sidebarWidth, collapsedWidth],
  );

  const shellStyle = {
    '--j-sidebar-w': `${sidebarWidth}px`,
    '--j-sidebar-collapsed-w': `${collapsedWidth}px`,
    ...style,
  } as CSSProperties;

  return (
    <AppShellContext.Provider value={ctx}>
      <div
        {...rest}
        ref={forwardedRef}
        className={clsx('j-app-shell', className)}
        data-scroll={scrollMode === 'document' ? scrollMode : undefined}
        data-collapsed={collapsed ? 'true' : undefined}
        data-mobile-open={mobileOpen ? 'true' : undefined}
        style={shellStyle}
      >
        {children}
      </div>
    </AppShellContext.Provider>
  );
});

export type AppShellSidebarProps = HTMLAttributes<HTMLElement> & {
  mobileTitle?: string;
  mobileDescription?: string;
  hideOnMobile?: boolean;
};

const AppShellSidebar = forwardRef<HTMLElement, AppShellSidebarProps>(function AppShellSidebar(
  {
    mobileTitle = 'Navigation',
    mobileDescription,
    hideOnMobile = true,
    className,
    style,
    children,
    ...rest
  },
  forwardedRef,
) {
  const shell = useAppShell();
  const collapsed = shell?.collapsed ?? false;
  const mobileOpen = shell?.mobileOpen ?? false;
  const setMobileOpen = shell?.setMobileOpen;

  return (
    <>
      <aside
        {...rest}
        ref={forwardedRef}
        className={clsx('j-app-shell-sidebar', className)}
        data-collapsed={collapsed ? 'true' : undefined}
        data-hide-mobile={hideOnMobile ? 'true' : undefined}
        style={style}
      >
        {children}
      </aside>
      {hideOnMobile && shell && (
        <Sheet.Root open={mobileOpen} onOpenChange={setMobileOpen} side="left">
          <Sheet.Portal>
            <Sheet.Overlay />
            <Sheet.Content
              side="left"
              className="j-app-shell-mobile-sheet"
              style={{ width: `min(${Math.max(shell.sidebarWidth, 256)}px, 86vw)` }}
            >
              <Sheet.Title className="j-sr-only">{mobileTitle}</Sheet.Title>
              {mobileDescription != null && (
                <Sheet.Description className="j-sr-only">{mobileDescription}</Sheet.Description>
              )}
              <MobileDrawerContext.Provider value={true}>
                {children}
              </MobileDrawerContext.Provider>
            </Sheet.Content>
          </Sheet.Portal>
        </Sheet.Root>
      )}
    </>
  );
});

export type AppShellBodyProps = HTMLAttributes<HTMLDivElement>;

const AppShellBody = forwardRef<HTMLDivElement, AppShellBodyProps>(function AppShellBody(
  { className, ...rest },
  forwardedRef,
) {
  return <div {...rest} ref={forwardedRef} className={clsx('j-app-shell-body', className)} />;
});

export type AppShellMainProps = HTMLAttributes<HTMLElement>;

const AppShellMain = forwardRef<HTMLElement, AppShellMainProps>(function AppShellMain(
  { className, ...rest },
  forwardedRef,
) {
  return <main {...rest} ref={forwardedRef} className={clsx('j-app-shell-main', className)} />;
});

// ---------------------------------------------------------------------------
// C. AppHeader — Composable Application Topbar (defined before AppShell.Header)
// ---------------------------------------------------------------------------

export type AppHeaderRootProps = HTMLAttributes<HTMLElement>;

const AppHeaderRoot = forwardRef<HTMLElement, AppHeaderRootProps>(function AppHeaderRoot(
  { className, ...rest },
  forwardedRef,
) {
  return <header {...rest} ref={forwardedRef} className={clsx('j-app-header', className)} />;
});

export type AppHeaderZoneProps = HTMLAttributes<HTMLDivElement>;

const AppHeaderLeft = forwardRef<HTMLDivElement, AppHeaderZoneProps>(function AppHeaderLeft(
  { className, ...rest },
  forwardedRef,
) {
  return <div {...rest} ref={forwardedRef} className={clsx('j-app-header-left', className)} />;
});

const AppHeaderCenter = forwardRef<HTMLDivElement, AppHeaderZoneProps>(function AppHeaderCenter(
  { className, ...rest },
  forwardedRef,
) {
  return <div {...rest} ref={forwardedRef} className={clsx('j-app-header-center', className)} />;
});

const AppHeaderRight = forwardRef<HTMLDivElement, AppHeaderZoneProps>(function AppHeaderRight(
  { className, ...rest },
  forwardedRef,
) {
  return <div {...rest} ref={forwardedRef} className={clsx('j-app-header-right', className)} />;
});

export type AppHeaderBrandProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> &
  SlottableProps<HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }> & {
    icon?: ReactNode;
    title?: ReactNode;
    tag?: ReactNode;
  };

const AppHeaderBrand = forwardRef<HTMLElement, AppHeaderBrandProps>(function AppHeaderBrand(
  { icon, title, tag, asChild, render, className, children, ...rest },
  forwardedRef,
) {
  const brandProps: HTMLAttributes<HTMLElement> & Record<string, unknown> = {
    ...rest,
    className: clsx('j-app-header-brand', className),
  };

  const renderInner = (inner?: ReactNode) => (
    <>
      {icon != null && <span className="j-app-header-brand-icon" aria-hidden="true">{icon}</span>}
      {title != null && <span className="j-app-header-brand-title">{title}</span>}
      {inner}
      {tag != null && <span className="j-app-header-brand-tag">{tag}</span>}
    </>
  );

  if (typeof render === 'function') {
    return render({ ...brandProps, children: renderInner(children), ref: forwardedRef });
  }
  const slotEl = asChild ? children : render;
  if (slotEl !== undefined) {
    return renderSlottedElement(slotEl as ReactElement, brandProps, forwardedRef, {
      asChild,
      children,
      wrapChildren: (inner) => renderInner(inner),
    });
  }

  return (
    <div {...brandProps} ref={forwardedRef as Ref<HTMLDivElement>}>
      {renderInner(children)}
    </div>
  );
});

export type AppHeaderMobileTriggerProps = Omit<ButtonProps, 'children'> & {
  label?: string;
  children?: ReactNode;
};

const AppHeaderMobileTrigger = forwardRef<HTMLButtonElement, AppHeaderMobileTriggerProps>(
  function AppHeaderMobileTrigger(
    { label = 'Open navigation', variant = 'ghost', size = 'icon-sm', className, onClick, children, ...rest },
    forwardedRef,
  ) {
    const shell = useAppShell();
    return (
      <Button
        {...rest}
        ref={forwardedRef}
        variant={variant}
        size={size}
        aria-label={rest['aria-label'] ?? label}
        aria-expanded={shell?.mobileOpen}
        className={clsx('j-app-header-mobile-trigger', className)}
        onClick={chainEvent(onClick, () => {
          shell?.setMobileOpen((prev) => !prev);
        })}
      >
        {children ?? <Menu size={16} aria-hidden="true" />}
      </Button>
    );
  },
);

export type AppHeaderSearchTriggerProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  placeholder?: string;
  shortcut?: ReactNode;
  icon?: ReactNode;
};

const AppHeaderSearchTrigger = forwardRef<HTMLButtonElement, AppHeaderSearchTriggerProps>(
  function AppHeaderSearchTrigger(
    { placeholder = 'Search…', shortcut = '⌘K', icon, className, type = 'button', ...rest },
    forwardedRef,
  ) {
    return (
      <button
        {...pressEvents}
        {...rest}
        ref={forwardedRef}
        type={type}
        className={clsx('j-app-header-search j-press-row', className)}
      >
        <span className="j-app-header-search-icon" aria-hidden="true">
          {icon ?? <Search size={14} />}
        </span>
        <span className="j-app-header-search-placeholder">{placeholder}</span>
        {shortcut != null && (
          <Kbd className="j-app-header-search-kbd">{shortcut}</Kbd>
        )}
      </button>
    );
  },
);

export const AppHeader = Object.assign(AppHeaderRoot, {
  Root: AppHeaderRoot,
  Left: AppHeaderLeft,
  Center: AppHeaderCenter,
  Right: AppHeaderRight,
  Brand: AppHeaderBrand,
  MobileTrigger: AppHeaderMobileTrigger,
  SearchTrigger: AppHeaderSearchTrigger,
});

export type AppShellHeaderProps = HTMLAttributes<HTMLElement> &
  SlottableProps<HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }>;

const AppShellHeader = forwardRef<HTMLElement, AppShellHeaderProps>(function AppShellHeader(
  { asChild, render, className, children, ...rest },
  forwardedRef,
) {
  if (typeof render === 'function') {
    return render({ ...rest, className: clsx('j-app-shell-header', className), children, ref: forwardedRef });
  }
  const slotEl = asChild ? children : render;
  if (slotEl !== undefined) {
    return renderSlottedElement(
      slotEl as ReactElement,
      { ...rest, className: clsx('j-app-shell-header', className) },
      forwardedRef,
      { asChild, children },
    );
  }
  // If the single child is already an <AppHeader.Root> / <AppHeader>, avoid nesting <header> inside <header>
  const childArray = Children.toArray(children);
  if (childArray.length === 1 && isValidElement(childArray[0]) && childArray[0].type === AppHeaderRoot) {
    return (
      <div {...rest} ref={forwardedRef as Ref<HTMLDivElement>} className={clsx('j-app-shell-header-slot', className)}>
        {children}
      </div>
    );
  }
  return (
    <AppHeaderRoot {...rest} ref={forwardedRef} className={clsx('j-app-shell-header', className)}>
      {children}
    </AppHeaderRoot>
  );
});

export const AppShell = Object.assign(AppShellRoot, {
  Root: AppShellRoot,
  Sidebar: AppShellSidebar,
  Body: AppShellBody,
  Header: AppShellHeader,
  Main: AppShellMain,
});

// ---------------------------------------------------------------------------
// B. Sidebar — Composable Navigation Rail
// ---------------------------------------------------------------------------

type SidebarContextValue = {
  collapsed: boolean;
  inMobileSheet: boolean;
  groupId: string;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

function useSidebarContext(): SidebarContextValue {
  const ctx = useContext(SidebarContext);
  const shell = useAppShell();
  const inMobileSheet = useContext(MobileDrawerContext);
  const fallbackId = useId();
  if (ctx) return ctx;
  return {
    collapsed: inMobileSheet ? false : (shell?.collapsed ?? false),
    inMobileSheet,
    groupId: fallbackId,
  };
}

export type SidebarRootProps = HTMLAttributes<HTMLDivElement> & {
  collapsed?: boolean;
};

const SidebarRoot = forwardRef<HTMLDivElement, SidebarRootProps>(function SidebarRoot(
  { collapsed: explicitCollapsed, className, children, ...rest },
  forwardedRef,
) {
  const shell = useAppShell();
  const inMobileSheet = useContext(MobileDrawerContext);
  const jm = useJuiceMotion();
  const groupId = useId();
  const collapsed = explicitCollapsed !== undefined
    ? explicitCollapsed
    : inMobileSheet
      ? false
      : (shell?.collapsed ?? false);

  const ctx = useMemo<SidebarContextValue>(
    () => ({ collapsed, inMobileSheet, groupId }),
    [collapsed, inMobileSheet, groupId],
  );

  const LayoutGroup = jm.adapter.LayoutGroup;

  return (
    <SidebarContext.Provider value={ctx}>
      <LayoutGroup id={`j-sidebar-${groupId}`}>
        <div
          {...rest}
          ref={forwardedRef}
          className={clsx('j-sidebar', className)}
          data-collapsed={collapsed ? 'true' : undefined}
          data-mobile-sheet={inMobileSheet ? 'true' : undefined}
        >
          {children}
        </div>
      </LayoutGroup>
    </SidebarContext.Provider>
  );
});

export type SidebarHeaderProps = HTMLAttributes<HTMLDivElement>;

const SidebarHeader = forwardRef<HTMLDivElement, SidebarHeaderProps>(function SidebarHeader(
  { className, ...rest },
  forwardedRef,
) {
  return <div {...rest} ref={forwardedRef} className={clsx('j-sidebar-header', className)} />;
});

export type SidebarContentProps = HTMLAttributes<HTMLElement> & {
  ariaLabel?: string;
};

const SidebarContent = forwardRef<HTMLElement, SidebarContentProps>(function SidebarContent(
  { ariaLabel = 'Sidebar navigation', className, ...rest },
  forwardedRef,
) {
  return (
    <nav
      aria-label={rest['aria-label'] ?? ariaLabel}
      {...rest}
      ref={forwardedRef}
      className={clsx('j-sidebar-content', className)}
    />
  );
});

export type SidebarGroupProps = HTMLAttributes<HTMLDivElement>;

const SidebarGroup = forwardRef<HTMLDivElement, SidebarGroupProps>(function SidebarGroup(
  { className, ...rest },
  forwardedRef,
) {
  return <div role="group" {...rest} ref={forwardedRef} className={clsx('j-sidebar-group', className)} />;
});

export type SidebarGroupLabelProps = HTMLAttributes<HTMLDivElement>;

const SidebarGroupLabel = forwardRef<HTMLDivElement, SidebarGroupLabelProps>(function SidebarGroupLabel(
  { className, ...rest },
  forwardedRef,
) {
  const { collapsed } = useSidebarContext();
  if (collapsed) return null;
  return <div {...rest} ref={forwardedRef} className={clsx('j-sidebar-group-label', className)} />;
});

export type SidebarCollapsibleGroupProps = {
  label: ReactNode;
  icon?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  collapsedSlot?: ReactNode;
  className?: string;
  children?: ReactNode;
};

function SidebarCollapsibleGroup({
  label,
  icon,
  open: controlledOpen,
  defaultOpen = true,
  onOpenChange,
  collapsedSlot,
  className,
  children,
}: SidebarCollapsibleGroupProps) {
  const { collapsed } = useSidebarContext();
  const shell = useAppShell();
  const [open, setOpen] = useControllableState<boolean>({
    value: controlledOpen,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });

  if (collapsed) {
    if (collapsedSlot !== undefined) {
      return <div className={clsx('j-sidebar-group', 'j-sidebar-collapsible', className)}>{collapsedSlot}</div>;
    }
    if (icon != null) {
      const tooltipText = extractText(label);
      const triggerBtn = (
        <button
          type="button"
          {...pressEvents}
          className="j-sidebar-item j-sidebar-collapsible-compact j-press-row"
          aria-label={tooltipText}
          aria-expanded={open}
          onClick={() => {
            if (shell?.collapsed) {
              shell.setCollapsed(false);
              setOpen(true);
            } else {
              setOpen((prev) => !prev);
            }
          }}
        >
          <span className="j-sidebar-item-icon" aria-hidden="true">{icon}</span>
        </button>
      );
      return (
        <div className={clsx('j-sidebar-group', 'j-sidebar-collapsible', className)} data-collapsed="true">
          {tooltipText ? (
            <Tooltip.Root>
              <Tooltip.Trigger asChild>{triggerBtn}</Tooltip.Trigger>
              <Tooltip.Content side="right" sideOffset={8}>{tooltipText}</Tooltip.Content>
            </Tooltip.Root>
          ) : (
            triggerBtn
          )}
        </div>
      );
    }
    return (
      <div role="group" className={clsx('j-sidebar-group', 'j-sidebar-collapsible', className)} data-collapsed="true">
        {children}
      </div>
    );
  }

  return (
    <Collapsible.Root
      open={open}
      onOpenChange={setOpen}
      className={clsx('j-sidebar-group', 'j-sidebar-collapsible', className)}
    >
      <Collapsible.Trigger className="j-sidebar-collapsible-trigger">
        {icon != null && <span className="j-sidebar-item-icon" aria-hidden="true">{icon}</span>}
        <span className="j-sidebar-collapsible-label">{label}</span>
        <ChevronDown size={16} aria-hidden="true" className="j-sidebar-collapsible-chevron j-reveal-arrow" />
      </Collapsible.Trigger>
      <Collapsible.Content className="j-sidebar-collapsible-content">
        <div className="j-sidebar-collapsible-items">{children}</div>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}

export type SidebarItemProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> &
  Pick<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'target' | 'rel'> &
  SlottableProps<Record<string, unknown> & { ref?: Ref<HTMLElement> }> & {
    active?: boolean;
    icon?: ReactNode;
    badge?: ReactNode;
    label?: string;
    closeMobileOnSelect?: boolean;
    children?: ReactNode;
  };

const SidebarItem = forwardRef<HTMLElement, SidebarItemProps>(function SidebarItem(
  {
    active = false,
    icon,
    badge,
    label,
    closeMobileOnSelect = true,
    asChild,
    render,
    className,
    onClick,
    href,
    target,
    rel,
    children,
    ...rest
  },
  forwardedRef,
) {
  const sidebar = useSidebarContext();
  const shell = useAppShell();
  const jm = useJuiceMotion();
  const { collapsed, inMobileSheet, groupId } = sidebar;

  const resolvedLabel = label ?? extractText(children);

  const handleClick = chainEvent(onClick as ((e: any) => void) | undefined, () => {
    if (inMobileSheet && closeMobileOnSelect) {
      shell?.setMobileOpen(false);
    }
  });

  const MotionSpan = jm.adapter.span;
  const indicator = active ? (
    <MotionSpan
      aria-hidden="true"
      className="j-sidebar-item-indicator"
      initial={false}
      layoutId={jm.active ? `j-sidebar-indicator-${groupId}` : undefined}
      transition={jm.spring('tactile', { bounded: true })}
    />
  ) : null;

  const buildContent = (inner: ReactNode) => (
    <>
      {indicator}
      {icon != null && <span className="j-sidebar-item-icon" aria-hidden="true">{icon}</span>}
      {collapsed && icon == null && resolvedLabel && (
        <span className="j-sidebar-item-short" aria-hidden="true">{Array.from(resolvedLabel.trim()).slice(0, 3).join('')}</span>
      )}
      {!collapsed && <span className="j-sidebar-item-label">{inner}</span>}
      {!collapsed && badge != null && <span className="j-sidebar-item-badge">{badge}</span>}
    </>
  );

  const itemProps: Record<string, unknown> = {
    ...pressEvents,
    ...rest,
    className: clsx('j-sidebar-item j-press-row', className),
    'data-active': active ? 'true' : undefined,
    'data-collapsed': collapsed ? 'true' : undefined,
    'aria-current': active ? (rest['aria-current'] ?? 'page') : rest['aria-current'],
    'aria-label': rest['aria-label'] ?? (collapsed ? resolvedLabel : undefined),
    onClick: handleClick,
  };

  let element: ReactElement;
  if (typeof render === 'function') {
    element = render({ ...itemProps, children: buildContent(children), ref: forwardedRef });
  } else {
    const slotEl = asChild ? children : render;
    if (slotEl !== undefined) {
      element = renderSlottedElement(slotEl as ReactElement, itemProps, forwardedRef, {
        asChild,
        children,
        wrapChildren: (inner) => buildContent(inner),
      });
    } else if (href !== undefined) {
      element = (
        <a
          {...(itemProps as AnchorHTMLAttributes<HTMLAnchorElement>)}
          href={href}
          target={target}
          rel={rel}
          ref={forwardedRef as Ref<HTMLAnchorElement>}
        >
          {buildContent(children)}
        </a>
      );
    } else {
      element = (
        <button
          type="button"
          {...(itemProps as ButtonHTMLAttributes<HTMLButtonElement>)}
          ref={forwardedRef as Ref<HTMLButtonElement>}
        >
          {buildContent(children)}
        </button>
      );
    }
  }

  // Resizing between icon-only and expanded rails must preserve the focused
  // button (or slotted link) even when its hint is no longer needed.
  const hint = collapsed && resolvedLabel;
  return (
    <Tooltip.Root disabled={!hint}>
      <Tooltip.Trigger asChild>{element}</Tooltip.Trigger>
      {hint && <Tooltip.Content side="right" sideOffset={8}>{hint}</Tooltip.Content>}
    </Tooltip.Root>
  );
});

export type SidebarSeparatorProps = {
  className?: string;
  style?: CSSProperties;
};

function SidebarSeparator({ className, style }: SidebarSeparatorProps) {
  return (
    <div className={clsx('j-sidebar-separator', className)} style={style}>
      <Separator orientation="horizontal" />
    </div>
  );
}

export type SidebarFooterProps = HTMLAttributes<HTMLDivElement>;

const SidebarFooter = forwardRef<HTMLDivElement, SidebarFooterProps>(function SidebarFooter(
  { className, ...rest },
  forwardedRef,
) {
  return <div {...rest} ref={forwardedRef} className={clsx('j-sidebar-footer', className)} />;
});

export type SidebarCollapseTriggerProps = Omit<ButtonProps, 'children'> & {
  collapseLabel?: string;
  expandLabel?: string;
  children?: ReactNode;
};

const SidebarCollapseTrigger = forwardRef<HTMLButtonElement, SidebarCollapseTriggerProps>(
  function SidebarCollapseTrigger(
    {
      collapseLabel = '收起侧栏',
      expandLabel = '展开侧栏',
      variant = 'ghost',
      size = 'sm',
      className,
      onClick,
      children,
      ...rest
    },
    forwardedRef,
  ) {
    const shell = useAppShell();
    const { collapsed, inMobileSheet } = useSidebarContext();
    if (inMobileSheet) return null;

    const activeLabel = collapsed ? expandLabel : collapseLabel;
    const buttonEl = (
      <Button
        {...rest}
        ref={forwardedRef}
        variant={variant}
        size={size}
        aria-label={rest['aria-label'] ?? activeLabel}
        aria-expanded={!collapsed}
        data-collapsed={collapsed ? 'true' : undefined}
        className={clsx('j-sidebar-collapse-trigger', className)}
        onClick={chainEvent(onClick, () => {
          shell?.toggleCollapsed();
        })}
      >
        {children ?? (
          <>
            <span className="j-sidebar-item-icon j-sidebar-collapse-icon" aria-hidden="true">
              <PanelLeftOpen size={16} /><PanelLeftClose size={16} />
            </span>
            {!collapsed && <span className="j-sidebar-item-label">{collapseLabel}</span>}
          </>
        )}
      </Button>
    );

    // Keep the same trigger mounted so Space/Enter can reverse a collapse.
    return (
      <Tooltip.Root>
        <Tooltip.Trigger asChild>{buttonEl}</Tooltip.Trigger>
        {collapsed && <Tooltip.Content side="right" sideOffset={8}>{expandLabel}</Tooltip.Content>}
      </Tooltip.Root>
    );
  },
);

export const Sidebar = Object.assign(SidebarRoot, {
  Root: SidebarRoot,
  Header: SidebarHeader,
  Content: SidebarContent,
  Group: SidebarGroup,
  GroupLabel: SidebarGroupLabel,
  CollapsibleGroup: SidebarCollapsibleGroup,
  Item: SidebarItem,
  Separator: SidebarSeparator,
  Footer: SidebarFooter,
  CollapseTrigger: SidebarCollapseTrigger,
});

// ---------------------------------------------------------------------------
// D. PageHeader — Composable Page Title + Breadcrumbs + Inline Meta + Actions
// ---------------------------------------------------------------------------

export type PageHeaderProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: ReactNode;
  backAction?: ReactNode;
  badge?: ReactNode;
  titleMeta?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  bordered?: boolean;
};

export const PageHeader = forwardRef<HTMLDivElement, PageHeaderProps>(function PageHeader(
  {
    title,
    description,
    breadcrumbs,
    backAction,
    badge,
    titleMeta,
    subtitle,
    actions,
    bordered = false,
    className,
    ...rest
  },
  forwardedRef,
) {
  return (
    <div
      {...rest}
      ref={forwardedRef}
      className={clsx('j-page-header', className)}
      data-bordered={bordered ? 'true' : undefined}
    >
      {breadcrumbs != null && <div className="j-page-header-breadcrumbs">{breadcrumbs}</div>}
      <div className="j-page-header-row">
        <div className="j-page-header-main">
          {backAction != null && <div className="j-page-header-back">{backAction}</div>}
          <div className="j-page-header-copy">
            <div className="j-page-header-title-row">
              <h1 className="j-page-header-title">{title}</h1>
              {badge != null && <span className="j-page-header-badge">{badge}</span>}
              {titleMeta != null && <span className="j-page-header-meta">{titleMeta}</span>}
            </div>
            {subtitle != null && <div className="j-page-header-subtitle">{subtitle}</div>}
            {description != null && <p className="j-page-header-desc">{description}</p>}
          </div>
        </div>
        {actions != null && <div className="j-page-header-actions">{actions}</div>}
      </div>
    </div>
  );
});

// ---------------------------------------------------------------------------
// E. StatStrip — Compact Segmented Telemetry Bar
// ---------------------------------------------------------------------------

export type StatStripTone = 'neutral' | 'signal' | 'ok' | 'warn' | 'danger';

export type StatStripRootProps = HTMLAttributes<HTMLDivElement> & {
  columns?: 2 | 3 | 4;
};

const StatStripRoot = forwardRef<HTMLDivElement, StatStripRootProps>(function StatStripRoot(
  { columns, className, ...rest },
  forwardedRef,
) {
  return (
    <div
      {...rest}
      ref={forwardedRef}
      className={clsx('j-stat-strip', className)}
      data-columns={columns !== undefined ? String(columns) : undefined}
    />
  );
});

export type StatStripItemProps = HTMLAttributes<HTMLElement> &
  SlottableProps<HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }> & {
    label: ReactNode;
    value: ReactNode;
    meta?: ReactNode;
    icon?: ReactNode;
    tone?: StatStripTone;
  };

const StatStripItem = forwardRef<HTMLElement, StatStripItemProps>(function StatStripItem(
  { label, value, meta, icon, tone = 'neutral', asChild, render, className, children, onClick, ...rest },
  forwardedRef,
) {
  const interactive = Boolean(asChild || render || onClick);
  const itemProps: HTMLAttributes<HTMLElement> & Record<string, unknown> = {
    ...rest,
    className: clsx('j-stat-strip-item', className),
    'data-tone': tone,
    'data-interactive': interactive ? 'true' : undefined,
    onClick,
  };

  const innerContent = (extra?: ReactNode) => (
    <>
      <div className="j-stat-strip-head">
        {icon != null && <span className="j-stat-strip-icon" aria-hidden="true">{icon}</span>}
        <span className="j-stat-strip-label">{label}</span>
      </div>
      <div className="j-stat-strip-value">{value}</div>
      {meta != null && <div className="j-stat-strip-meta">{meta}</div>}
      {extra}
    </>
  );

  if (typeof render === 'function') {
    return render({ ...itemProps, children: innerContent(children), ref: forwardedRef });
  }
  const slotEl = asChild ? children : render;
  if (slotEl !== undefined) {
    return renderSlottedElement(slotEl as ReactElement, itemProps, forwardedRef, {
      asChild,
      children,
      wrapChildren: (extra) => innerContent(extra),
    });
  }

  if (onClick) {
    return (
      <button
        type="button"
        {...(itemProps as ButtonHTMLAttributes<HTMLButtonElement>)}
        ref={forwardedRef as Ref<HTMLButtonElement>}
      >
        {innerContent(children)}
      </button>
    );
  }

  return (
    <div {...(itemProps as HTMLAttributes<HTMLDivElement>)} ref={forwardedRef as Ref<HTMLDivElement>}>
      {innerContent(children)}
    </div>
  );
});

export const StatStrip = Object.assign(StatStripRoot, {
  Root: StatStripRoot,
  Item: StatStripItem,
});

// ---------------------------------------------------------------------------
// F. KeyValueList — Structured Metadata Facts Grid
// ---------------------------------------------------------------------------

export type KeyValueListRootProps = HTMLAttributes<HTMLDListElement>;

const KeyValueListRoot = forwardRef<HTMLDListElement, KeyValueListRootProps>(function KeyValueListRoot(
  { className, ...rest },
  forwardedRef,
) {
  return <dl {...rest} ref={forwardedRef} className={clsx('j-kv-list', className)} />;
});

export type KeyValueListItemProps = HTMLAttributes<HTMLDivElement> & {
  label: ReactNode;
  value?: ReactNode;
  action?: ReactNode;
  mono?: boolean;
};

const KeyValueListItem = forwardRef<HTMLDivElement, KeyValueListItemProps>(function KeyValueListItem(
  { label, value, action, mono = true, className, children, ...rest },
  forwardedRef,
) {
  const content = value !== undefined ? value : children;
  return (
    <div {...rest} ref={forwardedRef} className={clsx('j-kv-row', className)}>
      <dt className="j-kv-label">{label}</dt>
      <dd className="j-kv-value" data-mono={mono ? 'true' : undefined}>
        <span className="j-kv-value-text">{content}</span>
        {action != null && <span className="j-kv-action">{action}</span>}
      </dd>
    </div>
  );
});

export const KeyValueList = Object.assign(KeyValueListRoot, {
  Root: KeyValueListRoot,
  Item: KeyValueListItem,
});
