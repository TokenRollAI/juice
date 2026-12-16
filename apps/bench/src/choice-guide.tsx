import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Callout, Link, SegmentedControl } from '@tokenroll/juice';
import { findComponentEntry } from './component-meta.ts';
import { patterns } from './pattern-data.ts';

type Task = {
  title: string;
  text: string;
  examples: string[];
  reference?: [string, string];
};

const tasks: Record<string, Task[]> = {
  Website: [
    {
      title: 'Find a destination',
      text: 'Expose the few main destinations in the header. Mark the current page, keep a way back through breadcrumbs, and put secondary paths in the footer. A menu on a small screen should return focus to its trigger.',
      examples: ['site-header', 'nav-pagination', 'site-footer'],
    },
    {
      title: 'Read a long article',
      text: 'Use headings that describe the sections. For three or more sections, offer matching links to jump through the page. Retain the current paragraph when the reader enlarges the text.',
      examples: ['reading', 'accordion-kit', 'scroll-area-kit'],
      reference: [
        'USWDS guidance on in-page navigation',
        'https://designsystem.digital.gov/components/in-page-navigation/',
      ],
    },
    {
      title: 'Complete a form',
      text: 'Keep labels visible after typing. Validate on submission, point to the affected fields and keep the answers on failure. Split the form into steps only when each step has a clear purpose.',
      examples: ['settings', 'fieldset-form-kit', 'step-wizard'],
      reference: ['GOV.UK error summaries', 'https://design-system.service.gov.uk/components/error-summary/'],
    },
    {
      title: 'Acknowledge an action',
      text: 'Let people see the press, then show the result. Keep the button in place while its label changes. A reaction should be reversible and a download should become available only when the file is ready.',
      examples: ['button-kit', 'delight', 'reaction-bar', 'progress-button'],
    },
  ],
  App: [
    {
      title: 'Navigate a workspace',
      text: 'Use a sidebar for persistent sections and tabs for related views of one resource. Keep the selected item, search and scroll position when returning from a detail view.',
      examples: ['app-sidebar', 'tabs-morph', 'command-palette'],
    },
    {
      title: 'Find and change records',
      text: 'Start with a native table. Label sortable headers and state the active sort. Tell people how many items a bulk action affects. Limit selection to visible records and offer undo after archiving.',
      examples: ['library', 'filter-bar', 'selection-toolbar'],
      reference: ['Carbon data table patterns', 'https://carbondesignsystem.com/components/data-table/usage/'],
    },
    {
      title: 'Save work and recover',
      text: 'Keep the draft editable after a failed save. Distinguish an empty workspace from a filter with no matches. Offer the relevant next action, such as clearing a filter or retrying the save.',
      examples: ['settings', 'empty-state-card', 'alert-progress', 'toast-stack'],
      reference: [
        'W3C guidance on visible focus',
        'https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html',
      ],
    },
    {
      title: 'Catch up on activity',
      text: 'Keep the unread count visible when sound is off. Make the difference between a new arrival and an older item clear. Undo a bulk update without overwriting later arrivals.',
      examples: ['inbox', 'notification-bell', 'notification-badge', 'swipe-card'],
    },
    {
      title: 'Investigate a change',
      text: 'Use the same data for the total, the chart and the related records. Let readers select a range, inspect a day with the keyboard, and switch to a table for exact values.',
      examples: ['workspace', 'trend-chart', 'metric-card'],
    },
    {
      title: 'Choose the right gesture',
      text: 'A tap can open a small menu. A swipe can reveal more actions. Give both a keyboard path, let people abandon a hold, and allow precise entry alongside a wheel.',
      examples: ['quick-actions', 'swipe-card', 'hold-to-confirm', 'duration-picker'],
    },
  ],
  'AI assistant': [
    {
      title: 'Ask and inspect',
      text: 'Keep the prompt editable. Show which model and context are in use and distinguish a quoted source from the generated answer. Let readers inspect the source in place.',
      examples: ['composer', 'context-budget-meter', 'grounded-answer'],
    },
    {
      title: 'Follow a long task',
      text: 'Separate completed steps from the current step. Show enough progress to decide whether to wait. If an attempt fails, explain which changes remain and where a retry will resume.',
      examples: ['agent', 'run-timeline', 'run-checkpoint', 'rate-limit-banner'],
    },
    {
      title: 'Read while the answer arrives',
      text: 'Append incoming words without replaying the paragraph. If someone scrolls back or selects a sentence, keep that passage in place. Give them a way to continue from the interruption.',
      examples: ['streaming-text', 'briefing', 'agent-run'],
    },
    {
      title: 'Control what changes',
      text: 'Show the original and the proposed result together. Keep each change selectable and make the scope of the final action explicit. Applying a draft and publishing it are separate decisions.',
      examples: ['review', 'code-diff-reveal', 'tool-approval-gate'],
      reference: ['GOV.UK check answers pattern', 'https://design-system.service.gov.uk/patterns/check-answers/'],
    },
  ],
};

function example(id: string) {
  const pattern = patterns.find((item) => item.id === id);
  if (pattern) return { title: pattern.title, href: '#/patterns/' + id };
  const entry = findComponentEntry(id)!;
  return { title: entry.title, href: '#/components/' + entry.block.id };
}

export function ChoiceGuide() {
  const [product, select] = useState('Website');
  return (
    <>
      <SegmentedControl
        className="product-switch"
        role="group"
        value={product}
        onChange={select}
        aria-label="Product type"
        options={Object.keys(tasks).map((value) => ({ value, label: value }))}
      />
      <div key={product} className="product-tasks enter">
        {tasks[product]!.map((task) => (
          <section key={task.title}>
            <h2 className="site-doc-h2">{task.title}</h2>
            <p className="site-doc-p">{task.text}</p>
            <div className="product-examples">
              {task.examples.map(example).map(({ title, href }) => (
                <Link variant="quiet" className="product-link" key={href} href={href}>
                  {title}
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              ))}
            </div>
            {task.reference && (
              <Link className="product-reference" href={task.reference[1]} target="_blank" rel="noreferrer">
                {task.reference[0]}
              </Link>
            )}
          </section>
        ))}
      </div>
      <Callout>
        Try the same task with a keyboard, at a narrow width and with reduced motion. Check success, no results, invalid
        input and a failed request.
      </Callout>
      <h2 className="site-doc-h2">Make the same task available to an agent</h2>
      <p className="site-doc-p">
        Keep the{' '}
        <Link href="https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html">
          visible label in the accessible name
        </Link>
        . For example, a button that says “Archive” should be discoverable by its role and that name. Use a stable
        record ID across sorts. Keep the private draft out of the shared state.
      </p>
      <p className="site-doc-p">
        In <Link href="#/patterns/library">Content library</Link>, open Agent and run the steps. After archiving two drafts
        the preview shows no matches and offers Undo. The agent checks the visible IDs, the remaining count and whether
        undo is available. See <Link href="#/docs/agent-bridge-joplo">Agent Bridge</Link> for the code.
      </p>
    </>
  );
}
