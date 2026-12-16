import { useId, useRef, useState, type CSSProperties } from 'react';
import { Button, IconButton, Input, Slider, Switch, Textarea, createJuiceAccent, useJuice } from '@tokenroll/juice';
import { Check, Pipette, RotateCcw } from 'lucide-react';
import { CopyAction } from './ui/feedback.tsx';
import { accentTokens, getAccentSpec, type Accent } from './palette.ts';
import './visual-settings.css';

export type VisualSettings = {
  accent?: string;
  radius: number;
  slant: number;
  quiet: boolean;
};

export const initialSettings: VisualSettings = { radius: 20, slant: 0, quiet: false };

function variables(settings: VisualSettings, mode: 'light' | 'dark') {
  const { accent, radius, slant, quiet } = settings;
  return {
    ...(accent && createJuiceAccent(accent, mode)),
    '--juice-r-outer': radius + 'px',
    '--juice-slant': slant + 'deg',
    ...(quiet && {
      '--juice-feature': 'var(--juice-card)',
      '--juice-on-feature': 'var(--juice-ink)',
      '--juice-feature-action': 'var(--juice-control-active)',
      '--juice-feature-action-ink': 'var(--juice-on-control-active)',
    }),
  };
}

export function visualStyle(settings: VisualSettings, mode: 'light' | 'dark') {
  return variables(settings, mode) as CSSProperties;
}

function styleSheet(settings: VisualSettings, inherited: Accent) {
  const resolve = (mode: 'light' | 'dark') => ({
    ...(!settings.accent && inherited !== 'juice' && accentTokens(inherited, mode)),
    ...variables(settings, mode),
  });
  const light = resolve('light');
  const dark = resolve('dark');
  const rule = (selector: string, pairs: [string, string][]) =>
    selector + ' {\n' + pairs.map(([name, value]) => '  ' + name + ': ' + value + ';').join('\n') + '\n}';
  const scope = '.brand[data-juice-scope]';
  const changed = Object.entries(dark).filter(([name, value]) => light[name as keyof typeof light] !== value);
  return [
    '/* <section class="brand" data-juice-scope>…</section> */',
    rule(scope, Object.entries(light)),
    ...(changed.length ? [
      '@scope (.dark, [data-theme="dark"]) to ([data-theme="light"]) {',
      rule(scope, changed).replace(/^/gm, '  '),
      '}',
    ] : []),
  ].join('\n');
}

function parseHex(text: string) {
  const value = text.trim().replace(/^#/, '').toLowerCase();
  if (/^[a-f0-9]{3}$/.test(value)) return '#' + value.replace(/./g, '$&$&');
  if (/^[a-f0-9]{6}$/.test(value)) return '#' + value;
}

const swatches = [
  ['#1857c2', 'Blue', '蓝色'],
  ['#d1ef66', 'Lime', '青柠'],
  ['#ec3674', 'Berry', '莓红'],
  ['#222426', 'Charcoal', '炭黑'],
] as const;

function swatchStyle(color: string, mode: 'light' | 'dark') {
  const pair = createJuiceAccent(color, mode);
  const edge = pair['--juice-control-active'];
  // Preserve the exact sample. When the control color had to shift to be
  // visible on the card, use the adjusted color only at the perimeter.
  return {
    background: color,
    color: pair['--juice-on-signal'],
    '--swatch-edge': edge !== color ? edge : undefined,
  } as CSSProperties;
}

export function VisualEditor({ value, onChange, chinese = false, inherited = 'juice' }: {
  value: VisualSettings;
  onChange: (value: VisualSettings) => void;
  chinese?: boolean;
  inherited?: Accent;
}) {
  const { theme } = useJuice();
  const [manual, setManual] = useState(false);
  const copyTrigger = useRef<HTMLButtonElement>(null);
  const manualField = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState<string>();
  const [invalid, setInvalid] = useState(false);
  const id = useId();
  const update = (patch: Partial<VisualSettings>) => onChange({ ...value, ...patch });
  const select = (accent?: string) => {
    setDraft(undefined);
    setInvalid(false);
    update({ accent });
  };
  function commit() {
    if (draft === undefined) return;
    if (!draft.trim()) return select();
    const accent = parseHex(draft);
    if (accent) select(accent);
    else {
      setInvalid(true);
      setManual(false);
    }
  }
  function showManual() {
    if (manualField.current) {
      manualField.current.focus();
      manualField.current.select();
    } else setManual(true);
  }
  function closeManual() {
    setManual(false);
    copyTrigger.current?.focus({ preventScroll: true });
  }
  const text = (en: string, zh: string) => chinese ? zh : en;
  const css = styleSheet(value, inherited);
  const picker = value.accent ?? getAccentSpec(inherited)[theme];
  const custom = !!value.accent && !swatches.some(([color]) => color === value.accent);
  return (
    <div className="visual-custom">
      <div className="visual-palette" role="group" aria-label={text('Accent color', '品牌色')}>
        <IconButton variant="ghost" size="md" label={text('Inherit accent', '跟随主题')} title={text('Inherit accent', '跟随主题')}
          pressed={!value.accent} onClick={() => select()}>
          <span className="visual-swatch"><Check size={15} aria-hidden="true" /></span>
        </IconButton>
        {swatches.map(([color, en, zh]) => (
          <IconButton key={color} variant="ghost" size="md" label={text(en, zh)} title={text(en, zh)}
            pressed={value.accent === color} onClick={() => select(color)}>
            <span className="visual-swatch" style={swatchStyle(color, theme)}>
              <Check size={15} aria-hidden="true" />
            </span>
          </IconButton>
        ))}
        <label className="visual-picker" data-custom={custom || undefined} title={text('Custom accent', '自选颜色')}>
          <span className="visual-swatch" style={custom ? swatchStyle(picker, theme) : undefined}>
            <Pipette size={15} aria-hidden="true" />
          </span>
          <Input type="color" value={picker} aria-label={text('Custom accent', '自选颜色')}
            onChange={event => select(event.target.value)} />
        </label>
      </div>
      <Input className="visual-hex" aria-label={text('Accent hex', '品牌色 HEX')} type="text"
        spellCheck={false} autoComplete="off" placeholder="#RRGGBB"
        invalid={invalid} aria-describedby={invalid ? id + '-error' : undefined}
        value={draft ?? picker.toUpperCase()}
        onFocus={event => event.currentTarget.select()}
        onChange={event => {
          setDraft(event.target.value);
          setInvalid(false);
        }}
        onBlur={commit} onKeyDown={event => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Enter') {
            event.preventDefault();
            commit();
          } else if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            setDraft(undefined);
            setInvalid(false);
          }
        }} />
      <div className="visual-geometry">
        <Slider label={text('Radius', '圆角')} unit="px" max={30} value={value.radius}
          getValueText={radius => radius + 'px'} onChange={radius => update({ radius })} />
        <Slider label={text('Angle', '倾角')} unit="°" max={22} value={value.slant}
          getValueText={slant => slant + '°'} onChange={slant => update({ slant })} />
      </div>
      <div className="visual-options">
        <Switch label={text('Neutral card', '中性卡面')} checked={value.quiet} onChange={quiet => update({ quiet })} />
        <IconButton label={text('Reset design', '还原设计')} variant="ghost" onClick={() => {
          setDraft(undefined);
          setInvalid(false);
          onChange(initialSettings);
        }}>
          <RotateCcw size={16} />
        </IconButton>
        <CopyAction text={css} buttonRef={copyTrigger} className="secondary" label={text('Copy CSS', '复制 CSS')}
          disabled={invalid} successLabel={text('Copied', '已复制')} failureLabel={text('Copy failed', '复制失败')}
          onDenied={showManual} onCopied={manual ? closeManual : undefined} />
      </div>
      {invalid && <span role="alert" id={id + '-error'} className="visual-hex-error">
        {text('Enter 3 or 6 hex digits, such as #1857C2. Esc restores the previous color.', '请输入 3 位或 6 位十六进制颜色，如 #1857C2。按 Esc 还原。')}
      </span>}
      {manual && !invalid && <div className="visual-manual">
        <Textarea
          label={text('Clipboard unavailable. Select and copy the CSS below.', '剪贴板不可用。请直接复制下方 CSS。')}
          ref={manualField}
          readOnly autoFocus rows={6} value={css}
          onFocus={event => event.currentTarget.select()}
          onKeyDown={event => {
            if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
            event.preventDefault();
            event.stopPropagation();
            closeManual();
          }}
        />
        <Button variant="ghost" size="sm" onClick={closeManual}>{text('Close', '关闭')}</Button>
      </div>}
    </div>
  );
}
