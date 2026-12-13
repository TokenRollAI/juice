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
  X,
} from 'lucide-react';
import { AnimatePresence, m, useIsPresent } from 'motion/react';
import {
  Button,
  DropdownMenu,
  IconButton,
  SwipeRow,
  TextField,
  useJuiceMotion,
  useRovingFocus,
  type JuiceSpring,
  type resolveJuiceSpring,
} from '@tokenroll/juice';
import { JuiceSwap } from '@tokenroll/juice/motion';
import {
  correspondent,
  folderItems,
  folders,
  labels,
  notices,
  owner,
  people,
  visibleMail,
  type Device,
  type Folder,
  type Letter,
  type MailAction,
  type Mailbox,
} from './mailbox.ts';
import { MailEditor, MailReader, Portrait } from './mail-message.tsx';

const symbols = { Inbox, Starred: Star, Sent: Send, Drafts: File, Archive };

function FolderName({ name, items }: { name: Folder; items: Letter[] }) {
  const Glyph = name in symbols && symbols[name as keyof typeof symbols];
  const count =
    name === 'Inbox'
      ? items.filter((item) => item.folder === name && item.unread).length
      : name === 'Starred' || name === 'Drafts'
        ? folderItems(items, name).length
        : 0;
  return (
    <>
      {Glyph ? <Glyph size={16} /> : <i className="mail-label" data-label={name} />}
      <span>{name}</span>
      <JuiceSwap className="mail-count" state={String(count)}>
        {count || ''}
      </JuiceSwap>
    </>
  );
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
          {[...folders, ...labels].map((name) => (
            <DropdownMenu.Item key={name} onSelect={() => select(name)}>
              <FolderName name={name} items={items} />
              {value === name && <Check size={16} />}
            </DropdownMenu.Item>
          ))}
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
    <button
      type="button"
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
    </button>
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

function MailTransition({
  part,
  transition,
  children,
}: {
  part: Device | 'entry';
  transition: ReturnType<typeof resolveJuiceSpring>;
  children: ReactNode;
}) {
  const present = useIsPresent();
  const row = part === 'entry';
  const offset = row ? { height: 0, opacity: 0 } : { x: part === 'phone' ? '25%' : 8, opacity: 0 };
  // A zero-duration animation still paints its initial frame. Skip it entirely
  // when reduced motion is on, including for a newly mounted reader.
  const animate = 'stiffness' in transition;
  return (
    <m.div
      className={row ? 'mail-entry' : 'mail-pane'}
      inert={!present}
      aria-hidden={!present || undefined}
      initial={animate ? offset : false}
      animate={row ? { height: 'auto', opacity: 1 } : { x: 0, opacity: 1 }}
      exit={animate ? offset : undefined}
      transition={transition}
    >
      {children}
    </m.div>
  );
}

export default function MailWindow({
  device,
  compact,
  state,
  dispatch,
  spring,
}: {
  device: Device;
  compact: boolean;
  state: Mailbox;
  dispatch: Dispatch<MailAction>;
  spring: JuiceSpring;
}) {
  const phone = device === 'phone';
  const singlePane = phone || compact;
  const { items, notice } = state;
  const { folder, selected, editing, query, unread } = state[device];
  const rows = visibleMail(items, state[device]);
  const current = rows.find((m) => m.id === selected) ?? (!singlePane && folder !== 'Drafts' ? rows[0] : undefined);
  const draft = items.find((m) => m.id === editing && m.folder === 'Drafts');
  const reading = !!(current || draft);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const anchor = useRef<string | null>(null);
  const noticeText = useRef('');
  const focusAfter = useRef<'list' | 'editor' | 'back' | 'undo' | 'origin' | null>(null);
  const [swiped, setSwiped] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const reason = query || unread;
  const activeIndex = current ? rows.indexOf(current) : -1;
  const jm = useJuiceMotion();
  const travel = jm.spring(spring, { bounded: true });
  const tabStop = rows.find((m) => m.id === focused)?.id ?? current?.id ?? rows[0]?.id;
  const navigation = useRovingFocus({
    items: rows.map((m) => m.id),
    active: tabStop ?? '',
    onSelect: (id) => list.current?.querySelector<HTMLButtonElement>('[data-letter="' + id + '"]')?.focus(),
  });

  function open(item: Letter) {
    setSwiped(undefined);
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
    if (singlePane && !draft && current) anchor.current = '[data-letter="' + current.id + '"]';
    focusAfter.current = 'origin';
    dispatch({ type: 'back', device });
  }
  function act(action: MailAction) {
    if (action.type === 'archive' || action.type === 'send' || action.type === 'discard') {
      focusAfter.current = 'undo';
      setSwiped(undefined);
    } else if (action.type === 'undo' || action.type === 'dismiss') {
      focusAfter.current = 'list';
    } else if (action.type === 'star' && folder === 'Starred') focusAfter.current = 'list';
    dispatch(action);
  }
  function changeFolder(next: Folder) {
    setSwiped(undefined);
    setFocused(undefined);
    dispatch({ type: 'folder', device, folder: next });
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
    if (notice) noticeText.current = notices[notice.kind];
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
            find('.mail-row') ??
            find('.mail-search input'));
    target?.focus({ preventScroll: true });
    if (target?.matches('.mail-row')) revealRow(target);
  });
  function revealRow(el: HTMLElement) {
    if (!list.current) return;
    const parent = list.current.getBoundingClientRect(),
      box = el.getBoundingClientRect();
    if (box.top < parent.top || box.bottom > parent.bottom - 18) {
      list.current.scrollBy({
        top: box.top < parent.top ? box.top - parent.top : box.bottom - parent.bottom + 18,
        behavior: jm.active ? 'smooth' : 'instant',
      });
    }
  }
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = 0;
  }, [folder, query, unread]);
  useLayoutEffect(() => {
    if (!current || singlePane || !list.current) return;
    const el = list.current.querySelector<HTMLElement>('[data-letter="' + current.id + '"]');
    if (el) revealRow(el);
  }, [current?.id, singlePane, jm.active]);

  const filter = unread ? 'Show all messages' : 'Show unread only';
  const content = draft ? (
    <MailEditor key={draft.id} item={draft} dispatch={act} back={back} />
  ) : current ? (
    <MailReader
      item={current}
      dispatch={act}
      singlePane={singlePane}
      back={back}
      reply={() => compose(current.id)}
      spring={spring}
      replies={items.filter((m) => m.replyTo === current.id && m.folder === 'Sent').reverse()}
      previous={activeIndex > 0 ? () => open(rows[activeIndex - 1]!) : undefined}
      next={activeIndex + 1 < rows.length ? () => open(rows[activeIndex + 1]!) : undefined}
    />
  ) : null;
  return (
    <div
      className="mail-window"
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
        else if (query) dispatch({ type: 'filter', device, patch: { query: '' } });
        else return;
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
      <div className="mail-layout">
        {!singlePane && (
          <div className="mail-sidebar mail-scroll">
            <div className="mail-logo">
              <Mail size={21} />
              Juice Mail
            </div>
            <Button
              variant="signal"
              className="mail-compose"
              title="Compose"
              leftIcon={<SquarePen size={16} />}
              onClick={() => compose()}
            >
              <span className="mail-compose-label">Compose</span>
            </Button>
            <nav aria-label="Mailboxes">
              {[...folders, ...labels].map((name) => (
                <div key={name}>
                  {name === labels[0] && <p>Labels</p>}
                  <button
                    type="button"
                    title={name}
                    aria-current={folder === name ? 'page' : undefined}
                    onClick={() => changeFolder(name)}
                  >
                    <FolderName name={name} items={items} />
                  </button>
                </div>
              ))}
            </nav>
            <div className="mail-account">
              <Portrait person={owner} size={32} />
              <span>
                <strong>{people[owner][0]}</strong>Fieldwork
              </span>
            </div>
          </div>
        )}
        <div className="mail-list" inert={singlePane && reading} data-open={singlePane && reading}>
          <div className="mail-list-head">
            {singlePane ? (
              <FolderMenu value={folder} items={items} select={changeFolder} />
            ) : (
              <h3>
                <JuiceSwap state={folder}>{folder}</JuiceSwap>
              </h3>
            )}
            {folder !== 'Drafts' && folder !== 'Sent' && (
              <IconButton
                variant="ghost"
                label={filter}
                title={filter}
                pressed={unread}
                className="mail-filter"
                onClick={() => dispatch({ type: 'filter', device, patch: { unread: !unread } })}
              >
                <ListFilter size={18} />
              </IconButton>
            )}
            {singlePane && (
              <IconButton variant="signal" className="mail-compose" label="Compose" onClick={() => compose()}>
                <SquarePen size={19} />
              </IconButton>
            )}
          </div>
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
            onChange={(text) => dispatch({ type: 'filter', device, patch: { query: text } })}
          />
          <div
            ref={list}
            className="mail-rows mail-scroll"
            role="group"
            aria-label={folder + ' messages'}
            tabIndex={-1}
            aria-description="Use the up and down arrows to browse. Press Enter to open."
            onFocus={(e) => {
              if (e.target.dataset.letter) setFocused(e.target.dataset.letter);
            }}
            onKeyDown={(e) => {
              if ((e.target as HTMLElement).dataset.letter) navigation.onKeyDown(e);
            }}
          >
            {/* Folder changes replace a whole page of mail. Only additions and
                removals inside the current folder should animate row heights. */}
            <div className="mail-collection" key={folder}>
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
              <div className="mail-empty">
                <MailOpen size={24} />
                <p role="status">{query ? 'No results' : unread ? 'No unread messages' : 'No messages in ' + folder}</p>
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
              </div>
            )}
          </div>
        </div>
        <div className="mail-detail" data-active={reading}>
          <AnimatePresence initial={false}>
            {content && (
              <MailTransition key={draft?.id ?? 'reader'} part={device} transition={travel}>
                {content}
              </MailTransition>
            )}
          </AnimatePresence>
          {!singlePane && !reading && (
            <div className="mail-empty">
              <p>{rows.length ? 'Open a draft to continue writing.' : 'Choose a message to read.'}</p>
            </div>
          )}
        </div>
      </div>
      <div className="j-reveal mail-notice" data-open={!!notice} aria-hidden={!notice} inert={!notice}>
        <div>
          <div>
            <span>{notice ? notices[notice.kind] : noticeText.current}</span>
            <Button className="mail-undo" variant="ghost" size="sm" onClick={() => act({ type: 'undo' })}>
              Undo
            </Button>
            <IconButton variant="ghost" size="sm" label="Dismiss" onClick={() => act({ type: 'dismiss' })}>
              <X size={15} />
            </IconButton>
          </div>
        </div>
      </div>
    </div>
  );
}
