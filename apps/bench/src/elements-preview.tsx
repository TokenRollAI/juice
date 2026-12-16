import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Badge, Button, Checkbox, IconButton, Progress, RollingNumber, SegmentedControl, Switch, Tabs, TextField,
} from '@tokenroll/juice';
import {
  ArrowDownToLine, Bookmark, BookOpen, Check, Folder, Images, Minus, Pause, Play, Plus, RotateCcw,
} from 'lucide-react';
import './elements-preview.css';

type Language = 'en' | 'zh';
type Copy = (en: string, zh: string) => string;
type Settings = { name: string; edits: boolean };
type Phase = 'idle' | 'preparing' | 'running' | 'paused' | 'interrupted' | 'finishing' | 'ready';
type Job = { phase: Phase; count: number };
const idle: Job = { phase: 'idle', count: 0 };

function Heading({ icon, title, detail, children }: {
  icon: ReactNode; title: string; detail: string; children?: ReactNode;
}) {
  return (
    <div className="element-heading">
      <span className="element-icon" aria-hidden="true">{icon}</span>
      <div><strong>{title}</strong><span>{detail}</span></div>
      {children}
    </div>
  );
}

function ExportExample({ t, settings, edit }: { t: Copy; settings: Settings; edit: () => void }) {
  const [job, setJob] = useState(idle);
  const [interrupt, setInterrupt] = useState(false);
  const { phase, count } = job;
  const total = settings.edits ? 1280 : 1024;
  const preparing = phase === 'preparing';
  const finishing = phase === 'finishing';
  const ready = phase === 'ready';
  const failed = phase === 'interrupted';
  const paused = phase === 'paused';
  const running = phase === 'running';
  const busy = preparing || finishing;
  const progress = Math.floor(100 * count / total);
  const title = {
    idle: t('Ready', '就绪'), preparing: t('Preparing', '准备中'), running: t('Exporting', '导出中'),
    paused: t('Paused', '已暂停'), interrupted: t('Interrupted', '已中断'),
    finishing: t('Verifying', '校验中'), ready: t('Complete', '已完成'),
  }[phase];

  // Only this example simulates a job. Keep a single outstanding tick so a
  // pause, cancellation or reset cannot leave a delayed success behind.
  useEffect(() => {
    if (!busy && !running) return;
    const timer = window.setTimeout(() => {
      if (preparing) setJob({ phase: 'running', count: 0 });
      else if (finishing) setJob({ phase: 'ready', count: total });
      else {
        const next = Math.min(count + total / 64, total);
        if (interrupt && next >= total / 2) {
          setInterrupt(false);
          setJob({ phase: 'interrupted', count: next });
        } else setJob({ phase: next === total ? 'finishing' : 'running', count: next });
      }
    }, busy ? 950 : 100);
    return () => clearTimeout(timer);
  }, [busy, running, preparing, finishing, count, interrupt, total]);

  const label = running ? t('Pause', '暂停') : paused ? t('Resume', '继续导出') : failed ? t('Retry', '重试')
    : ready ? t('Export again', '重新导出') : finishing ? t('Verifying', '正在校验')
    : preparing ? t('Preparing', '正在准备') : t('Start export', '开始导出');
  function act() {
    if (running) setJob({ phase: 'paused', count });
    else if (failed || paused) setJob({ phase: 'running', count });
    else if (!busy) setJob({ phase: 'preparing', count: 0 });
  }
  return (
    <>
      <Heading icon={<Images size={21} />} title={t('Export album', '导出相册')} detail={settings.name + '.zip'}>
        <span role="status" aria-atomic="true">
          <Badge tone={ready ? 'ok' : failed ? 'danger' : 'neutral'}><span className="element-change" key={title}>{title}</span></Badge>
        </span>
      </Heading>
      <div className="element-measure">
        <div className="element-readout">
          <span className="element-count">
            {preparing ? t('Counting photos', '正在清点照片')
              : <>{t('', '已处理 ')}{count.toLocaleString('en-US')} / {total.toLocaleString('en-US')}{t(' photos', ' 张')}</>}
          </span>
          <span className="element-number" data-pending={preparing || undefined}>
            {preparing ? '–' : <RollingNumber value={progress} motion="step" />}
            {!preparing && <span className="element-unit">%</span>}
          </span>
        </div>
        <Progress compact label={t('Album export', '相册导出')} value={preparing ? null : count} max={total}
          status={failed ? 'error' : paused ? 'paused' : ready ? undefined : 'active'}
          indeterminateLabel={title} valueLabel={title + ' · ' + progress + '%'} />
      </div>
      <div className="element-actions">
        <Button size="lg" loading={busy} onClick={act}
          leftIcon={running ? <Pause size={16} /> : paused ? <Play size={16} /> :
            ready || failed ? <RotateCcw size={16} /> : <ArrowDownToLine size={17} />}>
          <span className="element-change" key={label}>{label}</span>
        </Button>
        <Button variant="secondary" size="lg" onClick={phase === 'idle' ? edit : () => setJob(idle)}>
          <span className="element-change" key={phase === 'idle' ? 'edit' : ready ? 'reset' : 'cancel'}>
            {phase === 'idle' ? t('Settings', '设置') : ready ? t('Reset', '重置') : t('Cancel', '取消')}
          </span>
        </Button>
      </div>
      <div className="element-foot">
        <span>{failed ? t('Progress saved', '进度已保留') :
          t('Simulation only', '仅模拟导出')}</span>
        <Switch checked={interrupt} onChange={setInterrupt} disabled={failed || finishing || ready}
          label={t('Interrupt once', '模拟中断')} />
      </div>
    </>
  );
}

function ButtonExample({ t }: { t: Copy }) {
  const [tone, setTone] = useState<'primary' | 'secondary' | 'signal'>('primary');
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [favorite, setFavorite] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => { setSaved(value => !value); setPending(false); }, 1250);
    return () => clearTimeout(timer);
  }, [pending]);
  return (
    <>
      <Heading icon={<BookOpen size={20} />} title={t('Reading list', '阅读清单')}
        detail={t('An introduction to light', '光线的秘密')}>
        <IconButton label={t('Favorite', '收藏')} pressed={favorite} size="md" variant="ghost"
          onClick={() => setFavorite(!favorite)}><Bookmark size={18} fill={favorite ? 'currentColor' : 'none'} /></IconButton>
      </Heading>
      <SegmentedControl aria-label={t('Button style', '按钮样式')} role="group" value={tone} onChange={setTone}
        options={[{ value: 'primary', label: t('Primary', '主要') }, { value: 'secondary', label: t('Secondary', '次要') },
          { value: 'signal', label: t('Accent', '强调') }]} />
      <Button size="lg" variant={tone} loading={pending} onClick={() => setPending(true)}>
        <span className="element-change" key={String(saved)}>
          {saved ? t('Remove from list', '从清单移除') : t('Add to list', '加入清单')}
        </span>
      </Button>
      <div className="element-foot" role="status" aria-atomic="true">
        <span className="element-change element-result" key={pending ? 'busy' : String(saved)}>
          {saved && !pending && <Check size={16} aria-hidden="true" />}
          {pending ? t('Saving changes…', '正在保存…') : saved ? t('In your reading list', '已加入阅读清单') :
            t('Not in your reading list', '尚未加入清单')}
        </span>
      </div>
    </>
  );
}

function ProgressExample({ t }: { t: Copy }) {
  const [amount, setAmount] = useState(42);
  const [mode, setMode] = useState<'known' | 'unknown' | 'error'>('known');
  const unknown = mode === 'unknown';
  const failed = mode === 'error';
  const increment = Math.min(10, 100 - amount);
  return (
    <>
      <Heading icon={<Folder size={20} />} title={t('Import files', '导入文件')} detail={t('100 items', '共 100 个文件')} />
      <Progress label={t('Import progress', '导入进度')} value={unknown ? null : amount}
        indeterminateLabel={t('Checking…', '正在检查…')} status={failed ? 'error' : undefined}
        valueLabel={failed ? t('Failed', '失败') + ' · ' + amount + '%' : undefined} />
      <SegmentedControl role="group" aria-label={t('Progress state', '进度状态')} value={mode} onChange={setMode}
        options={[{ value: 'known', label: t('Measured', '已知') }, { value: 'unknown', label: t('Unknown', '未知') },
          { value: 'error', label: t('Failed', '失败') }]} />
      <div className="element-actions">
        <Button onClick={() => { setMode('known'); if (!failed && !unknown) setAmount(amount + increment); }}
          disabled={!failed && !unknown && amount === 100}>
          {failed ? t('Retry', '重试') : unknown ? t('Show progress', '显示进度') :
            !increment ? t('Imported', '已导入') : t(`Add ${increment} files`, `增加 ${increment} 个文件`)}
        </Button>
        <Button variant="secondary" onClick={() => { setAmount(0); setMode('known'); }}>{t('Reset', '重置')}</Button>
      </div>
    </>
  );
}

function NumberExample({ t }: { t: Copy }) {
  const [count, setCount] = useState(999);
  const [motion, setMotion] = useState<'roll' | 'step'>('roll');
  return (
    <>
      <Heading icon={<Images size={21} />} title={t('Photo count', '照片数量')} detail={t('Try 999 ⇄ 1,000', '试试 999 ⇄ 1,000')}>
        <IconButton size="md" label={t('Reset count', '重置数量')} variant="ghost" onClick={() => setCount(999)}><RotateCcw size={17} /></IconButton>
      </Heading>
      <div className="element-stepper">
        <IconButton label={t('Subtract one', '减少一张')} disabled={count <= 0} size="lg" onClick={() => setCount(n => n - 1)}><Minus size={18} /></IconButton>
        <output className="element-number">
          <RollingNumber value={count} motion={motion} reserveDigits={4} />
          <span className="element-unit"> {t('photos', '张')}</span>
        </output>
        <IconButton label={t('Add one', '增加一张')} disabled={count >= 9999} size="lg" onClick={() => setCount(n => n + 1)}><Plus size={18} /></IconButton>
      </div>
      <SegmentedControl aria-label={t('Number motion', '数字动效')} role="group" value={motion} onChange={setMotion}
        options={[{ value: 'roll', label: t('Roll digits', '逐位滚动') }, { value: 'step', label: t('Step together', '整组微动') }]} />
    </>
  );
}

function SettingsExample({ t, settings, apply }: { t: Copy; settings: Settings; apply: (next: Settings) => void }) {
  const [name, setName] = useState(settings.name);
  const [edits, setEdits] = useState(settings.edits);
  const [submitted, setSubmitted] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const stem = name.trim().replace(/(?:\.zip)+$/i, '').trim();
  const error = !stem ? t('Enter an archive name.', '请填写压缩包名称。') :
    /[/\\]/.test(stem) ? t('Remove the slashes from the name.', '请移除名称中的斜杠。') : undefined;
  return (
    <form className="element-form" onSubmit={event => {
      event.preventDefault();
      if (error) { setSubmitted(true); input.current?.focus(); return; }
      setName(stem);
      setSubmitted(false);
      apply({ name: stem, edits });
    }}>
      <TextField label={t('Archive name', '压缩包名称')} value={name} onChange={setName} ref={input}
        maxLength={48} clearable clearLabel={t('Clear name', '清空名称')}
        suffix={<span className="element-unit" aria-hidden={/\.zip$/i.test(name.trim()) || undefined}>.zip</span>}
        error={submitted ? error : undefined} />
      <div className="element-option">
        <Checkbox checked={edits} onChange={setEdits} label={t('Include edited copies', '包含修图副本')} />
        <span>{t('Total', '合计')} <RollingNumber value={edits ? 1280 : 1024} motion="step" /> {t('photos', '张')}</span>
      </div>
      <Button size="lg" type="submit" leftIcon={<Check size={17} />}>{t('Set up new export', '应用并新建导出任务')}</Button>
    </form>
  );
}

export function ElementsPreview({ language = 'en' }: { language?: Language }) {
  const t: Copy = (en, zh) => language === 'zh' ? zh : en;
  const [view, setView] = useState('export');
  const [revision, setRevision] = useState(0);
  const [settings, setSettings] = useState({ name: t('Kyoto walks', '京都散步'), edits: false });
  return (
    <Tabs.Root keepMounted className="element-preview" variant="line" value={view} onValueChange={setView}>
      <Tabs.List aria-label={t('Basic elements', '基础元素')}>
        <Tabs.Trigger value="export">{t('Together', '组合')}</Tabs.Trigger>
        <Tabs.Trigger value="button">{t('Button', '按钮')}</Tabs.Trigger>
        <Tabs.Trigger value="progress">{t('Progress', '进度')}</Tabs.Trigger>
        <Tabs.Trigger value="number">{t('Number', '数字')}</Tabs.Trigger>
        <Tabs.Trigger value="form">{t('Form', '表单')}</Tabs.Trigger>
      </Tabs.List>
      <div className="element-stage">
        <div className="j-slab element-card">
          <Tabs.Panel value="export"><ExportExample key={revision} t={t} settings={settings} edit={() => setView('form')} /></Tabs.Panel>
          <Tabs.Panel value="button"><ButtonExample t={t} /></Tabs.Panel>
          <Tabs.Panel value="progress"><ProgressExample t={t} /></Tabs.Panel>
          <Tabs.Panel value="number"><NumberExample t={t} /></Tabs.Panel>
          <Tabs.Panel value="form"><SettingsExample t={t} settings={settings} apply={value => { setSettings(value); setRevision(n => n + 1); setView('export'); }} /></Tabs.Panel>
        </div>
      </div>
    </Tabs.Root>
  );
}
