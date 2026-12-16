import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link, SegmentedControl } from '@tokenroll/juice';
import { findComponentEntry } from '../component-meta.ts';
import { Snippet } from '../code-highlight.tsx';
import type { StudioId } from '../playground/studio-samples.tsx';
import { componentSource } from './component-source.ts';
import { useCopyField } from './feedback.tsx';

export default function StudioPanel({ id, prompt }: { id: StudioId; prompt: string }) {
  const [framework, choose] = useState<'react' | 'vue'>('react');
  const entry = findComponentEntry(id)!;
  const vue = framework === 'vue';
  const { filename, install, example, context, supportsVue } = componentSource(entry, prompt, vue);
  const { copyButton, manualCopy } = useCopyField(context);
  return (
    <>
      <p>{entry.block.summary}</p>
      <div className="row sheet-example-actions">
        {supportsVue && (
          <SegmentedControl
            role="group"
            aria-label="Framework"
            value={framework}
            onChange={choose}
            options={[
              { value: 'react', label: 'React' },
              { value: 'vue', label: 'Vue 3' },
            ]}
          />
        )}
        {copyButton}
      </div>
      {manualCopy}
      <div className="enter" key={framework}>
        <Snippet label="Terminal" code={install} />
        <Snippet label={filename} code={example} />
      </div>
      <Link className="inline-link" href={'#/components/' + id + (vue ? '?framework=vue' : '')}>
        Open component and agent actions <ArrowUpRight size={15} />
      </Link>
    </>
  );
}
