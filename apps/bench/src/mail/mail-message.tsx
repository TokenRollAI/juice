import { useId, useLayoutEffect, useRef, useState, type Dispatch, type FormEvent } from 'react';
import {
  Archive,
  ArchiveRestore,
  ChevronLeft,
  ChevronRight,
  Mail,
  MailOpen,
  Reply,
  Send,
  Star,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import { m } from 'motion/react';
import {
  Avatar,
  Button,
  Dialog,
  IconButton,
  Textarea,
  TextField,
  useJuiceMotion,
  type JuiceSpring,
} from '@tokenroll/juice';
import { JuiceSwap } from '@tokenroll/juice/motion';
import { owner, people, type Letter, type MailAction } from './mailbox.ts';
import cover from './images/sicily.webp';

const portraits = import.meta.glob<string>('./images/[0-8].webp', { eager: true, import: 'default' });

export function Portrait({ person, size }: { person: number; size: number }) {
  return (
    <Avatar.Root size={size} aria-hidden="true">
      <Avatar.Image src={portraits['./images/' + person + '.webp']} alt="" draggable={false} />
      <Avatar.Fallback>
        {people[person]![0].split(' ')
          .map((part) => part[0])
          .join('')}
      </Avatar.Fallback>
    </Avatar.Root>
  );
}

function CoverProof() {
  const alt = 'Orange striped parasol above the turquoise water in Sicily';
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button type="button" className="mail-proof" aria-label="Enlarge cover photo">
          <img src={cover} width="1200" height="585" alt={alt} />
          <ZoomIn aria-hidden="true" size={18} />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content className="mail-proof-detail">
          <div className="mail-line">
            <Dialog.Title>A week in Sicily</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton label="Close photo" variant="ghost">
                <X size={18} />
              </IconButton>
            </Dialog.Close>
          </div>
          <img src={cover} width="1200" height="585" alt={alt} />
          <Dialog.Description>Cover proof by Yuna Ito</Dialog.Description>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type MessageProps = { item: Letter; dispatch: Dispatch<MailAction>; back: () => void };

export function MailReader({
  item,
  dispatch,
  back,
  singlePane,
  previous,
  next,
  reply,
  replies,
  spring,
}: MessageProps & {
  singlePane: boolean;
  previous?: () => void;
  next?: () => void;
  reply: () => void;
  replies: Letter[];
  spring: JuiceSpring;
}) {
  const motion = useJuiceMotion();
  const own = item.author === owner;
  const [name] = people[item.author]!;
  const subjectId = useId();
  const restore = item.folder === 'Archive';
  const letter = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);
  useLayoutEffect(() => {
    const element = letter.current!;
    const measure = () => setScrollable(element.scrollHeight > element.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    return () => observer.disconnect();
  }, [item.id, replies.length]);
  const archiveLabel = restore ? 'Move to inbox' : 'Archive message';
  const markLabel = item.unread ? 'Mark as read' : 'Mark as unread';
  const starLabel = item.starred ? 'Remove star' : 'Star message';
  return (
    <article className="mail-reader" aria-labelledby={subjectId}>
      <div className="mail-toolbar">
        {singlePane && (
          <IconButton className="mail-back" variant="ghost" label="Back to list" onClick={back}>
            <ChevronLeft size={20} />
          </IconButton>
        )}
        {!own && (
          <>
            <IconButton
              variant="ghost"
              label={archiveLabel}
              title={archiveLabel}
              onClick={() => dispatch({ type: 'archive', id: item.id })}
            >
              <JuiceSwap state={item.folder}>
                {restore ? <ArchiveRestore size={17} /> : <Archive size={17} />}
              </JuiceSwap>
            </IconButton>
            <IconButton
              variant="ghost"
              label={markLabel}
              title={markLabel}
              onClick={() => dispatch({ type: 'mark', id: item.id })}
            >
              <JuiceSwap state={String(item.unread)}>
                {item.unread ? <MailOpen size={17} /> : <Mail size={17} />}
              </JuiceSwap>
            </IconButton>
          </>
        )}
        <IconButton
          variant="ghost"
          className="mail-star"
          label={starLabel}
          pressed={!!item.starred}
          title={starLabel}
          onClick={() => dispatch({ type: 'star', id: item.id })}
        >
          <m.span
            initial={false}
            animate={item.starred && motion.active ? { rotate: 72, scale: 1.1 } : { rotate: 0, scale: 1 }}
            transition={motion.spring(spring)}
          >
            <Star size={18} />
          </m.span>
        </IconButton>
        {!singlePane && (
          <>
            <IconButton
              className="mail-prev"
              variant="ghost"
              label="Previous message"
              title="Previous message"
              aria-disabled={!previous}
              onClick={previous}
            >
              <ChevronLeft size={18} />
            </IconButton>
            <IconButton variant="ghost" label="Next message" title="Next message" aria-disabled={!next} onClick={next}>
              <ChevronRight size={18} />
            </IconButton>
          </>
        )}
      </div>
      <div
        key={item.id}
        className="mail-letter mail-scroll"
        ref={letter}
        role="group"
        aria-label="Message body"
        tabIndex={scrollable ? 0 : undefined}
      >
        <h3 dir="auto" id={subjectId}>
          {item.subject}
        </h3>
        <div className="mail-byline" dir="ltr">
          <Portrait person={item.author} size={36} />
          <div>
            <strong>{own ? 'Me' : name}</strong>
            <span>to {own ? item.to : 'me'}</span>
          </div>
          <span>{item.time.includes(':') ? item.time + ' AM' : item.time}</span>
        </div>
        {!own && <p>Hi Alex,</p>}
        <p dir="auto">{item.body}</p>
        {item.id === 'sicily' && <CoverProof />}
        {!own && <p>{name.split(' ')[0]}</p>}
        {replies.map((message) => (
          <div className="mail-response" key={message.id}>
            <strong>Me</strong>
            <p dir="auto">{message.body}</p>
          </div>
        ))}
      </div>
      <div className="mail-reply-line">
        <Button className="mail-reply" variant="signal" leftIcon={<Reply size={16} />} onClick={reply}>
          Reply
        </Button>
      </div>
    </article>
  );
}

export function MailEditor({ item, dispatch, back }: MessageProps) {
  const [invalid, setInvalid] = useState<'to' | 'subject' | 'body'>();
  const form = useRef<HTMLFormElement>(null);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = form.current!.querySelector<HTMLInputElement>('[name="to"]')!;
    const missing = !address.validity.valid
      ? 'to'
      : !item.subject.trim()
        ? 'subject'
        : !item.body.trim()
          ? 'body'
          : undefined;
    setInvalid(missing);
    if (missing) {
      form.current!.querySelector<HTMLElement>('[name="' + missing + '"]')!.focus();
      return;
    }
    dispatch({ type: 'send', id: item.id });
  }
  const change = (field: 'to' | 'subject' | 'body') => (value: string) => {
    if (field === invalid) setInvalid(undefined);
    dispatch({ type: 'edit', id: item.id, patch: { [field]: value } });
  };
  return (
    <form
      className="mail-editor"
      aria-label={item.replyTo ? 'Reply' : 'New message'}
      noValidate
      ref={form}
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229) return;
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          if (!e.repeat) e.currentTarget.requestSubmit();
        } else if (e.target instanceof HTMLInputElement) {
          e.preventDefault();
          const next = e.target.name === 'to' ? 'subject' : 'body';
          if (!e.repeat) e.currentTarget.querySelector<HTMLElement>('[name="' + next + '"]')?.focus();
        }
      }}
    >
      <div className="mail-toolbar">
        <IconButton label="Close and keep draft" title="Close and keep draft" variant="ghost" onClick={back}>
          <ChevronLeft size={19} />
        </IconButton>
        <h3>{item.replyTo ? 'Reply' : 'New message'}</h3>
        <IconButton
          label="Discard draft"
          title="Discard draft"
          variant="ghost"
          onClick={() => dispatch({ type: 'discard', id: item.id })}
        >
          <Trash2 size={17} />
        </IconButton>
      </div>
      <div className="mail-fields mail-scroll">
        <TextField
          label="To"
          name="to"
          type="email"
          placeholder="name@example.com"
          autoComplete="off"
          required
          value={item.to}
          onChange={change('to')}
          error={invalid === 'to' ? 'Enter an email address.' : undefined}
        />
        <TextField
          label="Subject"
          name="subject"
          dir="auto"
          required
          value={item.subject}
          onChange={change('subject')}
          error={invalid === 'subject' ? 'Add a subject.' : undefined}
        />
        <Textarea
          label="Message"
          name="body"
          dir="auto"
          required
          rows={5}
          value={item.body}
          onChange={change('body')}
          error={invalid === 'body' ? 'Write a message.' : undefined}
          placeholder={item.replyTo ? 'Write your reply…' : 'Write a message…'}
        />
      </div>
      <div className="mail-send">
        <span>Demo only. No email leaves this page.</span>
        <Button variant="signal" type="submit" leftIcon={<Send size={15} />}>
          Send
        </Button>
      </div>
    </form>
  );
}
