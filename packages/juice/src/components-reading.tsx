'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type RefObject,
} from 'react';
import { clsx } from 'clsx';
import { ChevronDown } from 'lucide-react';
import { useIsomorphicLayoutEffect, useJuiceMotionEnabled } from './behaviors.tsx';
import { Button } from './button.tsx';
import { inertValue } from './react-compat.ts';
import { pressEvents } from './press.ts';

export type ProseProps = ComponentPropsWithoutRef<'article'> & {
  size?: 'regular' | 'large';
};

/** A readable measure for semantic HTML. The author chooses the heading ranks. */
export const Prose = forwardRef<HTMLElement, ProseProps>(function Prose(
  { size = 'regular', className, ...props },
  ref,
) {
  return <article {...props} ref={ref} className={clsx('j-reading-prose', className)} data-size={size} />;
});

export type CalloutProps = ComponentPropsWithoutRef<'div'> & {
  tone?: 'neutral' | 'info' | 'warning';
};

/** Static supporting text, never an interrupting alert. */
export const Callout = forwardRef<HTMLDivElement, CalloutProps>(function Callout(
  { tone = 'neutral', className, ...props },
  ref,
) {
  return <div role="note" {...props} ref={ref} className={clsx('j-reading-callout', className)} data-tone={tone} />;
});

export type PageOutlineItem = {
  /** Unique id of the corresponding heading, without the leading #. */
  id: string;
  label: string;
  /** Optional shareable address when a router already owns the fragment. */
  href?: string;
};

export type PageOutlineProps = Omit<ComponentPropsWithoutRef<'nav'>, 'children'> & {
  items: readonly PageOutlineItem[];
  label?: string;
  /** A local reading viewport. Omit for normal document fragment navigation. */
  scrollRef?: RefObject<HTMLElement | null>;
  /** Defaults to three sections. A viewport that fits its content also hides the outline. */
  minItems?: number;
  onActiveChange?: (id: string) => void;
};

export type PageOutlineHandle = {
  /** Pass false to keep focus on a guide control. Rejects missing or out-of-scope targets. */
  goTo: (id: string, focus?: boolean) => boolean;
};

function headingFor(id: string, scrollRef?: PageOutlineProps['scrollRef']) {
  const viewport = scrollRef?.current;
  const target = (viewport?.ownerDocument ?? document).getElementById(id);
  return !scrollRef || viewport?.contains(target) ? target : null;
}

function focusHeading(heading: HTMLElement) {
  const temporary = !heading.hasAttribute('tabindex') && heading.tabIndex < 0;
  if (temporary) heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  if (temporary) heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), { once: true });
}

function readingTop(viewport?: HTMLElement | null) {
  const edge = viewport ? viewport.getBoundingClientRect().top + viewport.clientTop : 0;
  const root = viewport ?? document.documentElement;
  const padding = getComputedStyle(root).scrollPaddingTop;
  const amount = parseFloat(padding) || 0;
  return edge + (padding.endsWith('%') ? (amount * root.clientHeight) / 100 : amount);
}

/**
 * Put the outline before the article in DOM order. An inline-size container
 * lets it collapse to a disclosure without moving or duplicating the links.
 */
export const PageOutline = forwardRef<PageOutlineHandle, PageOutlineProps>(function PageOutline(
  { items, label = 'On this page', scrollRef, minItems = 3, onActiveChange, className, onKeyDown, onBlur, ...props },
  ref,
) {
  const listId = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const [active, setActive] = useState(items[0]?.id);
  const reported = useRef<string | undefined>(undefined);
  const [fits, setFits] = useState(false);
  const motionEnabled = useJuiceMotionEnabled();
  const visible = items.length > 0 && items.length >= minItems && !fits;

  // Let the actual container query choose the presentation. A persistent rail
  // must remain keyboard-accessible when a closed phone outline becomes wide.
  useIsomorphicLayoutEffect(() => {
    const button = toggle.current;
    const label = button?.previousElementSibling;
    if (!button || !label) return;
    const sync = () => {
      const narrow = label.getClientRects().length === 0;
      setCompact(narrow);
      if (!narrow) setOpen(false);
      else if (button.nextElementSibling?.contains(button.ownerDocument.activeElement)) setOpen(true);
    };
    sync();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : undefined;
    observer?.observe(label);
    return () => observer?.disconnect();
  }, [visible]);

  useIsomorphicLayoutEffect(() => {
    const button = toggle.current;
    if (compact || !button?.matches(':focus')) return;
    const panel = button.nextElementSibling;
    const link = panel?.querySelector<HTMLAnchorElement>('a[aria-current]') ?? panel?.querySelector('a');
    link?.focus({ preventScroll: true });
  }, [compact]);

  // The following sibling's scroll ref isn't attached during our layout effect.
  useEffect(() => {
    const viewport = scrollRef?.current;
    if (!items.length || (scrollRef && !viewport)) return;
    const source = viewport ?? window;
    const content = viewport ?? document.documentElement;
    const headings = items.map((item) => headingFor(item.id, scrollRef)).filter((node) => node !== null);
    const article = !viewport && headings[0]?.closest('article');
    const singleArticle = article && headings.every((h) => article.contains(h)) ? article : null;
    let frame: number | undefined;
    function measure() {
      frame = undefined;
      const height = content.clientHeight;
      const remaining = content.scrollHeight - height;
      const scrollTop = viewport?.scrollTop ?? window.scrollY;
      const top = readingTop(viewport);
      // A short last section may never reach the reading line.
      const atEnd = remaining > 1 && scrollTop >= remaining - 1;
      const line = top + Math.min(48, height / 4);
      const current = atEnd ? headings.at(-1) : headings.findLast((h) => h.getBoundingClientRect().top <= line);
      setActive((current ?? headings[0])?.id);
      // A long footer should not make a short article look scrollable.
      setFits(height > 0 && (remaining <= 1 || (!!singleArticle && singleArticle.offsetHeight <= height - top)));
    }
    function schedule() {
      frame ??= requestAnimationFrame(measure);
    }
    measure();
    source.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : undefined;
    observer?.observe(content);
    if (singleArticle) observer?.observe(singleArticle);
    if (viewport?.firstElementChild) observer?.observe(viewport.firstElementChild);
    return () => {
      source.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      observer?.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [items, scrollRef]);

  useIsomorphicLayoutEffect(() => {
    if (active === reported.current) return;
    reported.current = active;
    if (active) onActiveChange?.(active);
  }, [active, onActiveChange]);

  function goTo(id: string, focus = true) {
    if (!items.some((item) => item.id === id)) return false;
    const target = headingFor(id, scrollRef);
    if (!target) return false;
    const viewport = scrollRef?.current;
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const offset =
      (viewport?.scrollTop ?? window.scrollY) + target.getBoundingClientRect().top - readingTop(viewport) - margin;
    if (focus || open) focusHeading(target);
    setOpen(false);
    // Never scrollIntoView here: it would also move the surrounding page.
    const smooth = !focus && motionEnabled && !target.closest('[data-animate="off"], [data-animate="false"]');
    (viewport ?? window).scrollTo({ top: offset, behavior: smooth ? 'smooth' : 'instant' });
    if (!smooth) setActive(id);
    return true;
  }

  useImperativeHandle(ref, () => ({ goTo }));

  if (!visible) return null;
  const index = items.findIndex((item) => item.id === active);
  return (
    <nav
      {...props}
      aria-label={props['aria-label'] ?? label}
      className={clsx('j-reading-outline', className)}
      data-open={open}
      data-animate={motionEnabled ? undefined : 'off'}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || !open || event.key !== 'Escape') return;
        event.preventDefault();
        setOpen(false);
        toggle.current?.focus({ preventScroll: true });
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <strong className="j-reading-label">{label}</strong>
      <Button
        ref={toggle}
        className="j-reading-toggle"
        variant="ghost"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
      >
        <span>{label}</span>
        {index >= 0 && (
          <span className="j-reading-count">
            {index + 1} / {items.length}
          </span>
        )}
        <ChevronDown size={16} className="j-reveal-arrow" aria-hidden="true" />
      </Button>
      <div
        className={clsx('j-reading-panel', compact && 'j-reveal')}
        data-open={open}
        aria-hidden={compact && !open}
        inert={compact && !open ? inertValue : undefined}
      >
        <div>
          <ol id={listId} className="j-reading-links" role="list">
            {items.map((item) => (
              <li key={item.id}>
                <a
                  {...pressEvents}
                  className="j-press-row"
                  href={item.href ?? `#${encodeURIComponent(item.id)}`}
                  aria-controls={item.id}
                  aria-current={active === item.id ? 'location' : undefined}
                  onClick={(event) => {
                    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
                      return;
                    if (scrollRef) {
                      event.preventDefault();
                      goTo(item.id, event.detail === 0);
                    } else {
                      const target = headingFor(item.id);
                      if (target && (open || event.detail === 0)) focusHeading(target);
                      setOpen(false);
                    }
                  }}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </nav>
  );
});
