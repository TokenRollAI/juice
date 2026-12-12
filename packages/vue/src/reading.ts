import { defineComponent, h, mergeProps, ref, watch, watchPostEffect, type HTMLAttributes, type PropType } from 'vue';
import { JButton } from './forms.ts';
import { pressEvents, useJuiceMotion } from './runtime.ts';

// Make fallthrough HTML attributes and exposed methods visible to strict templates.
type ReadingElement<C extends new () => { $props: object }, Handle = unknown> = C &
  (new () => InstanceType<C> &
    Handle & {
      $props: InstanceType<C>['$props'] & Omit<HTMLAttributes, keyof InstanceType<C>['$props']>;
    });

const Prose = defineComponent({
  name: 'JProse',
  props: {
    size: { type: String as PropType<'regular' | 'large'>, default: 'regular' },
  },
  setup(props, { slots }) {
    return () => h('article', { class: 'j-reading-prose', 'data-size': props.size }, slots.default?.());
  },
});
export const JProse = Prose as ReadingElement<typeof Prose>;

const Callout = defineComponent({
  name: 'JCallout',
  props: {
    tone: { type: String as PropType<'neutral' | 'info' | 'warning'>, default: 'neutral' },
  },
  setup(props, { slots }) {
    return () => h('div', { class: 'j-reading-callout', role: 'note', 'data-tone': props.tone }, slots.default?.());
  },
});
export const JCallout = Callout as ReadingElement<typeof Callout>;

export type PageOutlineItem = {
  /** Document-unique heading ID without the leading #. */
  id: string;
  label: string;
  /** Shareable link for hosts that already use the fragment for routing. */
  href?: string;
};

export type PageOutlineHandle = {
  /** Navigate inside the reader. Pass false to keep focus on a guide control. */
  goTo: (id: string, focus?: boolean) => boolean;
};

function focusHeading(heading: HTMLElement) {
  if (heading.tabIndex < 0 && !heading.hasAttribute('tabindex')) {
    heading.tabIndex = -1;
    heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), { once: true });
  }
  heading.focus({ preventScroll: true });
}

function readingTop(viewport?: HTMLElement | null) {
  const root = viewport ?? document.documentElement;
  const edge = viewport ? viewport.getBoundingClientRect().top + viewport.clientTop : 0;
  const padding = getComputedStyle(root).scrollPaddingTop;
  const inset = parseFloat(padding) || 0;
  return edge + (padding.endsWith('%') ? (root.clientHeight * inset) / 100 : inset);
}

const PageOutline = defineComponent({
  name: 'JPageOutline',
  inheritAttrs: false,
  props: {
    id: String,
    items: { type: Array as PropType<readonly PageOutlineItem[]>, required: true },
    label: { type: String, default: 'On this page' },
    minItems: { type: Number, default: 3 },
    /** Bind a template ref for a local viewport. Omit for native document links. */
    scrollTarget: Object as PropType<HTMLElement | null>,
  },
  emits: { activeChange: (_id: string) => true },
  setup(props, { attrs, emit, expose }) {
    const { active: animate } = useJuiceMotion();
    const toggle = ref<Pick<HTMLElement, 'focus'> | null>(null);
    const panel = ref<HTMLElement>();
    const compact = ref(false);
    const open = ref(false);
    const fits = ref(false);
    const current = ref<string>();
    // Observe the result of the container query, including resizes of an H5 host.
    watchPostEffect((onCleanup) => {
      const button = panel.value?.previousElementSibling;
      const label = button?.previousElementSibling;
      if (!button || !label) return;
      const sync = () => {
        const narrow = label.getClientRects().length === 0;
        compact.value = narrow;
        if (!narrow) open.value = false;
        else if (panel.value?.contains(button.ownerDocument.activeElement)) open.value = true;
      };
      sync();
      const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : undefined;
      observer?.observe(label);
      onCleanup(() => observer?.disconnect());
    });
    watchPostEffect(() => {
      if (compact.value || !panel.value?.previousElementSibling?.matches(':focus')) return;
      const link = panel.value.querySelector<HTMLAnchorElement>('a[aria-current]') ?? panel.value.querySelector('a');
      link?.focus({ preventScroll: true });
    });
    watch(
      current,
      (id) => {
        if (id) emit('activeChange', id);
      },
      { flush: 'sync' },
    );

    function headingFor(id: string) {
      const viewport = props.scrollTarget;
      if (viewport === null) return null; // The local template ref is still pending.
      const heading = (viewport?.ownerDocument ?? document).getElementById(id);
      return !viewport || viewport.contains(heading) ? heading : null;
    }

    watchPostEffect((onCleanup) => {
      const viewport = props.scrollTarget;
      if (viewport === null || typeof document === 'undefined') return;
      const headings = props.items.map((item) => headingFor(item.id)).filter((h) => h !== null);
      const source = viewport ?? window;
      const root = viewport ?? document.documentElement;
      const article = !viewport && headings[0]?.closest('article');
      const singleArticle = article && headings.every((h) => article.contains(h)) ? article : null;
      let frame: number | undefined;

      function measure() {
        frame = undefined;
        const height = root.clientHeight;
        const remaining = root.scrollHeight - height;
        const top = readingTop(viewport);
        const line = top + Math.min(48, height / 4);
        // A short final section may never reach the reading line.
        const atEnd = remaining > 1 && (viewport?.scrollTop ?? window.scrollY) >= remaining - 1;
        const heading = atEnd ? headings.at(-1) : headings.findLast((h) => h.getBoundingClientRect().top <= line);
        current.value = (heading ?? headings[0])?.id;
        // A long footer alone should not make a short article need an outline.
        fits.value = height > 0 && (remaining <= 1 || (!!singleArticle && singleArticle.offsetHeight <= height - top));
      }

      const schedule = () => {
        frame ??= requestAnimationFrame(measure);
      };
      measure();
      source.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule);
      const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : undefined;
      observer?.observe(root);
      if (singleArticle) observer?.observe(singleArticle);
      if (viewport?.firstElementChild) observer?.observe(viewport.firstElementChild);
      onCleanup(() => {
        source.removeEventListener('scroll', schedule);
        window.removeEventListener('resize', schedule);
        observer?.disconnect();
        if (frame !== undefined) cancelAnimationFrame(frame);
      });
    });

    function goTo(id: string, focus = true) {
      if (!props.items.some((item) => item.id === id)) return false;
      const heading = headingFor(id);
      if (!heading) return false;
      const viewport = props.scrollTarget;
      const margin = parseFloat(getComputedStyle(heading).scrollMarginTop) || 0;
      const top =
        (viewport?.scrollTop ?? window.scrollY) + heading.getBoundingClientRect().top - readingTop(viewport) - margin;
      if (focus || open.value) focusHeading(heading);
      open.value = false;
      const smooth = !focus && animate.value && !heading.closest('[data-animate="off"], [data-animate="false"]');
      // scrollIntoView would also move the host page.
      (viewport ?? window).scrollTo({ top, behavior: smooth ? 'smooth' : 'instant' });
      if (!smooth) current.value = id;
      return true;
    }
    expose<PageOutlineHandle>({ goTo });

    function follow(event: MouseEvent, id: string) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (props.scrollTarget !== undefined) {
        event.preventDefault();
        goTo(id, event.detail === 0);
      } else {
        const heading = headingFor(id);
        if (heading && (open.value || event.detail === 0)) focusHeading(heading);
        open.value = false;
      }
    }

    return () => {
      const { items, label } = props;
      if (!items[0] || items.length < props.minItems || fits.value) return null;
      const listId = (props.id ?? items[0].id + '-outline') + '-links';
      const active = current.value ?? items[0].id;
      const index = items.findIndex((item) => item.id === active);
      return h(
        'nav',
        mergeProps(attrs, {
          id: props.id,
          class: 'j-reading-outline',
          'aria-label': attrs['aria-label'] ?? label,
          'data-open': open.value,
          'data-animate': animate.value ? undefined : 'off',
          onKeydown(event: KeyboardEvent) {
            if (event.defaultPrevented || event.key !== 'Escape' || !open.value) return;
            event.preventDefault();
            open.value = false;
            toggle.value?.focus({ preventScroll: true });
          },
          onFocusout(event: FocusEvent) {
            if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) open.value = false;
          },
        }),
        [
          h('strong', { class: 'j-reading-label' }, label),
          h(
            JButton,
            {
              ref: toggle,
              class: 'j-reading-toggle',
              variant: 'ghost',
              'aria-expanded': open.value,
              'aria-controls': listId,
              onClick: () => {
                open.value = !open.value;
              },
            },
            () => [
              h('span', label),
              index >= 0 && h('span', { class: 'j-reading-count' }, `${index + 1} / ${items.length}`),
              h(
                'svg',
                {
                  class: 'j-reveal-arrow',
                  'aria-hidden': true,
                  width: 16,
                  height: 16,
                  viewBox: '0 0 24 24',
                  fill: 'none',
                  stroke: 'currentColor',
                  'stroke-width': 2,
                  'stroke-linecap': 'round',
                  'stroke-linejoin': 'round',
                },
                [h('path', { d: 'm6 9 6 6 6-6' })],
              ),
            ],
          ),
          h(
            'div',
            {
              ref: panel,
              class: ['j-reading-panel', compact.value && 'j-reveal'],
              'data-open': open.value,
              'aria-hidden': compact.value && !open.value,
              inert: compact.value && !open.value ? '' : undefined,
            },
            [
              h('div', [
                h(
                  'ol',
                  { id: listId, class: 'j-reading-links', role: 'list' },
                  items.map((item) =>
                    h('li', { key: item.id }, [
                      h(
                        'a',
                        {
                          ...pressEvents,
                          class: 'j-press-row',
                          href: item.href ?? '#' + encodeURIComponent(item.id),
                          'aria-controls': item.id,
                          'aria-current': active === item.id ? 'location' : undefined,
                          onClick: (event: MouseEvent) => follow(event, item.id),
                        },
                        item.label,
                      ),
                    ]),
                  ),
                ),
              ]),
            ],
          ),
        ],
      );
    };
  },
});

/** Place before the article inside an inline-size container for a compact disclosure. */
export const JPageOutline = PageOutline as ReadingElement<typeof PageOutline, PageOutlineHandle>;
