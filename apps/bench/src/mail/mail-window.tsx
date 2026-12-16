import { useLayoutEffect, useRef, useState, type Dispatch, type ReactNode } from 'react';
import {
  Archive,
  ArchiveRestore,
  BatteryFull,
  Check,
  ChevronDown,
  File,
  Inbox,
  ListFilter,
  Mail,
  MailOpen,
  Search,
  Send,
  Signal,
  SquarePen,
  Star,
  Wifi,
} from 'lucide-react';
import { AnimatePresence, m, useIsPresent } from 'motion/react';
import {
  AppHeader,
  AppShell,
  Button,
  DropdownMenu,
  EmptyState,
  IconButton,
  ScrollArea,
  Sidebar,
  SwipeRow,
  TextField,
  useJuiceMotion,
  useRovingFocus,
  type JuiceSpring,
  type resolveJuiceSpring,
} from '@tokenroll/juice';
import { JuiceSwap } from '@tokenroll/juice/motion';
import {
  adjacentMail,
  correspondent,
  folderItems,
  folders,
  labels,
  owner,
  people,
  visibleMail,
  type Device,
  type Folder,
  type Letter,
  type MailAction,
  type Mailbox,
  type View,
} from './mailbox.ts';
import { MailEditor, MailNotice, MailReader, Portrait } from './mail-message.tsx';

const symbols = { Inbox, Starred: Star, Sent: Send, Drafts: File, Archive };

function folderDetails(name: Folder, items: Letter[]) {
  const Glyph = name in symbols && symbols[name as keyof typeof symbols];
  const count =
    name === 'Inbox'
      ? items.filter((item) => item.folder === name && item.unread).length
      : name === 'Starred' || name === 'Drafts'
        ? folderItems(items, name).length
        : undefined;
  return {
    icon: Glyph ? <Glyph size={16} /> : <i className="mail-label" data-label={name} />,
    count,
    badge: count === undefined ? undefined : <JuiceSwap className="mail-count" state={count}>{count || ''}</JuiceSwap>,
  };
}

function FolderMenu({ value, items, select }: { value: Folder; items: Letter[]; select: (folder: Folder) => void }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          className="mail-menu"
          variant="ghost"
          aria-label={'Mailboxes, ' + value}
          rightIcon={<ChevronDown size={17} />}
        >
          <JuiceSwap state={value}>{value}</JuiceSwap>
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="mail-folder-menu" aria-label="Mailboxes">
          {[...folders, ...labels].map((name) => {
            const { icon, badge } = folderDetails(name, items);
            return (
              <DropdownMenu.Item key={name} aria-current={value === name ? 'page' : undefined} onSelect={() => select(name)}>
                {icon}
                <span className="mail-folder-title">{name}</span>
                {badge}
                <Check className="mail-folder-check" size={16} aria-hidden="true" />
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

type RowProps = {
  item: Letter;
  phone: boolean;
  selected: boolean;
  open: () => void;
  tabStop: boolean;
  swiping: boolean;
  swipe: (open: boolean) => void;
  archive: () => void;
};

function MailRow({ item, selected, phone, open, tabStop, swiping, swipe, archive }: RowProps) {
  const draft = item.folder === 'Drafts';
  const name = correspondent(item);
  const unread = !!item.unread;
  const recipient = people.findIndex((person) => person[1] === item.to);
  const handle = phone && item.author !== owner;
  const button = (
    <Button
      variant="ghost"
      className="mail-row"
      data-letter={item.id}
      data-unread={unread}
      tabIndex={tabStop ? 0 : -1}
      data-swipe-handle={handle || undefined}
      aria-current={selected ? 'true' : undefined}
      aria-label={[unread && 'Unread', item.starred && 'Starred', name, item.subject || 'No subject']
        .filter(Boolean)
        .join(', ')}
      onClick={() => (swiping ? swipe(false) : open())}
    >
      <span className="mail-row-image">
        <Portrait person={item.author === owner && recipient !== -1 ? recipient : item.author} size={phone ? 36 : 30} />
      </span>
      <span className="mail-row-copy">
        <span className="mail-sender">
          <strong dir="auto">{name}</strong>
          <span>{item.time}</span>
        </span>
        <span className="mail-subject">
          <span dir="auto">{item.subject || 'No subject'}</span>
          <Star size={13} data-starred={!!item.starred} />
        </span>
        <span className="mail-excerpt" dir="auto">
          {item.body || (draft && 'Draft')}
        </span>
      </span>
    </Button>
  );
  if (!handle) return button;
  const restore = item.folder === 'Archive';
  return (
    <SwipeRow
      className="mail-swipe"
      label={name}
      open={swiping ? 'end' : null}
      onOpenChange={(side) => swipe(!!side)}
      endAction={{
        label: restore ? 'Restore' : 'Archive',
        tone: 'signal',
        icon: restore ? <ArchiveRestore size={17} /> : <Archive size={17} />,
        onSelect: archive,
      }}
    >
      {button}
    </SwipeRow>
  );
}

const mailMotion = {
  // Measuring a height:auto exit at zero clamps a bottom-scrolled list.
  entry: {
    from: { gridTemplateRows: '0fr', opacity: 0 },
    to: { gridTemplateRows: '1fr', opacity: 1 },
  },
  desktop: { from: { x: 8, opacity: 0 }, to: { x: 0, opacity: 1 } },
  reader: { from: { x: '100%' }, to: { x: 0, opacity: 1 } },
  editor: { from: { y: '100%' }, to: { y: 0 } },
};

function MailTransition({
  part,
  transition,
  children,
  covered,
}: {
  part: keyof typeof mailMotion;
  transition: ReturnType<typeof resolveJuiceSpring>;
  children: ReactNode;
  covered?: boolean;
}) {
  const inactive = !useIsPresent() || !!covered;
  const row = part === 'entry';
  const { from, to } = mailMotion[part];
  // A zero-duration animation still paints its initial frame. Skip it entirely
  // when reduced motion is on, including for a newly mounted reader.
  const animate = 'stiffness' in transition;
  return (
    <m.div
      className={row ? 'mail-entry' : 'mail-pane'}
      data-pane={row ? undefined : part}
      inert={inactive}
      aria-hidden={inactive || undefined}
      initial={animate ? from : false}
      animate={to}
      exit={animate && part !== 'desktop' ? from : undefined}
      transition={transition}
    >
      {row ? <div>{children}</div> : children}
    </m.div>
  );
}

export default function MailWindow({
  device,
  layout,
  state,
  dispatch,
  spring,
}: {
  device: Device;
  layout: 'single' | 'rail' | 'full';
  state: Mailbox;
  dispatch: Dispatch<MailAction>;
  spring: JuiceSpring;
}) {
  const phone = device === 'phone';
  const singlePane = phone || layout === 'single';
  const { items, notice } = state;
  const { folder, selected, editing, query, unread } = state[device];
  const rows = visibleMail(items, state[device]);
  const current = rows.find((m) => m.id === selected) ?? (!singlePane && folder !== 'Drafts' ? rows[0] : undefined);
  const draft = items.find((m) => m.id === editing && m.folder === 'Drafts');
  const reading = !!(current || draft);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const anchor = useRef<string | null>(null);
  const focusAfter = useRef<'list' | 'editor' | 'back' | 'undo' | 'origin' | null>(null);
  const [swiped, setSwiped] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const reason = query || unread;
  const collection = rows.length ? folder : 'empty';
  const activeIndex = current ? rows.indexOf(current) : -1;
  const jm = useJuiceMotion();
  const travel = jm.spring(spring, { bounded: true });
  const slide = jm.spring(spring, { bounded: true, speed: 1.35 });
  const tabStop = rows.find((m) => m.id === focused)?.id ?? current?.id ?? rows[0]?.id;
  const navigation = useRovingFocus({
    items: rows.map((m) => m.id),
    active: tabStop ?? '',
    onSelect: focusRow,
  });

  function focusRow(id: string) {
    list.current?.querySelector<HTMLButtonElement>('[data-letter="' + id + '"]')?.focus();
  }
  function filterMail(patch: Partial<Pick<View, 'query' | 'unread'>>) {
    setSwiped(undefined);
    setFocused(undefined);
    dispatch({ type: 'filter', device, patch });
  }
  function open(item: Letter) {
    setSwiped(undefined);
    setFocused(item.id);
    if (singlePane || item.folder === 'Drafts') anchor.current = '[data-letter="' + item.id + '"]';
    if (item.folder === 'Drafts') focusAfter.current = 'editor';
    else if (singlePane) focusAfter.current = 'back';
    dispatch({ type: 'open', device, id: item.id });
  }
  function compose(reply?: string) {
    setSwiped(undefined);
    anchor.current = reply ? '.mail-reply' : '.mail-compose';
    focusAfter.current = 'editor';
    dispatch({ type: 'compose', device, reply });
  }
  function back() {
    if (singlePane && !draft && current) {
      anchor.current = '[data-letter="' + current.id + '"]';
      if (unread && !current.unread) setFocused(adjacentMail(rows, current.id));
    }
    focusAfter.current = 'origin';
    dispatch({ type: 'back', device });
  }
  function act(action: MailAction) {
    if (action.type === 'archive' || action.type === 'send' || action.type === 'discard') {
      focusAfter.current = 'undo';
      setSwiped(undefined);
    } else if (action.type === 'undo' || action.type === 'dismiss') {
      if (action.type === 'undo' && notice?.letterId) setFocused(notice.letterId);
      focusAfter.current = 'list';
    } else if (action.type === 'star' && folder === 'Starred') focusAfter.current = 'list';
    if (action.type === 'archive' || (action.type === 'star' && folder === 'Starred')) {
      const stays = action.type === 'archive' && folder !== 'Inbox' && folder !== 'Archive';
      setFocused(stays ? action.id : adjacentMail(rows, action.id));
      dispatch({ ...action, keepReading: !singlePane });
      return;
    }
    dispatch(action);
  }
  function changeFolder(next: Folder) {
    setSwiped(undefined);
    setFocused(undefined);
    dispatch({ type: 'folder', device, folder: next });
  }
  function mailboxItem(name: Folder) {
    const { icon, badge, count } = folderDetails(name, items);
    return (
      <Sidebar.Item
        key={name}
        active={folder === name}
        icon={icon}
        badge={badge}
        label={count ? name + ', ' + count : name}
        onClick={() => changeFolder(name)}
      >
        {name}
      </Sidebar.Item>
    );
  }
  useLayoutEffect(() => {
    // Safari can leave focus on the page after a mouse drag. Keep Escape
    // available without taking focus from an already focused swipe action.
    if (!swiped) return;
    const row = list.current?.querySelector<HTMLButtonElement>('[data-letter="' + swiped + '"]');
    if (row && !row.closest('.mail-swipe')?.contains(row.ownerDocument.activeElement)) {
      row.focus({ preventScroll: true });
    }
  }, [swiped]);
  useLayoutEffect(() => {
    const pending = focusAfter.current;
    focusAfter.current = null;
    if (!pending) return;
    const host = root.current!;
    const find = (selector: string) =>
      Array.from(host.querySelectorAll<HTMLElement>(selector)).find((el) => !el.closest('[inert]'));
    // Only the window that initiated the action may move focus. Undo can
    // restore two editors for the same draft, including a hidden phone.
    const trigger = pending === 'origin' && anchor.current ? find(anchor.current) : undefined;
    const target =
      pending === 'undo'
        ? find('.mail-undo')
        : draft
          ? find(draft.to ? 'textarea' : 'input[name="to"]')
          : (trigger ??
            find('.mail-back') ??
            find('.mail-row[aria-current]') ??
            find('.mail-row[tabindex="0"]') ??
            find('.mail-row') ??
            find('.mail-search input'));
    target?.focus({ preventScroll: true });
    if (target?.matches('.mail-back:focus-visible')) {
      target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    }
    if (target?.matches('.mail-row')) revealRow(target);
    if (target?.matches('textarea')) {
      // Focus stays inside the preview. On short screens reveal the reply
      // field without pulling the surrounding page away from the example.
      const fields = target.closest('.mail-fields');
      if (fields) fields.scrollTop = fields.scrollHeight;
    }
  });
  function revealRow(el: HTMLElement, smooth = jm.active) {
    if (!list.current) return;
    const parent = list.current.getBoundingClientRect();
    const box = (el.closest('.mail-entry') ?? el).getBoundingClientRect();
    // Undo can restore a row inside the list but below a short screen. A resize
    // after leaving the demo must not pull the page back to a stale focus.
    const listInView = parent.top < window.innerHeight && parent.bottom > 0;
    if (listInView && el.matches(':focus-visible') && (box.top < 0 || box.bottom > window.innerHeight)) {
      el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      return;
    }
    const end = parent.bottom - parseFloat(getComputedStyle(list.current).scrollPaddingBlockEnd);
    if (box.top < parent.top - 0.5 || box.bottom > end + 0.5) {
      list.current.scrollBy({
        top: box.top < parent.top ? box.top - parent.top : box.bottom - end,
        behavior: smooth ? 'smooth' : 'instant',
      });
    }
  }
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = 0;
  }, [folder, query, unread]);
  useLayoutEffect(() => {
    // During Undo the returned row starts at zero height and the notice
    // closes at the same time. Follow the real bounds as both settle.
    const viewport = list.current!;
    const observer = new ResizeObserver(() => {
      const active = viewport.ownerDocument.activeElement;
      if (!(active instanceof HTMLElement) || !root.current?.contains(active)) return;
      if (active.matches('.mail-row')) {
        revealRow(active, false);
      } else if (active.closest('.mail-notice')) {
        const row = viewport.querySelector<HTMLElement>('.mail-entry:not([inert]) .mail-row[tabindex="0"]');
        if (row) revealRow(row, false);
      }
    });
    observer.observe(viewport);
    observer.observe(viewport.querySelector('.mail-collection')!);
    return () => observer.disconnect();
  }, [collection]);
  useLayoutEffect(() => {
    if (!current || singlePane || !list.current) return;
    const el = list.current.querySelector<HTMLElement>('[data-letter="' + current.id + '"]');
    if (el) revealRow(el);
  }, [current?.id, singlePane, jm.active]);

  const filter = unread ? 'Show all messages' : 'Show unread only';
  const reader = current ? (
    <MailReader
      item={current}
      dispatch={act}
      singlePane={singlePane}
      back={back}
      reply={() => compose(current.id)}
      replies={items.filter((m) => m.replyTo === current.id && m.folder === 'Sent').reverse()}
      previous={activeIndex > 0 ? () => open(rows[activeIndex - 1]!) : undefined}
      next={activeIndex + 1 < rows.length ? () => open(rows[activeIndex + 1]!) : undefined}
    />
  ) : null;
  return (
    <AppShell.Root
      className="mail-window"
      collapsed={!singlePane && layout === 'rail'}
      data-single={singlePane || undefined}
      role="region"
      aria-label={phone ? 'Phone mail' : 'Desktop mail'}
      ref={root}
      onKeyDownCapture={(e) => {
        // A held Return must not activate a just-focused Undo or the next message.
        if (e.repeat && e.key === 'Enter' && e.target instanceof HTMLButtonElement) e.preventDefault();
      }}
      onKeyDown={(e) => {
        if (
          e.key !== 'Escape' ||
          e.repeat ||
          e.defaultPrevented ||
          e.nativeEvent.isComposing ||
          !root.current?.contains(e.target as Node)
        )
          return;
        if (swiped) setSwiped(undefined);
        else if (draft || (singlePane && reading)) back();
        else if (notice) act({ type: 'dismiss' });
        else if (query) {
          filterMail({ query: '' });
          root.current.querySelector<HTMLInputElement>('.mail-search input')?.focus({ preventScroll: true });
        } else return;
        e.preventDefault();
      }}
    >
      {phone && (
        <div className="mail-status" aria-hidden="true">
          <span>9:41</span>
          <Signal size={15} />
          <Wifi size={15} />
          <BatteryFull size={19} />
        </div>
      )}
      <AppShell.Body className="mail-layout">
        {!singlePane && (
          <Sidebar.Root className="mail-sidebar">
            <Sidebar.Header className="mail-logo">
              <Mail size={21} />
              Juice Mail
            </Sidebar.Header>
            <Button
              variant="primary"
              className="mail-compose"
              title="Compose"
              leftIcon={<SquarePen size={16} />}
              onClick={() => compose()}
            >
              <span className="mail-compose-label">Compose</span>
            </Button>
            <Sidebar.Content aria-label="Mailboxes">
              <Sidebar.Group aria-label="Folders">{folders.map(mailboxItem)}</Sidebar.Group>
              <Sidebar.Group aria-label="Labels">
                <Sidebar.GroupLabel>Labels</Sidebar.GroupLabel>
                {labels.map(mailboxItem)}
              </Sidebar.Group>
            </Sidebar.Content>
            <Sidebar.Footer className="mail-account">
              <Portrait person={owner} size={32} />
              <span>
                <strong>{people[owner][0]}</strong>Fieldwork
              </span>
            </Sidebar.Footer>
          </Sidebar.Root>
        )}
        <div className="mail-list" inert={singlePane && reading} data-open={singlePane && reading}>
          <AppHeader.Root className="mail-list-head">
            <AppHeader.Left>
              {singlePane ? (
                <FolderMenu value={folder} items={items} select={changeFolder} />
              ) : (
                <h3>
                  <JuiceSwap state={folder}>{folder}</JuiceSwap>
                </h3>
              )}
            </AppHeader.Left>
            <AppHeader.Right>
              {folder !== 'Drafts' && folder !== 'Sent' && (
                <IconButton
                  variant="ghost"
                  label={filter}
                  title={filter}
                  pressed={unread}
                  className="mail-filter"
                  onClick={() => filterMail({ unread: !unread })}
                >
                  <ListFilter size={18} />
                </IconButton>
              )}
              {singlePane && (
                <IconButton variant="signal" className="mail-compose" label="Compose" onClick={() => compose()}>
                  <SquarePen size={19} />
                </IconButton>
              )}
            </AppHeader.Right>
          </AppHeader.Root>
          <TextField
            aria-label="Search mail"
            placeholder="Search mail"
            prefix={<Search size={16} />}
            autoComplete="off"
            spellCheck="false"
            wrapperClassName="mail-search"
            dir="auto"
            clearable
            value={query}
            onChange={(text) => filterMail({ query: text })}
            onKeyDown={(event) => {
              if (
                event.key !== 'ArrowDown' ||
                !query ||
                !rows[0] ||
                event.defaultPrevented ||
                event.nativeEvent.isComposing ||
                event.nativeEvent.keyCode === 229 ||
                event.altKey ||
                event.shiftKey ||
                event.ctrlKey ||
                event.metaKey
              )
                return;
              event.preventDefault();
              focusRow(rows[0].id);
            }}
          />
          <ScrollArea
            label={folder + ' messages'}
            className="mail-list-scroll"
            viewportRef={list}
            viewportProps={{
              className: 'mail-rows',
              role: 'group',
              tabIndex: -1,
              'aria-description': 'Use the up and down arrows to browse. Press Enter to open.',
              onFocus(e) {
                if (e.target.dataset.letter) setFocused(e.target.dataset.letter);
              },
              onKeyDown(e) {
                if ((e.target as HTMLElement).dataset.letter) navigation.onKeyDown(e);
              },
            }}
          >
            {/* Empty states and folder changes replace the whole page. Never
                push "No results" down the length of all the exiting rows. */}
            <div className="mail-collection" key={collection}>
              <AnimatePresence initial={false}>
                {rows.map((item) => (
                  <MailTransition key={item.id} part="entry" transition={travel}>
                    <MailRow
                      item={item}
                      phone={phone}
                      tabStop={item.id === tabStop}
                      selected={draft ? item === draft : current === item}
                      open={() => open(item)}
                      swiping={swiped === item.id}
                      swipe={(show) => setSwiped(show ? item.id : undefined)}
                      archive={() => act({ type: 'archive', id: item.id })}
                    />
                  </MailTransition>
                ))}
              </AnimatePresence>
            </div>
            {rows.length === 0 && (
              <EmptyState
                className="mail-empty"
                variant="inline"
                icon={<MailOpen size={22} />}
                title={<span role="status">{query ? 'No results' : unread ? 'No unread messages' : 'No messages in ' + folder}</span>}
                actions={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      focusAfter.current = 'list';
                      if (!reason && folder === 'Inbox') changeFolder('Archive');
                      else changeFolder(reason ? folder : 'Inbox');
                    }}
                  >
                    {reason ? 'Clear filters' : folder === 'Inbox' ? 'View archive' : 'Back to inbox'}
                  </Button>
                }
              />
            )}
          </ScrollArea>
        </div>
        <div className="mail-detail" data-active={reading}>
          {/* A draft slides over the reader, preserving the reading position. */}
          <AnimatePresence initial={false}>
            {reader && (
              <MailTransition
                key="reader"
                part={singlePane ? 'reader' : 'desktop'}
                transition={slide}
                covered={!!draft}
              >
                {reader}
              </MailTransition>
            )}
            {draft && (
              <MailTransition key={draft.id} part="editor" transition={slide}>
                <MailEditor item={draft} dispatch={act} back={back} />
              </MailTransition>
            )}
          </AnimatePresence>
          {!singlePane && !reading && (
            <EmptyState
              className="mail-empty"
              variant="inline"
              title={rows.length ? 'Open a draft to continue writing.' : 'Choose a message to read.'}
            />
          )}
        </div>
      </AppShell.Body>
      <MailNotice notice={notice} dispatch={act} />
    </AppShell.Root>
  );
}
