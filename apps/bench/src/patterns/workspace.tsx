'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { BookmarkPlus, ChartNoAxesCombined, Check, ChevronDown, RotateCcw, X } from 'lucide-react';
import {
  Button,
  IconButton,
  MetricCard,
  SegmentedControl,
  TrendChart,
  useIsomorphicLayoutEffect,
  useJuiceAgentNode,
  useJuiceMotion,
} from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';
import {
  createWorkspace,
  difference,
  focusArticle,
  labels,
  moveMetric,
  number,
  periods,
  trackTable,
  units,
  type WorkspaceSession,
} from './workspace-model.ts';

export default function Analytics({ session }: { session?: WorkspaceSession } = {}) {
  const model = useMemo(() => session ?? createWorkspace(), [session]);
  useEffect(() => (session ? undefined : model.dispose), [model, session]);
  const [peek, setPeek] = useState<string | null>(null);
  const prefix = useId();
  const { active } = useJuiceMotion();
  const root = useRef<HTMLElement>(null);
  useIsomorphicLayoutEffect(() => trackTable(root.current!, model.tablePosition), [model]);
  const subscribe = useCallback(
    (notify: () => void) =>
      model.subscribe(() => {
        setPeek(null);
        notify();
      }),
    [model],
  );
  const { state, result, snapshot } = useSyncExternalStore(subscribe, model.read, model.read);
  const { actions } = model;
  const { metric, compare, selection, period, reviews } = state;
  const chart = useMemo(() => result.chart(peek), [result, peek]);
  useJuiceAgentNode('pattern-workspace', 'Analytics', snapshot, actions);

  function revisit(id: string) {
    const origin = document.activeElement;
    actions.revisit(id);
    requestAnimationFrame(() => {
      if (document.activeElement === origin || document.activeElement === document.body)
        focusArticle(root.current, model, id);
    });
  }

  return (
    <section
      ref={root}
      className="j-pattern-surface j-workspace-demo"
      aria-label="Article performance"
      data-animate={active ? undefined : 'off'}
    >
      <header className="j-workspace-header">
        <h2>Article performance</h2>
        <div className="j-workspace-controls">
          <Button variant="secondary" size="sm" pressed={compare} onClick={() => actions.setCompare(!compare)}>
            <ChartNoAxesCombined size={16} aria-hidden="true" />
            Compare
          </Button>
          <SegmentedControl
            options={periods}
            aria-label="Report period"
            role="group"
            spring="bouncy"
            value={period === 7 ? '7' : '28'}
            onChange={(next) => actions.setPeriod(Number(next))}
          />
        </div>
        <p aria-live="polite" aria-atomic="true">
          {result.subtitle}
        </p>
      </header>

      <div
        className="j-workspace-cards"
        role="group"
        aria-label="Metric"
        onKeyDown={(e) => moveMetric(e.currentTarget, e.nativeEvent)}
      >
        {result.cards.map((card) => (
          <MetricCard
            key={card.key}
            label={labels[card.key]}
            value={card.value}
            previous={compare ? card.previous : undefined}
            comparisonLabel={result.baseline}
            trend={card.spark}
            selected={metric === card.key}
            onSelectedChange={() => actions.setMetric(card.key)}
          />
        ))}
      </div>

      <TrendChart
        label={labels[metric]}
        data={chart.points}
        compare={compare}
        highlightLabel={chart.highlight}
        comparisonLabel={period === 7 ? 'Last week' : 'Prior 28 days'}
        selection={selection}
        onSelectionChange={(range) => (range ? actions.selectRange(range) : actions.clearSelection())}
        view={state.view}
        onViewChange={actions.setView}
      />

      <section className="j-workspace-ranking" aria-label="Top articles">
        <header>
          <h3>Top articles</h3>
          <span aria-live="polite" aria-atomic="true">
            {units(result.total, metric)}
            {compare && (
              <small>
                {' '}
                · {difference(result.total, result.previous)} vs {number(result.previous)}
              </small>
            )}
          </span>
        </header>
        {!result.ranking.length && (
          <p className="j-workspace-prior-only">
            No {metric} for {result.caption}.
          </p>
        )}
        <ol>
          {result.ranking.map((item, i) => {
            const open = item.id === state.article;
            const detailId = prefix + '-' + item.id;
            return (
              <li
                key={item.id}
                onKeyDown={(event) => {
                  if (!open || event.key !== 'Escape' || event.defaultPrevented) return;
                  event.preventDefault();
                  event.stopPropagation();
                  focusArticle(root.current, model, item.id);
                  actions.openArticle(null);
                }}
              >
                <Button
                  variant="ghost"
                  className="j-workspace-article"
                  aria-expanded={open}
                  aria-controls={detailId}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse' && !state.article) setPeek(item.id);
                  }}
                  onPointerLeave={() => setPeek(null)}
                  onFocus={(e) => {
                    if (!state.article && e.currentTarget.matches(':focus-visible')) setPeek(item.id);
                  }}
                  onBlur={() => setPeek(null)}
                  onClick={() => actions.openArticle(open ? null : item.id)}
                >
                  <span className="j-workspace-rank" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="j-workspace-name">{item.title}</span>
                  <span className="j-workspace-meter" aria-hidden="true">
                    <i style={{ width: item.share + '%' }} />
                  </span>
                  <span className="j-workspace-share">{item.share}%</span>
                  <span className="j-workspace-count">
                    <strong>{number(item.value)}</strong>
                    {compare && <small>vs {number(item.previous)}</small>}
                  </span>
                  <ChevronDown className="j-reveal-arrow" size={16} aria-hidden="true" />
                </Button>
                <div
                  id={detailId}
                  className="j-reveal"
                  data-open={open}
                  aria-hidden={!open}
                  ref={(panel) => {
                    // The DOM property works in copied examples on React 18 and 19.
                    if (!panel) return;
                    if (!open && panel.contains(panel.ownerDocument.activeElement))
                      focusArticle(root.current, model, item.id);
                    panel.inert = !open;
                  }}
                >
                  <div>
                    <div className={open ? 'j-workspace-panel j-workspace-detail' : 'j-workspace-panel'}>
                      <span>
                        {item.share}% of {units(result.total, metric)}
                        {compare && ' · ' + difference(item.value, item.previous) + ' vs ' + result.baseline}
                      </span>
                      <Button
                        size="sm"
                        variant="secondary"
                        aria-disabled={result.saved}
                        tabIndex={open ? undefined : -1}
                        onClick={() => open && (result.review ? revisit(item.id) : actions.addReview())}
                      >
                        {result.saved ? (
                          <Check size={15} aria-hidden="true" />
                        ) : result.review ? (
                          <RotateCcw size={15} aria-hidden="true" />
                        ) : (
                          <BookmarkPlus size={15} aria-hidden="true" />
                        )}
                        {result.reviewLabel}
                      </Button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        {compare &&
          result.priorOnly.map((item) => (
            <p key={item.id} className="j-workspace-prior-only">
              {item.title} · {units(item.previous, metric)} on {result.baseline}, none on {result.caption}.
            </p>
          ))}
      </section>

      {reviews.length > 0 && (
        <section className="j-workspace-queue" aria-label="Review queue">
          <h3>Review queue</h3>
          {reviews.map((review) => (
            <div key={review.id}>
              <Button variant="ghost" className="j-workspace-revisit" onClick={() => revisit(review.id)}>
                <RotateCcw aria-hidden="true" size={15} />
                <span>
                  {review.title}
                  <small>{review.detail}</small>
                </span>
              </Button>
              <IconButton
                variant="ghost"
                label={'Remove from review queue: ' + review.title}
                onClick={() => {
                  focusArticle(root.current, model, review.id);
                  actions.removeReview(review.id);
                }}
              >
                <X size={16} />
              </IconButton>
            </div>
          ))}
        </section>
      )}
    </section>
  );
}
