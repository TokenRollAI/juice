"use client";
import { useEffect, useId, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Info,
  MoreHorizontal,
  Share2,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useControllableState, useJuice, useJuiceAgentNode, usePrefersReducedMotion, useRovingFocus } from './behaviors.tsx';
import { Badge, Kbd, RollingNumber, SegmentedControl, Switch } from './components.tsx';
import { Dialog } from './components-composable.tsx';
import { Button, IconButton } from './components-foundation-forms.tsx';

const row = { display: 'flex', alignItems: 'center', gap: 6 } as const;
const between = { ...row, justifyContent: 'space-between' } as const;
const muted = { color: 'var(--juice-mute)', fontSize: 12 } as const;
const visuallyHidden = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
} as const;

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function DialogModal({
  id = 'dialog-modal', open: controlledOpen, defaultOpen = false, onOpenChange,
  title = 'Archive project?', description = 'This moves the project out of your active workspace.',
  triggerLabel = 'Archive project', confirmLabel = 'Confirm Archive', cancelLabel = 'Cancel', onConfirm,
}: {
  id?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: string;
  description?: string;
  triggerLabel?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
} = {}) {
  const { playSound } = useJuice();
  const [open, setOpen] = useControllableState({ value: controlledOpen, defaultValue: defaultOpen, onChange: onOpenChange });
  const [confirmed, setConfirmed] = useState(false);
  const changeOpen = (next: boolean) => {
    if (next === open) return;
    if (next) setConfirmed(false);
    playSound('tap');
    setOpen(next);
  };
  const confirm = () => {
    if (!open) return;
    onConfirm?.();
    playSound('paid');
    setConfirmed(true);
    setOpen(false);
  };
  const openDialog = () => changeOpen(true);
  const closeDialog = () => changeOpen(false);
  useJuiceAgentNode(id, 'DialogModal', { open, confirmed }, {
    open: openDialog, close: closeDialog, confirm, openDialog, closeDialog, confirmArchive: confirm,
  });

  return (
    <div id={id} className="j-slab j-fnd-card">
      <Dialog.Root open={open} onOpenChange={changeOpen}>
        <Dialog.Trigger asChild><Button variant="secondary">{triggerLabel}</Button></Dialog.Trigger>
        {confirmed && <span role="status" style={muted}>{triggerLabel === 'Archive project' ? 'Project archived' : 'Confirmed'}</span>}
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>{title}</Dialog.Title>
              <Dialog.Description>{description}</Dialog.Description>
            </Dialog.Header>
            <Dialog.Footer>
              <Dialog.Close asChild><Button variant="ghost">{cancelLabel}</Button></Dialog.Close>
              <Button onClick={confirm}>{confirmLabel}</Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

const MENU_COMMANDS = [
  { id: 'duplicate', label: 'Duplicate', shortcut: '⌘D', key: 'd', icon: Copy },
  { id: 'copy-link', label: 'Copy Link', shortcut: '⌘L', key: 'l', icon: ExternalLink },
  { id: 'delete', label: 'Delete Block', shortcut: '⌫', key: 'backspace', icon: Trash2 },
] as const;
const MENU_ITEMS = ['guides', ...MENU_COMMANDS.map((item) => item.id)] as const;
type MenuItem = (typeof MENU_ITEMS)[number];

export function DropdownMenuKit({ id = 'dropdown-menu', defaultOpen = false }: { id?: string; defaultOpen?: boolean } = {}) {
  const { playSound } = useJuice();
  const menuId = useId();
  const triggerId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<Partial<Record<MenuItem, HTMLButtonElement | null>>>({});
  const pendingFocus = useRef<MenuItem | null>(null);
  const [open, setOpen] = useState(defaultOpen);
  const [guides, setGuides] = useState(true);
  const [active, setActive] = useState<MenuItem>('guides');
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [copyResult, setCopyResult] = useState<'copied' | 'failed' | null>(null);

  function focusItem(item: MenuItem) {
    setActive(item);
    items.current[item]?.focus();
  }

  useEffect(() => {
    if (!open || !pendingFocus.current) return;
    const target = pendingFocus.current;
    pendingFocus.current = null;
    items.current[target]?.focus();
  }, [open]);

  const { onKeyDown } = useRovingFocus({ items: MENU_ITEMS, active, onSelect: focusItem });

  const openMenu = (item: MenuItem) => {
    if (open) {
      focusItem(item);
      return;
    }
    pendingFocus.current = item;
    setActive(item);
    setOpen(true);
  };

  const closeMenu = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  const toggleGuides = () => {
    playSound('tap');
    setGuides((previous) => !previous);
  };

  const selectItem = async (item: string) => {
    if (item === 'guides') {
      toggleGuides();
      return;
    }
    const command = MENU_COMMANDS.find((candidate) => candidate.id === item);
    if (!command) return;
    playSound('tap');
    setSelectedItem(command.id);
    setCopyResult(null);
    if (cardRef.current?.contains(document.activeElement)) trigger.current?.focus();
    setOpen(false);
    if (command.id === 'copy-link') {
      const link = new URL(window.location.href);
      if (!link.hash.startsWith('#/')) link.hash = id;
      setCopyResult(await copyText(link.href) ? 'copied' : 'failed');
    }
  };

  useJuiceAgentNode(id, 'DropdownMenuKit', { open, guides, active, selectedItem }, { selectItem, toggleGuides });

  const selectedLabel = MENU_COMMANDS.find((item) => item.id === selectedItem)?.label;
  const feedback = selectedItem === 'copy-link' && copyResult
    ? (copyResult === 'copied' ? 'Link copied' : 'Copy failed')
    : selectedLabel;

  return (
    <div id={id} className="j-slab j-fnd-card">
      <div className="j-ai-header">
        <span className="j-ai-title">Block actions</span>
        <span className="j-ai-sub" role="status">{feedback || 'Canvas'}</span>
      </div>
      <div
        ref={cardRef}
        className="j-ai-surface"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }}
        onKeyDown={(event) => {
          if (!open || event.defaultPrevented) return;
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            closeMenu();
            return;
          }
          if (event.altKey || event.shiftKey) return;
          const command = MENU_COMMANDS.find((item) => item.key === event.key.toLowerCase());
          const hasModifier = event.metaKey || event.ctrlKey;
          if (!command || hasModifier === (command.id === 'delete')) return;
          event.preventDefault();
          void selectItem(command.id);
        }}
      >
        <div style={between}>
          <span style={{ fontSize: 12 }}>Selected block</span>
          <button
            ref={trigger}
            id={triggerId}
            type="button"
            className="j-btn"
            data-size="sm"
            data-variant="secondary"
            aria-label="Block actions"
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={open ? menuId : undefined}
            onClick={() => {
              playSound('tap');
              if (open) closeMenu();
              else openMenu('guides');
            }}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
              event.preventDefault();
              openMenu(event.key === 'ArrowDown' ? 'guides' : 'delete');
            }}
          >
            <MoreHorizontal size={16} aria-hidden="true" />
          </button>
        </div>
        {open && (
          <div id={menuId} className="j-menu-list" style={{ background: 'transparent', padding: 0 }} role="menu" aria-labelledby={triggerId}
            onKeyDown={(event) => {
              onKeyDown(event);
              if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey || !event.key.trim()) return;
              const start = MENU_ITEMS.indexOf(active) + 1;
              const ordered = [...MENU_ITEMS.slice(start), ...MENU_ITEMS.slice(0, start)];
              const match = ordered.find((key) => items.current[key]?.textContent?.trim().toLowerCase().startsWith(event.key.toLowerCase()));
              if (match) {
                event.preventDefault();
                focusItem(match);
              }
            }}>
            <button
              ref={(node) => { items.current.guides = node; }}
              type="button"
              role="menuitemcheckbox"
              aria-checked={guides}
              tabIndex={-1}
              data-highlighted={active === 'guides'}
              className="j-menu-item"
              onFocus={() => setActive('guides')}
              onClick={toggleGuides}
            >
              Show Grid Guides {guides && <Check size={14} aria-hidden="true" />}
            </button>
            {MENU_COMMANDS.map(({ id: item, label, shortcut, icon: Icon }) => (
              <button
                key={item}
                ref={(node) => { items.current[item] = node; }}
                type="button"
                role="menuitem"
                tabIndex={-1}
                data-highlighted={active === item}
                data-tone={item === 'delete' ? 'danger' : undefined}
                className="j-menu-item"
                onFocus={() => setActive(item)}
                onClick={() => { void selectItem(item); }}
              >
                <span style={row}><Icon size={13} aria-hidden="true" />{label}</span>
                <Kbd>{shortcut}</Kbd>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const SHARE_ROLES = [
  { value: 'Viewer', label: 'Viewer' },
  { value: 'Editor', label: 'Editor' },
] as const;
type ShareRole = (typeof SHARE_ROLES)[number]['value'];
const SHARE_URL = 'https://joplo.app/share/juice-bench';

export function PopoverTooltipKit({ id = 'popover-tooltip' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const popoverId = useId();
  const tooltipId = useId();
  const shareTrigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(true);
  const [isPublic, setPublic] = useState(false);
  const [role, setRoleValue] = useState<ShareRole>('Viewer');
  const [copyResult, setCopyResult] = useState<'copied' | 'failed' | null>(null);
  const [tooltip, setTooltip] = useState(false);

  const togglePublic = () => {
    playSound(isPublic ? 'tap' : 'latch');
    setPublic((previous) => !previous);
  };

  const setRole = (next: ShareRole) => {
    if (next === 'Viewer' || next === 'Editor') setRoleValue(next);
  };

  const copyLink = async () => {
    const copied = await copyText(SHARE_URL);
    setCopyResult(copied ? 'copied' : 'failed');
    playSound(copied ? 'latch' : 'tap');
  };

  useJuiceAgentNode(
    id,
    'PopoverTooltipKit',
    { open, isPublic, role, copied: copyResult === 'copied', tooltip },
    { togglePublic, setRole, copyLink },
  );

  return (
    <div id={id} className="j-slab j-fnd-card">
      <div className="j-ai-header">
        <span className="j-ai-title">Share project</span>
        <span className="j-ai-sub">{isPublic ? 'Public link' : 'Restricted'}</span>
      </div>
      <div
        className="j-ai-surface"
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !open) return;
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          shareTrigger.current?.focus();
        }}
      >
        <button
          ref={shareTrigger}
          type="button"
          className="j-btn"
          data-size="sm"
          data-variant="secondary"
          style={{ alignSelf: 'flex-start' }}
          aria-expanded={open}
          aria-controls={open ? popoverId : undefined}
          onClick={() => {
            playSound('tap');
            setOpen(!open);
          }}
        >
          <Share2 size={13} aria-hidden="true" /> Quick share
        </button>
        {open && (
          <div id={popoverId} role="region" aria-label="Sharing settings" style={{ display: 'grid', gap: 8 }}>
            <label style={{ ...between, minHeight: 32, cursor: 'pointer' }}>
              <span style={{ fontSize: 13 }}>Public Link</span>
              <Switch checked={isPublic} aria-label="Public Link" onChange={setPublic} />
            </label>
            <div style={between}>
              <span style={muted}>Link role</span>
              <SegmentedControl options={SHARE_ROLES} value={role} onChange={setRole} />
            </div>
            <div style={between}>
              <span
                title={SHARE_URL}
                style={{ ...muted, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
              >
                joplo.app/share/juice-bench
              </span>
              <button type="button" className="j-btn" data-size="sm" data-variant="secondary" onClick={() => { void copyLink(); }}>
                {copyResult === 'copied' ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                Copy URL
              </button>
            </div>
            {copyResult && (
              <div role="status" style={muted}>
                {copyResult === 'copied' ? 'URL copied' : (
                  <span style={{ userSelect: 'text', overflowWrap: 'anywhere' }}>Copy manually from {SHARE_URL}</span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      <div
        style={{ alignSelf: 'flex-start', position: 'relative' }}
        onPointerEnter={(event) => { if (event.pointerType !== 'touch') setTooltip(true); }}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch' && !event.currentTarget.contains(document.activeElement)) setTooltip(false);
        }}
      >
        <button
          type="button"
          className="j-btn"
          data-size="sm"
          data-variant="ghost"
          aria-describedby={tooltip ? tooltipId : undefined}
          onFocus={() => setTooltip(true)}
          onBlur={() => setTooltip(false)}
          onClick={() => setTooltip(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && tooltip) {
              event.preventDefault();
              event.stopPropagation();
              setTooltip(false);
            }
            if (event.key === '/' && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              setTooltip(true);
            }
          }}
        >
          Hover or focus · <Kbd>⌘/</Kbd>
        </button>
        {tooltip && (
          <div
            id={tooltipId}
            role="tooltip"
            style={{
              position: 'absolute', bottom: '100%', left: 0, zIndex: 1, whiteSpace: 'nowrap',
              borderRadius: 'var(--juice-r-control)', padding: '6px 9px', fontSize: 12,
              background: 'var(--fill-on)', color: 'var(--fill-slab)',
            }}
          >
            Show keyboard shortcuts
          </div>
        )}
      </div>
    </div>
  );
}

const ACCORDION_ITEMS = [
  { id: 'tokens', title: 'Token Architecture', content: 'Shared surface tokens define the palette, spacing and concentric radii for every control.' },
  { id: 'audio', title: 'Procedural Web Audio', content: 'Short Web Audio cues acknowledge gestures and confirmations without loading audio files.' },
  { id: 'bridge', title: 'Agent Bridge Contract', content: 'The bridge exposes component state and named actions so a host can inspect and drive the same UI.' },
] as const;
type AccordionItem = (typeof ACCORDION_ITEMS)[number]['id'];

export function AccordionKit({ id = 'accordion-kit' }: { id?: string } = {}) {
  const { playSound, animate } = useJuice();
  const reducedMotion = usePrefersReducedMotion();
  const headingId = useId();
  const [openItems, setOpenItems] = useState<AccordionItem[]>(['tokens']);
  const openItem = (item: string) => {
    const match = ACCORDION_ITEMS.find((candidate) => candidate.id === item);
    if (!match || openItems.includes(match.id)) return;
    playSound('tap');
    setOpenItems((previous) => previous.includes(match.id) ? previous : [...previous, match.id]);
  };
  const toggleAll = () => {
    playSound('tap');
    setOpenItems((previous) => previous.length === ACCORDION_ITEMS.length ? [] : ACCORDION_ITEMS.map((item) => item.id));
  };

  useJuiceAgentNode(id, 'AccordionKit', { openItems }, { openItem, toggleAll });

  return (
    <div id={id} className="j-slab j-fnd-card">
      <div className="j-ai-header">
        <span className="j-ai-title">Implementation notes</span>
        <span className="j-ai-sub">{openItems.length}/{ACCORDION_ITEMS.length} open</span>
      </div>
      <div className="j-ai-surface" style={{ gap: 0 }}>
        {ACCORDION_ITEMS.map((item, index) => {
          const expanded = openItems.includes(item.id);
          const triggerId = `${headingId}-${item.id}-trigger`;
          const panelId = `${headingId}-${item.id}-panel`;
          const transition = animate && !reducedMotion ? '260ms var(--juice-out)' : undefined;
          return (
            <div key={item.id} className="j-acc-item" style={{ background: 'transparent', overflow: 'visible' }}>
              <h3 style={{ margin: 0 }}>
                <button
                  id={triggerId}
                  type="button"
                  className="j-acc-trigger"
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onKeyDown={(event) => {
                    const triggers = event.currentTarget.closest('.j-ai-surface')?.querySelectorAll<HTMLButtonElement>('.j-acc-trigger');
                    if (!triggers) return;
                    const count = triggers.length;
                    const target = { ArrowDown: (index + 1) % count, ArrowUp: (index + count - 1) % count, Home: 0, End: count - 1 };
                    const next = target[event.key as keyof typeof target];
                    if (typeof next !== 'number') return;
                    event.preventDefault();
                    triggers[next]?.focus();
                  }}
                  onClick={() => {
                    playSound('tap');
                    setOpenItems((previous) =>
                      previous.includes(item.id) ? previous.filter((open) => open !== item.id) : [...previous, item.id],
                    );
                  }}
                >
                  {item.title}
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    style={{ transform: expanded ? 'rotate(180deg)' : undefined, transition: transition && `transform ${transition}` }}
                  />
                </button>
              </h3>
              <div
                id={panelId}
                role="region"
                aria-labelledby={triggerId}
                inert={!expanded}
                style={{
                  display: 'grid',
                  gridTemplateRows: expanded ? '1fr' : '0fr',
                  opacity: expanded ? 1 : 0,
                  transition: transition && `grid-template-rows ${transition}, opacity ${transition}`,
                }}
              >
                <div style={{ overflow: 'hidden' }}><div className="j-acc-body">{item.content}</div></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export type BreadcrumbItem = {
  label: ReactNode;
  href?: string;
  onClick?: () => void;
  current?: boolean;
  title?: string;
  icon?: ReactNode;
};

export type BreadcrumbsProps = {
  items?: readonly BreadcrumbItem[];
  segments?: readonly string[];
  current?: number;
  onNavigate?: (index: number) => void;
  renderItem?: (item: BreadcrumbItem, index: number, meta: { isCurrent: boolean }) => ReactNode;
  separator?: ReactNode;
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
};

export function Breadcrumbs({
  items,
  segments,
  current,
  onNavigate,
  renderItem,
  separator,
  ariaLabel = 'Breadcrumbs',
  className,
  style,
}: BreadcrumbsProps) {
  const normalizedSegments = (segments ?? []).filter((segment, index, arr) => {
    if (segment === '') return false;
    if (segment.trim() === '/' && index > 0 && arr[index - 1]?.trim() === '/') return false;
    return true;
  });

  const resolvedItems: readonly BreadcrumbItem[] = items ?? normalizedSegments.map((segment, index) => ({
    label: segment,
    title: segment,
    current: index === current,
    onClick: onNavigate ? () => onNavigate(index) : undefined,
  }));

  const isSlashSeparator = typeof separator === 'string' && separator.trim() === '/';

  return (
    <nav aria-label={ariaLabel} className={clsx('j-breadcrumbs', className)} style={style}>
      <ol className="j-breadcrumbs-list">
        {resolvedItems.map((item, index) => {
          const isCurrent = item.current ?? (current !== undefined ? index === current : index === resolvedItems.length - 1);
          const itemTitle = item.title ?? (typeof item.label === 'string' ? item.label : undefined);
          const prevItem = index > 0 ? resolvedItems[index - 1] : undefined;
          const prevIsRootSlash = typeof prevItem?.label === 'string' && prevItem.label.trim() === '/';
          const currIsRootSlash = typeof item.label === 'string' && item.label.trim() === '/';
          const hideDuplicateSlash = isSlashSeparator && (prevIsRootSlash || currIsRootSlash);
          const showSep = index > 0 && !hideDuplicateSlash;
          const customRendered = renderItem ? renderItem(item, index, { isCurrent }) : undefined;

          return (
            <li key={index} className="j-breadcrumbs-item">
              {showSep && (
                separator !== undefined ? (
                  <span className="j-breadcrumbs-sep" aria-hidden="true">{separator}</span>
                ) : (
                  <ChevronRight size={11} className="j-breadcrumbs-sep" aria-hidden="true" />
                )
              )}
              {customRendered !== undefined ? (
                customRendered
              ) : item.href ? (
                <a
                  href={item.href}
                  className="j-btn j-breadcrumbs-link"
                  data-size="xs"
                  data-variant={isCurrent ? 'secondary' : 'ghost'}
                  data-current={isCurrent ? 'true' : undefined}
                  title={itemTitle}
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={item.onClick}
                >
                  {item.icon != null && <span className="j-breadcrumbs-icon" aria-hidden="true">{item.icon}</span>}
                  <span className="j-breadcrumbs-label">{item.label}</span>
                </a>
              ) : item.onClick ? (
                <button
                  type="button"
                  className="j-btn j-breadcrumbs-link"
                  data-size="xs"
                  data-variant={isCurrent ? 'secondary' : 'ghost'}
                  data-current={isCurrent ? 'true' : undefined}
                  title={itemTitle}
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={item.onClick}
                >
                  {item.icon != null && <span className="j-breadcrumbs-icon" aria-hidden="true">{item.icon}</span>}
                  <span className="j-breadcrumbs-label">{item.label}</span>
                </button>
              ) : (
                <span
                  className="j-breadcrumbs-text"
                  data-current={isCurrent ? 'true' : undefined}
                  title={itemTitle}
                  aria-current={isCurrent ? 'page' : undefined}
                >
                  {item.icon != null && <span className="j-breadcrumbs-icon" aria-hidden="true">{item.icon}</span>}
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export type PaginationLabels = {
  nav?: string;
  previous?: string;
  next?: string;
  page?: (n: number) => string;
  ellipsis?: string;
};

function buildPaginationRange(page: number, pageCount: number, siblingCount = 1): Array<number | 'ellipsis'> {
  if (pageCount <= 0) return [];
  const totalSlots = siblingCount * 2 + 5;
  if (pageCount <= totalSlots) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }
  const leftSibling = Math.max(page - siblingCount, 1);
  const rightSibling = Math.min(page + siblingCount, pageCount);
  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < pageCount - 1;

  if (!showLeftEllipsis && showRightEllipsis) {
    const leftCount = 3 + siblingCount * 2;
    const leftRange = Array.from({ length: leftCount }, (_, i) => i + 1);
    return [...leftRange, 'ellipsis', pageCount];
  }
  if (showLeftEllipsis && !showRightEllipsis) {
    const rightCount = 3 + siblingCount * 2;
    const start = pageCount - rightCount + 1;
    const rightRange = Array.from({ length: rightCount }, (_, i) => start + i);
    return [1, 'ellipsis', ...rightRange];
  }
  const middleRange = Array.from({ length: rightSibling - leftSibling + 1 }, (_, i) => leftSibling + i);
  return [1, 'ellipsis', ...middleRange, 'ellipsis', pageCount];
}

export function Pagination({
  page,
  pageCount,
  onChange,
  siblingCount = 1,
  labels,
  className,
  style,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  siblingCount?: number;
  labels?: PaginationLabels;
  className?: string;
  style?: CSSProperties;
}) {
  const nav = useRef<HTMLElement>(null);
  const items = buildPaginationRange(page, pageCount, siblingCount);
  const navLabel = labels?.nav ?? 'Pagination';
  const prevLabel = labels?.previous ?? 'Previous page';
  const nextLabel = labels?.next ?? 'Next page';
  const pageLabel = labels?.page ?? ((n: number) => `Page ${n}`);
  const ellipsisText = labels?.ellipsis ?? '…';

  return (
    <nav ref={nav} aria-label={navLabel} className={clsx('j-pagination', className)} style={style}>
      <IconButton
        variant="ghost"
        label={prevLabel}
        disabled={page <= 1 || pageCount < 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft size={14} aria-hidden="true" />
      </IconButton>
      {items.map((item, idx) => {
        if (item === 'ellipsis') {
          return (
            <span key={`ellipsis-${idx}`} className="j-pagination-ellipsis" aria-hidden="true">
              {ellipsisText}
            </span>
          );
        }
        return (
          <Button
            key={item}
            size="sm"
            className="j-pagination-btn"
            variant={item === page ? 'primary' : 'ghost'}
            aria-label={pageLabel(item)}
            aria-current={item === page ? 'page' : undefined}
            data-page={item}
            onKeyDown={(event) => {
              const buttons = Array.from(nav.current?.querySelectorAll<HTMLButtonElement>('[data-page]') ?? []);
              const currentIdx = buttons.indexOf(event.currentTarget);
              if (currentIdx < 0) return;
              let target: HTMLButtonElement | undefined;
              if (event.key === 'ArrowRight') target = buttons[currentIdx + 1];
              else if (event.key === 'ArrowLeft') target = buttons[currentIdx - 1];
              else if (event.key === 'Home') target = buttons[0];
              else if (event.key === 'End') target = buttons.at(-1);
              else return;
              event.preventDefault();
              target?.focus();
            }}
            onClick={() => onChange(item)}
          >
            {item}
          </Button>
        );
      })}
      <IconButton
        variant="ghost"
        label={nextLabel}
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRight size={14} aria-hidden="true" />
      </IconButton>
    </nav>
  );
}

const WORKSPACE_PATH = ['Workspace', 'Packages', '@juice-ui', 'react'];
const TOTAL_ITEMS = 96;
const PAGE_SIZE = 20;
const PAGE_COUNT = Math.ceil(TOTAL_ITEMS / PAGE_SIZE);

export function NavPagination({ id = 'nav-pagination' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const [current, setCurrent] = useState(WORKSPACE_PATH.length - 1);
  const [page, setPageValue] = useState(1);
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, TOTAL_ITEMS);

  const setPage = (next: number) => {
    if (!Number.isFinite(next)) return;
    const bounded = Math.max(1, Math.min(PAGE_COUNT, Math.round(next)));
    if (bounded === page) return;
    playSound('tap');
    setPageValue(bounded);
  };

  useJuiceAgentNode(
    id,
    'NavPagination',
    { page, current: WORKSPACE_PATH[current], first, last, total: TOTAL_ITEMS },
    { setPage, nextPage: () => setPage(page + 1), prevPage: () => setPage(page - 1) },
  );

  return (
    <div id={id} className="j-slab j-fnd-card">
      <div className="j-ai-header">
        <span className="j-ai-title">Package directory</span>
        <span className="j-ai-sub">{TOTAL_ITEMS} items</span>
      </div>
      <Breadcrumbs
        segments={WORKSPACE_PATH}
        current={current}
        onNavigate={(index) => {
          if (index === current) return;
          playSound('tap');
          setCurrent(index);
          setPageValue(1);
        }}
      />
      <div className="j-ai-surface" style={{ display: 'grid', justifyItems: 'center', gap: 6 }}>
        <Pagination page={page} pageCount={PAGE_COUNT} onChange={setPage} />
        <div role="status" style={muted}>
          <span style={visuallyHidden}>{first}–{last} of {TOTAL_ITEMS}</span>
          <span aria-hidden="true">
            <RollingNumber value={first} />–<RollingNumber value={last} /> of <RollingNumber value={TOTAL_ITEMS} />
          </span>
        </div>
      </div>
    </div>
  );
}

export type AlertTone = 'neutral' | 'info' | 'ok' | 'warn' | 'danger';

export function Alert({
  tone = 'neutral', children, className, style, role = tone === 'danger' ? 'alert' : 'status', ...rest
}: HTMLAttributes<HTMLDivElement> & { tone?: AlertTone }) {
  const Icon = tone === 'ok' ? CheckCircle2 : tone === 'warn' || tone === 'danger' ? AlertCircle : Info;
  return (
    <div {...rest} className={clsx('j-alert', className)} data-tone={tone} role={role} style={style}>
      <Icon size={15} aria-hidden="true" className="j-alert-icon" />
      <div className="j-alert-body">{children}</div>
    </div>
  );
}

export type EmptyStateTone = 'neutral' | 'signal' | 'ok' | 'warn' | 'danger';
export type EmptyStateVariant = 'card' | 'inline';

export type EmptyStateProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  icon?: ReactNode;
  kicker?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  tone?: EmptyStateTone;
  variant?: EmptyStateVariant;
  actions?: ReactNode;
};

export function EmptyState({
  icon,
  kicker,
  title,
  description,
  tone = 'neutral',
  variant = 'card',
  actions,
  children,
  className,
  ...rest
}: EmptyStateProps) {
  return (
    <div {...rest} data-tone={tone} data-variant={variant} className={clsx('j-empty-state', className)}>
      {icon != null && <div className="j-empty-state-icon" aria-hidden="true">{icon}</div>}
      {kicker != null && <div className="j-empty-state-kicker">{kicker}</div>}
      <h3 className="j-empty-state-title">{title}</h3>
      {description != null && <p className="j-empty-state-desc">{description}</p>}
      {children}
      {actions != null && <div className="j-empty-state-actions">{actions}</div>}
    </div>
  );
}

export function Skeleton({
  width, height, radius, circle = false, className, style, ...rest
}: HTMLAttributes<HTMLDivElement> & {
  width?: CSSProperties['width'];
  height?: CSSProperties['height'];
  radius?: CSSProperties['borderRadius'];
  circle?: boolean;
}) {
  const diameter = width ?? height ?? '1em';
  return (
    <div
      aria-hidden="true"
      {...rest}
      className={clsx('j-skeleton', className)}
      style={{
        width: circle ? diameter : width,
        height: circle ? diameter : height,
        borderRadius: circle ? '50%' : radius,
        ...style,
      }}
    />
  );
}

const spinnerSizes = { xs: 12, sm: 16, md: 20, lg: 28 };

export function Spinner({
  size = 'md', label, className, style, ...rest
}: HTMLAttributes<HTMLSpanElement> & {
  size?: keyof typeof spinnerSizes | number;
  label?: string;
}) {
  const diameter = typeof size === 'number' ? size : spinnerSizes[size];
  const name = label ?? rest['aria-label'];
  const named = Boolean(name || rest['aria-labelledby']);
  return (
    <span
      role={named ? 'status' : undefined}
      aria-hidden={named ? undefined : true}
      {...rest}
      aria-label={name}
      className={clsx('j-spinner', className)}
      style={{ width: diameter, height: diameter, ...style }}
    />
  );
}

const DEFAULT_USAGE = 66;
const DATABASE_SHARE = 42 / DEFAULT_USAGE;
const QUOTA_MESSAGES = {
  ok: 'Storage is within quota.',
  warn: 'Storage is nearing its limit.',
  danger: 'Free up space to stay within quota.',
};

export function AlertProgress({ id = 'alert-progress' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const [usage, setUsageValue] = useState(DEFAULT_USAGE);
  const database = Math.round(usage * DATABASE_SHARE);
  const assets = usage - database;
  const free = 100 - usage;
  const tone: keyof typeof QUOTA_MESSAGES = usage >= 95 ? 'danger' : usage >= 80 ? 'warn' : 'ok';
  const segments = [
    { label: 'Database', value: database, color: 'var(--fill-on)' },
    { label: 'Assets', value: assets, color: 'var(--juice-mute)' },
    { label: 'Free', value: free, color: 'var(--juice-w12)' },
  ];

  const setUsage = (next: number) => {
    if (Number.isFinite(next)) setUsageValue(Math.max(0, Math.min(100, Math.round(next))));
  };
  const resetQuota = () => {
    playSound('tap');
    setUsage(DEFAULT_USAGE);
  };

  useJuiceAgentNode(id, 'AlertProgress', { usage, database, assets, free, tone }, { setUsage, resetQuota });

  return (
    <div id={id} className="j-slab j-fnd-card">
      <div className="j-ai-header">
        <span className="j-ai-title">Storage quota</span>
        <span className="j-ai-sub">{usage}% used</span>
      </div>
      <div className="j-ai-surface">
        <div className="j-ai-stack-bar" role="meter" aria-label="Storage used" aria-valuenow={usage} aria-valuemin={0} aria-valuemax={100}>
          {segments.map(({ label, value, color }) => value > 0 && (
            <span key={label} className="j-ai-stack-seg" style={{ width: `${value}%`, background: color }} />
          ))}
        </div>
        <div style={{ ...between, fontSize: 11.5, fontVariantNumeric: 'tabular-nums' }} aria-label="Storage breakdown">
          {segments.map(({ label, value, color }) => (
            <span key={label} style={{ ...row, gap: 4 }}>
              <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', background: color }} />
              <span>{label} {value}%</span>
            </span>
          ))}
        </div>
      </div>
      <Alert tone={tone}>{QUOTA_MESSAGES[tone]}</Alert>
      <div style={between}>
        <label style={{ ...row, ...muted, flex: 1 }}>
          Preview usage
          <input
            type="range"
            min={0}
            max={100}
            value={usage}
            style={{ minWidth: 0, width: 100, flex: 1, accentColor: 'var(--fill-on)' }}
            onChange={(event) => setUsage(event.currentTarget.valueAsNumber)}
          />
        </label>
        <button type="button" className="j-btn" data-size="xs" data-variant="ghost" onClick={resetQuota}>Reset</button>
      </div>
    </div>
  );
}

const MEMBERS = [
  { initials: 'AL', name: 'Avery Lee', role: 'Product Designer', status: 'Online' },
  { initials: 'LC', name: 'Lena Chen', role: 'Engineering Lead', status: 'Online' },
  { initials: 'RF', name: 'Riley Flores', role: 'Design Engineer', status: 'Away' },
  { initials: 'EK', name: 'Eli Kim', role: 'Product Manager', status: 'Offline' },
  { initials: 'MS', name: 'Maya Shah', role: 'Software Engineer', status: 'Online' },
  { initials: 'JP', name: 'Jamie Park', role: 'UX Researcher', status: 'Away' },
  { initials: 'TO', name: 'Taylor Ortiz', role: 'Technical Writer', status: 'Offline' },
] as const;
type Member = (typeof MEMBERS)[number];
const VISIBLE_MEMBERS = 4;

export function AvatarProfile({ id = 'avatar-profile' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const extraId = useId();
  const [member, setMember] = useState<Member>(MEMBERS[0]);
  const [reviewers, setReviewers] = useState<Member['initials'][]>([]);
  const [expanded, setExpanded] = useState(false);
  const reviewer = reviewers.includes(member.initials);
  const tone = member.status === 'Online' ? 'ok' : member.status === 'Away' ? 'warn' : undefined;

  const selectMember = (initials: string) => {
    const next = MEMBERS.find((candidate) => candidate.initials === initials);
    if (!next || next === member) return;
    playSound('tap');
    setMember(next);
  };

  const toggleReviewer = () => {
    playSound(reviewer ? 'tap' : 'latch');
    setReviewers((previous) =>
      previous.includes(member.initials) ? previous.filter((initials) => initials !== member.initials) : [...previous, member.initials],
    );
  };

  useJuiceAgentNode(id, 'AvatarProfile', { member, reviewer, reviewers, expanded }, { selectMember, toggleReviewer });

  const renderAvatar = (entry: Member) => (
    <button
      key={entry.initials}
      type="button"
      className="j-avatar"
      aria-label={entry.name}
      aria-pressed={entry === member}
      title={entry.name}
      onClick={() => selectMember(entry.initials)}
    >
      {entry.initials}
    </button>
  );

  return (
    <div id={id} className="j-slab j-fnd-card">
      <div className="j-ai-header">
        <span className="j-ai-title">Team members</span>
        <span className="j-ai-sub">{reviewers.length} {reviewers.length === 1 ? 'reviewer' : 'reviewers'}</span>
      </div>
      <div className="j-avatar-group" role="group" aria-label="Team members">
        {MEMBERS.slice(0, VISIBLE_MEMBERS).map(renderAvatar)}
        {expanded && (
          <span id={extraId} className="j-avatar-group" role="group" aria-label="More team members">
            {MEMBERS.slice(VISIBLE_MEMBERS).map(renderAvatar)}
          </span>
        )}
        <button
          type="button"
          className="j-avatar"
          aria-label={expanded ? 'Hide additional members' : 'Three more team members'}
          aria-expanded={expanded}
          aria-controls={expanded ? extraId : undefined}
          onClick={() => {
            playSound('tap');
            setExpanded(!expanded);
          }}
        >
          {expanded ? '−' : '+3'}
        </button>
      </div>
      <div className="j-ai-surface" style={{ display: 'grid', gap: 8 }}>
        <div style={between} aria-live="polite">
          <div style={{ display: 'grid', gap: 2 }}>
            <strong style={{ fontSize: 13 }}>{member.name}</strong>
            <span style={muted}>{member.role}</span>
          </div>
          <span style={{ ...row, ...muted }}>
            <span className="j-status-dot" data-tone={tone} aria-hidden="true" />{member.status}
          </span>
        </div>
        <button
          type="button"
          className="j-btn"
          data-size="sm"
          data-variant="secondary"
          aria-pressed={reviewer}
          style={{ justifySelf: 'start' }}
          onClick={toggleReviewer}
        >
          {reviewer ? <Check size={13} aria-hidden="true" /> : <UserPlus size={13} aria-hidden="true" />}
          Assign Reviewer
        </button>
      </div>
    </div>
  );
}

const WEBHOOK_URL = 'https://api.joplo.app/hooks';

export function EmptyStateCard({ id = 'empty-state' }: { id?: string } = {}) {
  const { playSound } = useJuice();
  const [populated, setPopulated] = useState(false);
  const populate = () => {
    if (populated) return;
    playSound('latch');
    setPopulated(true);
  };
  const resetEmpty = () => {
    if (!populated) return;
    playSound('tap');
    setPopulated(false);
  };

  useJuiceAgentNode(id, 'EmptyStateCard', { populated, url: populated ? WEBHOOK_URL : null }, { populate, resetEmpty });

  return (
    <div id={id} className="j-slab j-fnd-card">
      <div className="j-ai-header">
        <span className="j-ai-title">Webhooks</span>
        <span className="j-ai-sub">{populated ? '1 endpoint' : '0 endpoints'}</span>
      </div>
      <div className="j-ai-surface" style={{ display: 'grid', justifyItems: populated ? 'stretch' : 'center', gap: 8, padding: '16px 12px' }}>
        <div role="status">
          {populated ? (
            <div style={between}>
              <span style={{ fontSize: 12, overflowWrap: 'anywhere', userSelect: 'text' }}>{WEBHOOK_URL}</span>
              <Badge tone="ok" title="Example response" style={{ flexShrink: 0 }}>200 OK</Badge>
            </div>
          ) : (
            <strong style={{ fontSize: 13 }}>No webhooks configured</strong>
          )}
        </div>
        <button
          type="button"
          className="j-btn"
          data-size="sm"
          data-variant={populated ? 'ghost' : 'primary'}
          style={{ justifySelf: populated ? 'end' : 'center' }}
          onClick={populated ? resetEmpty : populate}
        >
          {populated ? 'Reset' : '+ Create Webhook'}
        </button>
      </div>
    </div>
  );
}
