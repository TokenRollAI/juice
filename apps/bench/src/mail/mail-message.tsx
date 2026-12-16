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
import {
  Alert,
  Avatar,
  Button,
  Collapsible,
  Dialog,
  Form,
  IconButton,
  ScrollArea,
  Surface,
  Textarea,
  TextField,
  Toolbar,
} from '@tokenroll/juice';
import { JuiceSwap } from '@tokenroll/juice/motion';
import { notices, owner, people, type Letter, type MailAction, type Mailbox } from './mailbox.ts';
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
        <Button variant="ghost" className="mail-proof" aria-label="Enlarge cover photo">
          <img src={cover} width="1200" height="585" alt={alt} />
          <ZoomIn aria-hidden="true" size={18} />
        </Button>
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
}: MessageProps & {
  singlePane: boolean;
  previous?: () => void;
  next?: () => void;
  reply: () => void;
  replies: Letter[];
}) {
  const own = item.author === owner;
  const [name] = people[item.author]!;
  const subjectId = useId();
  const restore = item.folder === 'Archive';
  const archiveLabel = restore ? 'Move to inbox' : 'Archive message';
  const markLabel = item.unread ? 'Mark as read' : 'Mark as unread';
  const starLabel = item.starred ? 'Remove star' : 'Star message';
  return (
    <Surface as="article" variant="flat" padding="none" className="mail-reader" aria-labelledby={subjectId}>
      <Toolbar label="Message actions" className="mail-toolbar">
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
          <Star size={16} strokeWidth={1.8} />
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
      </Toolbar>
      <ScrollArea
        key={item.id}
        label="Message body"
        className="mail-body"
        tabStop="overflow"
        viewportProps={{ className: 'mail-letter' }}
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
      </ScrollArea>
      <div className="mail-reply-line">
        <Button className="mail-reply" variant="signal" leftIcon={<Reply size={16} />} onClick={reply}>
          Reply
        </Button>
      </div>
    </Surface>
  );
}

export function MailEditor({ item, dispatch, back }: MessageProps) {
  const [invalid, setInvalid] = useState<'to' | 'subject' | 'body'>();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = event.currentTarget.querySelector<HTMLInputElement>('[name="to"]')!;
    const missing = !address.validity.valid
      ? 'to'
      : !item.subject.trim()
        ? 'subject'
        : !item.body.trim()
          ? 'body'
          : undefined;
    setInvalid(missing);
    if (missing) return;
    dispatch({ type: 'send', id: item.id });
  }
  const change = (field: 'to' | 'subject' | 'body') => (value: string) => {
    if (field === invalid) setInvalid(undefined);
    dispatch({ type: 'edit', id: item.id, patch: { [field]: value } });
  };
  return (
    <Form
      className="mail-editor"
      aria-label={item.replyTo ? 'Reply' : 'New message'}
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
      <Toolbar label="Draft actions" className="mail-toolbar">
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
      </Toolbar>
      <ScrollArea className="mail-body" label="Draft fields" viewportProps={{ className: 'mail-fields', tabIndex: -1 }}>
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
      </ScrollArea>
      <div className="mail-send">
        <span>Demo only. No email leaves this page.</span>
        <Button variant="signal" type="submit" leftIcon={<Send size={15} />}>
          Send
        </Button>
      </div>
    </Form>
  );
}

export function MailNotice({ notice, dispatch }: { notice: Mailbox['notice']; dispatch: Dispatch<MailAction> }) {
  // Preserve the last message while the inline alert closes. The shared
  // status region announces the change only once for both device previews.
  const previous = useRef('');
  const message = notice ? notices[notice.kind] : previous.current;
  useLayoutEffect(() => { previous.current = message; }, [message]);
  return (
    <Collapsible.Root open={!!notice} className="mail-notice">
      <Collapsible.Content>
        <Alert role="group" aria-label="Mail update">
          <span>{message}</span>
          <Button className="mail-undo" variant="ghost" size="sm" onClick={() => dispatch({ type: 'undo' })}>
            Undo
          </Button>
          <IconButton variant="ghost" size="sm" label="Dismiss" onClick={() => dispatch({ type: 'dismiss' })}>
            <X size={15} />
          </IconButton>
        </Alert>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}
