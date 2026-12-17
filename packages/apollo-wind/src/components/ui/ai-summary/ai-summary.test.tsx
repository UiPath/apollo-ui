import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { createElement, createRef, Fragment, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AiSummary, type AiSummaryItem, DEFAULT_AI_SUMMARY_LABELS as S } from './index';

const ITEMS: AiSummaryItem[] = [
  {
    id: 'a',
    severity: 'warning',
    title: 'Exception request open',
    steps: ['Open the task.', 'Approve it.'],
  },
  { id: 'b', severity: 'error', title: 'SLA breached' },
];

const dismissAll = () => {
  for (const item of ITEMS) {
    fireEvent.click(screen.getByRole('button', { name: S.dismiss(item.title) }));
  }
};

describe('AiSummary', () => {
  it('shows a busy skeleton and no content while generating', () => {
    render(<AiSummary status="generating" headline="Hidden headline" />);

    expect(screen.getByRole('region', { name: S.title })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent(S.generating);
    expect(screen.getAllByText(S.generating)).toHaveLength(2);
    expect(screen.queryByText('Hidden headline')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: S.title })).not.toContainElement(
      screen.getByRole('status')
    );
  });

  it('announces the severity before each item title', () => {
    render(<AiSummary status="ready" attentionItems={ITEMS} />);

    expect(
      screen.getByRole('heading', { name: `${S.severity.warning}: Exception request open` })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: `${S.severity.error}: SLA breached` })
    ).toBeInTheDocument();
  });

  it('restores the dismissed items on Check again and reports it', () => {
    const onCheckAgain = vi.fn();
    render(
      <AiSummary
        status="ready"
        attentionItems={ITEMS}
        dismissible
        onDismiss={vi.fn()}
        onCheckAgain={onCheckAgain}
      />
    );

    dismissAll();
    expect(screen.getByRole('button', { name: S.checkAgain })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: S.checkAgain }));

    expect(onCheckAgain).toHaveBeenCalledOnce();
    expect(screen.getByRole('heading', { name: /SLA breached/ })).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: S.needsAttention }));
  });

  it('offers no Check again when the host owns dismissals and gives no handler', () => {
    render(<AiSummary status="ready" attentionItems={ITEMS} dismissedIds={['a', 'b']} />);

    expect(screen.getByRole('heading', { name: S.needsAttention })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: S.checkAgain })).not.toBeInTheDocument();
  });

  it('hides dismiss buttons unless dismissible', () => {
    render(<AiSummary status="ready" attentionItems={ITEMS} />);

    expect(screen.queryByRole('button', { name: /^Dismiss/ })).not.toBeInTheDocument();
  });

  it('folds to the badge and reports the change', () => {
    const onOpenChange = vi.fn();
    render(<AiSummary status="ready" headline="Headline" onOpenChange={onOpenChange} />);

    fireEvent.click(screen.getByRole('button', { name: S.collapseLabel }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByText('Headline')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: S.title })).toHaveAttribute('aria-expanded', 'false');
  });

  // The control that had focus unmounts, so without a handoff focus would fall to the page.
  it('keeps keyboard focus on the toggle as it collapses and expands', () => {
    render(<AiSummary status="ready" headline="Headline" />);

    fireEvent.click(screen.getByRole('button', { name: S.collapseLabel }));
    const badge = screen.getByRole('button', { name: S.title });
    expect(document.activeElement).toBe(badge);

    fireEvent.click(badge);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: S.collapseLabel }));
  });

  it('moves focus to the attention heading when an item is dismissed', () => {
    render(<AiSummary status="ready" attentionItems={ITEMS} dismissible onDismiss={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: S.dismiss('Exception request open') }));

    expect(document.activeElement).toBe(screen.getByRole('heading', { name: S.needsAttention }));
  });

  it('renders a ready summary with nothing in it as empty', () => {
    render(<AiSummary status="ready" />);

    expect(screen.getByText(S.empty)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: S.title })).toHaveAttribute('data-status', 'empty');
  });

  it('keeps a ready summary whose only content is its headline', () => {
    render(<AiSummary status="ready" headline="Headline" />);

    expect(screen.getByText('Headline')).toBeInTheDocument();
    expect(screen.queryByText(S.empty)).not.toBeInTheDocument();
  });

  it('uses the labels a host passes over the English defaults', () => {
    render(<AiSummary status="ready" defaultOpen={false} labels={{ title: 'Résumé IA' }} />);

    expect(screen.getByRole('button', { name: 'Résumé IA' })).toBeInTheDocument();
  });

  it('labels the icon buttons with a tooltip on focus', async () => {
    render(
      <AiSummary
        status="ready"
        onClose={() => undefined}
        onRegenerate={() => undefined}
        labels={{ closeTooltip: 'Hide summary, turn it back on in Display' }}
      />
    );

    fireEvent.focus(screen.getByRole('button', { name: S.closeLabel }));

    const tooltip = await screen.findByRole('tooltip', {
      name: 'Hide summary, turn it back on in Display',
    });
    expect(tooltip).toBeInTheDocument();
    expect(screen.getByRole('region', { name: S.title })).not.toContainElement(tooltip);
  });

  it('calls the selected item action and reveal handlers', () => {
    const onAction = vi.fn();
    const onReveal = vi.fn();
    const items: AiSummaryItem[] = [
      { ...ITEMS[0], action: { label: 'Send reminder', onClick: onAction } },
      ITEMS[1],
    ];
    render(<AiSummary status="ready" attentionItems={items} onReveal={onReveal} />);

    fireEvent.click(screen.getByRole('button', { name: 'Send reminder' }));
    expect(onAction).toHaveBeenCalledOnce();
    fireEvent.click(screen.getAllByRole('button', { name: S.reveal })[1]);
    expect(onReveal).toHaveBeenCalledOnce();
    expect(onReveal).toHaveBeenCalledWith(items[1]);
  });

  it('does not call a disabled item action', () => {
    const onAction = vi.fn();
    const item: AiSummaryItem = {
      ...ITEMS[0],
      action: { label: 'Send reminder', onClick: onAction, disabled: true },
    };
    render(<AiSummary status="ready" attentionItems={[item]} />);
    const button = screen.getByRole('button', { name: 'Send reminder' });

    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onAction).not.toHaveBeenCalled();
  });

  it('calls the close and regenerate handlers', () => {
    const onClose = vi.fn();
    const onRegenerate = vi.fn();
    render(
      <AiSummary status="ready" headline="Headline" onClose={onClose} onRegenerate={onRegenerate} />
    );

    fireEvent.click(screen.getByRole('button', { name: S.closeLabel }));
    expect(onClose).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: S.regenerateLabel }));
    expect(onRegenerate).toHaveBeenCalledOnce();
  });

  it('shows no message once every item is dismissed, only Check again', () => {
    render(
      <AiSummary
        status="ready"
        attentionItems={ITEMS}
        dismissible
        onDismiss={vi.fn()}
        onCheckAgain={vi.fn()}
      />
    );

    dismissAll();

    expect(screen.getByRole('button', { name: S.checkAgain })).toBeInTheDocument();
    for (const item of ITEMS) {
      expect(screen.queryByRole('heading', { name: item.title })).not.toBeInTheDocument();
    }
  });

  it('swaps the items for a skeleton while they load and keeps the facts', () => {
    render(
      <AiSummary
        status="ready"
        headline="Where it stands now"
        facts={[{ id: 'f', label: 'Stage', value: 'Approval' }]}
        attentionItems={ITEMS}
        isRefreshingItems
      />
    );

    expect(screen.getByRole('status', { name: S.checkingAgain })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /SLA breached/ })).not.toBeInTheDocument();
    expect(screen.getByText('Approval')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: S.needsAttention })).toBeInTheDocument();
  });

  it('forwards attributes and the click handler to the collapsed badge', () => {
    const onClick = vi.fn();
    render(
      <AiSummary
        status="ready"
        headline="Headline"
        defaultOpen={false}
        id="summary"
        data-testid="summary"
        onClick={onClick}
      />
    );

    const badge = screen.getByTestId('summary');
    expect(badge).toHaveAttribute('id', 'summary');
    fireEvent.click(badge);

    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.getByRole('region', { name: S.title })).toBeInTheDocument();
  });

  it('treats a headline that renders nothing as absent', () => {
    render(<AiSummary status="ready" headline={false} />);

    expect(screen.getByRole('region', { name: S.title })).toHaveAttribute('data-status', 'empty');
  });

  it('treats an empty fragment or array headline as absent', () => {
    const { rerender } = render(<AiSummary status="ready" headline={createElement(Fragment)} />);
    expect(screen.getByRole('region', { name: S.title })).toHaveAttribute('data-status', 'empty');

    rerender(
      <AiSummary status="ready" headline={[false, '', createElement(Fragment, { key: 'empty' })]} />
    );
    expect(screen.getByRole('region', { name: S.title })).toHaveAttribute('data-status', 'empty');

    rerender(<AiSummary status="ready" headline={[false, <Fragment key="w">Waiting</Fragment>]} />);
    expect(screen.getByRole('region', { name: S.title })).toHaveAttribute('data-status', 'ready');
  });

  it('keeps the items skeleton when there is nothing else to show', () => {
    render(<AiSummary status="ready" isRefreshingItems />);

    expect(screen.getByRole('status', { name: S.checkingAgain })).toBeInTheDocument();
    expect(screen.queryByText(S.empty)).not.toBeInTheDocument();
  });

  it('announces a regeneration of a ready summary', () => {
    const { rerender } = render(
      <AiSummary status="ready" headline="Headline" onRegenerate={vi.fn()} />
    );
    expect(screen.queryByText(S.generating)).not.toBeInTheDocument();

    rerender(
      <AiSummary status="ready" headline="Headline" onRegenerate={vi.fn()} isRegenerating />
    );

    expect(screen.getByRole('status')).toHaveTextContent(S.generating);
  });

  it('moves focus to the badge when the host collapses a focused card', () => {
    const { rerender } = render(<AiSummary status="ready" headline="Headline" open />);
    screen.getByRole('button', { name: S.collapseLabel }).focus();

    rerender(<AiSummary status="ready" headline="Headline" open={false} />);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: S.title }));
  });

  it('leaves focus alone when the host collapses a card that was not focused', () => {
    const { rerender } = render(
      <>
        <button type="button">Elsewhere</button>
        <AiSummary status="ready" headline="Headline" open />
      </>
    );
    screen.getByRole('button', { name: 'Elsewhere' }).focus();

    rerender(
      <>
        <button type="button">Elsewhere</button>
        <AiSummary status="ready" headline="Headline" open={false} />
      </>
    );

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Elsewhere' }));
  });

  it('keeps focus in the summary when a controlled refresh starts', () => {
    const dismissedIds = ['a', 'b'];
    const onCheckAgain = vi.fn();
    const props = { status: 'ready', attentionItems: ITEMS, dismissedIds, onCheckAgain } as const;
    const { rerender } = render(<AiSummary {...props} />);
    const button = screen.getByRole('button', { name: S.checkAgain });
    button.focus();
    fireEvent.click(button);
    expect(onCheckAgain).toHaveBeenCalledOnce();

    rerender(<AiSummary {...props} isRefreshingItems />);

    expect(screen.queryByRole('button', { name: S.checkAgain })).not.toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: S.needsAttention }));
  });

  it('does not move focus later after a controlled toggle the host refused', () => {
    const { rerender } = render(
      <>
        <button type="button">Elsewhere</button>
        <AiSummary status="ready" headline="Headline" open />
      </>
    );
    fireEvent.click(screen.getByRole('button', { name: S.collapseLabel }));
    screen.getByRole('button', { name: 'Elsewhere' }).focus();

    rerender(
      <>
        <button type="button">Elsewhere</button>
        <AiSummary status="ready" headline="Headline" open={false} />
      </>
    );

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Elsewhere' }));
  });

  it('does not take focus after a delayed controlled refresh', () => {
    const dismissedIds = ['a', 'b'];
    const props = {
      status: 'ready',
      attentionItems: ITEMS,
      dismissedIds,
      onCheckAgain: vi.fn(),
    } as const;
    const { rerender } = render(
      <>
        <input aria-label="Elsewhere" />
        <AiSummary {...props} />
      </>
    );
    const button = screen.getByRole('button', { name: S.checkAgain });
    button.focus();
    fireEvent.click(button);
    const elsewhere = screen.getByRole('textbox', { name: 'Elsewhere' });
    elsewhere.focus();

    rerender(
      <>
        <input aria-label="Elsewhere" />
        <AiSummary {...props} isRefreshingItems />
      </>
    );

    expect(document.activeElement).toBe(elsewhere);
  });

  it('hides the dismiss button when dismissedIds is controlled without onDismiss', () => {
    const { rerender } = render(
      <AiSummary status="ready" attentionItems={ITEMS} dismissible dismissedIds={[]} />
    );
    expect(screen.queryByRole('button', { name: S.dismiss(ITEMS[0].title) })).toBeNull();

    rerender(
      <AiSummary
        status="ready"
        attentionItems={ITEMS}
        dismissible
        dismissedIds={[]}
        onDismiss={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: S.dismiss(ITEMS[0].title) })).toBeInTheDocument();
  });

  it('keeps the focus handoff when controlled dismissedIds is re-passed with the same ids', () => {
    const onDismiss = vi.fn();
    const base = { status: 'ready', headline: 'Headline', dismissible: true, onDismiss } as const;
    const { rerender } = render(
      <AiSummary {...base} attentionItems={ITEMS.slice(0, 1)} dismissedIds={[]} />
    );
    const button = screen.getByRole('button', { name: S.dismiss(ITEMS[0].title) });
    button.focus();
    fireEvent.click(button);

    rerender(<AiSummary {...base} attentionItems={ITEMS.slice(0, 1)} dismissedIds={[]} />);
    rerender(
      <AiSummary {...base} attentionItems={ITEMS.slice(0, 1)} dismissedIds={[ITEMS[0].id]} />
    );

    expect(document.activeElement).toBe(screen.getByRole('heading', { name: S.needsAttention }));
  });

  it('moves focus to the toggle when the host removes the last item', () => {
    function Host() {
      const [items, setItems] = useState(ITEMS.slice(0, 1));
      return (
        <AiSummary
          status="ready"
          headline="Headline"
          attentionItems={items}
          dismissible
          onDismiss={() => setItems([])}
        />
      );
    }
    render(<Host />);
    const button = screen.getByRole('button', { name: S.dismiss(ITEMS[0].title) });
    button.focus();
    fireEvent.click(button);

    expect(screen.queryByRole('heading', { name: S.needsAttention })).not.toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: S.collapseLabel }));
  });

  it('moves focus when the host refreshes items without a Check again request', () => {
    const props = { status: 'ready', attentionItems: ITEMS, onReveal: vi.fn() } as const;
    const { rerender } = render(<AiSummary {...props} />);
    screen.getAllByRole('button', { name: S.reveal })[0].focus();

    rerender(<AiSummary {...props} isRefreshingItems />);

    expect(document.activeElement).toBe(screen.getByRole('heading', { name: S.needsAttention }));
  });

  describe('done state', () => {
    const actionItem = (overrides: Partial<AiSummaryItem> = {}): AiSummaryItem => ({
      ...ITEMS[0],
      body: 'Why it matters',
      action: { label: 'Send reminder', onClick: vi.fn() },
      ...overrides,
    });

    it('replaces the body and buttons with the message and an Undo button', () => {
      const onUndo = vi.fn();
      render(
        <AiSummary
          status="ready"
          attentionItems={[actionItem({ done: { message: 'Reminder sent', onUndo } })]}
        />
      );

      expect(screen.getByText('Reminder sent')).toHaveAttribute('role', 'status');
      expect(screen.queryByText('Why it matters')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Send reminder' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: S.howToFix })).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: S.undoLabel }));
      expect(onUndo).toHaveBeenCalledOnce();
    });

    it('shows no Undo button without onUndo', () => {
      render(
        <AiSummary
          status="ready"
          attentionItems={[actionItem({ done: { message: 'Reminder sent' } })]}
        />
      );

      expect(screen.queryByRole('button', { name: S.undoLabel })).not.toBeInTheDocument();
    });

    it('hands focus to Undo when the fix runs and back to the action after undo', () => {
      function Host() {
        const [done, setDone] = useState(false);
        return (
          <AiSummary
            status="ready"
            attentionItems={[
              actionItem({
                action: { label: 'Send reminder', onClick: () => setDone(true) },
                done: done ? { message: 'Reminder sent', onUndo: () => setDone(false) } : undefined,
              }),
            ]}
          />
        );
      }
      render(<Host />);
      const action = screen.getByRole('button', { name: 'Send reminder' });
      action.focus();
      fireEvent.click(action);

      const undo = screen.getByRole('button', { name: S.undoLabel });
      expect(document.activeElement).toBe(undo);

      fireEvent.click(undo);
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Send reminder' }));
    });
  });

  describe('done state focus fallback', () => {
    it('focuses the title when there is no Undo to take focus', () => {
      const item: AiSummaryItem = {
        ...ITEMS[0],
        action: { label: 'Send reminder', onClick: vi.fn() },
      };
      const { rerender } = render(<AiSummary status="ready" attentionItems={[item]} />);
      screen.getByRole('button', { name: 'Send reminder' }).focus();

      rerender(
        <AiSummary
          status="ready"
          attentionItems={[{ ...item, done: { message: 'Reminder sent' } }]}
        />
      );

      expect(document.activeElement).toBe(
        screen.getByRole('heading', { name: new RegExp(item.title) })
      );
    });

    it('focuses the title when undoing an item that has no action', () => {
      const item: AiSummaryItem = { ...ITEMS[0], steps: undefined };
      const done = { message: 'Handled', onUndo: vi.fn() };
      const { rerender } = render(
        <AiSummary status="ready" attentionItems={[{ ...item, done }]} />
      );
      screen.getByRole('button', { name: S.undoLabel }).focus();

      rerender(<AiSummary status="ready" attentionItems={[item]} />);

      expect(document.activeElement).toBe(
        screen.getByRole('heading', { name: new RegExp(item.title) })
      );
    });
  });

  describe('resizing', () => {
    const getHandle = () => screen.getByRole('separator', { name: S.resizeLabel });
    const getCard = () => screen.getByRole('region', { name: S.title });

    it('has no handle unless resizable', () => {
      render(<AiSummary status="ready" headline="Headline" />);

      expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    });

    it('exposes the height to assistive tech and applies the default', () => {
      render(<AiSummary status="ready" headline="Headline" resizable defaultHeight={400} />);

      expect(getCard()).toHaveStyle({ height: '400px' });
      expect(getHandle()).toHaveAttribute('aria-valuenow', '400');
      expect(getHandle()).toHaveAttribute('aria-valuemin', '160');
      expect(getHandle()).toHaveAttribute('aria-valuemax', '720');
    });

    it('reports the rendered height of a card that sizes to its content', () => {
      const offsetHeight = vi
        .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
        .mockReturnValue(300);
      try {
        render(<AiSummary status="ready" headline="Headline" resizable />);

        expect(getHandle()).toHaveAttribute('aria-valuenow', '300');
      } finally {
        offsetHeight.mockRestore();
      }
    });

    it.each([
      [900, '160', '900'],
      [100, '100', '720'],
    ])('reports a content-sized height of %i px inside a range that contains it', (rendered, min, max) => {
      const offsetHeight = vi
        .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
        .mockReturnValue(rendered);
      try {
        render(<AiSummary status="ready" headline="Headline" resizable />);

        expect(getHandle()).toHaveAttribute('aria-valuenow', String(rendered));
        expect(getHandle()).toHaveAttribute('aria-valuemin', min);
        expect(getHandle()).toHaveAttribute('aria-valuemax', max);
      } finally {
        offsetHeight.mockRestore();
      }
    });

    it('resizes with the keyboard and stays within the bounds', () => {
      const onHeightChange = vi.fn();
      render(
        <AiSummary
          status="ready"
          headline="Headline"
          resizable
          defaultHeight={400}
          minHeight={300}
          maxHeight={450}
          onHeightChange={onHeightChange}
        />
      );

      fireEvent.keyDown(getHandle(), { key: 'ArrowDown' });
      expect(onHeightChange).toHaveBeenLastCalledWith(416);
      fireEvent.keyDown(getHandle(), { key: 'PageDown' });
      expect(onHeightChange).toHaveBeenLastCalledWith(450);
      fireEvent.keyDown(getHandle(), { key: 'Home' });
      expect(onHeightChange).toHaveBeenLastCalledWith(300);
      fireEvent.keyDown(getHandle(), { key: 'ArrowUp' });
      expect(onHeightChange).toHaveBeenLastCalledWith(300);
      expect(getCard()).toHaveStyle({ height: '300px' });
    });

    it('resizes by dragging the handle from the height it started at', () => {
      const onHeightChange = vi.fn();
      render(
        <AiSummary status="ready" headline="Headline" resizable onHeightChange={onHeightChange} />
      );
      Object.defineProperty(getCard(), 'offsetHeight', { configurable: true, value: 300 });

      fireEvent.pointerDown(getHandle(), { clientY: 100, pointerId: 1 });
      fireEvent.pointerMove(getHandle(), { clientY: 150, pointerId: 1 });
      expect(onHeightChange).toHaveBeenLastCalledWith(350);
      fireEvent.pointerUp(getHandle(), { clientY: 150, pointerId: 1 });
      fireEvent.pointerMove(getHandle(), { clientY: 400, pointerId: 1 });

      expect(onHeightChange).toHaveBeenCalledTimes(1);
    });

    it('follows a controlled height', () => {
      const { rerender } = render(
        <AiSummary status="ready" headline="Headline" resizable height={300} />
      );
      fireEvent.keyDown(getHandle(), { key: 'ArrowDown' });
      expect(getCard()).toHaveStyle({ height: '300px' });

      rerender(<AiSummary status="ready" headline="Headline" resizable height={500} />);

      expect(getCard()).toHaveStyle({ height: '500px' });
      expect(getHandle()).toHaveAttribute('aria-valuenow', '500');
    });
  });

  it('forwards a ref to the card and to the collapsed badge', () => {
    const ref = createRef<HTMLElement>();
    const { rerender } = render(<AiSummary ref={ref} status="ready" />);
    expect(ref.current).toBe(screen.getByRole('region', { name: S.title }));

    rerender(<AiSummary ref={ref} status="ready" open={false} />);
    expect(ref.current).toBe(screen.getByRole('button', { name: S.title }));
  });

  it('keeps focus on Regenerate while it regenerates', () => {
    const onRegenerate = vi.fn();
    const { rerender } = render(<AiSummary status="ready" onRegenerate={onRegenerate} />);
    const button = screen.getByRole('button', { name: S.regenerateLabel });
    button.focus();
    fireEvent.click(button);
    expect(onRegenerate).toHaveBeenCalledTimes(1);

    rerender(<AiSummary status="ready" onRegenerate={onRegenerate} isRegenerating />);

    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    expect(onRegenerate).toHaveBeenCalledTimes(1);
  });

  it('announces progress in a live region that is already mounted', () => {
    const { rerender } = render(<AiSummary status="ready" open={false} />);
    const region = screen.getByRole('status');
    expect(region).toBeEmptyDOMElement();

    rerender(<AiSummary status="generating" open />);

    expect(screen.getByRole('status')).toBe(region);
    expect(region).toHaveTextContent(S.generating);
  });

  describe('accessibility', () => {
    it.each([
      [
        'ready',
        <AiSummary
          key="r"
          status="ready"
          headline="Headline"
          facts={[{ id: 'f', label: 'Owner', value: 'Sam' }]}
          attentionItems={ITEMS}
          dismissible
          onDismiss={vi.fn()}
          onRegenerate={vi.fn()}
        />,
      ],
      [
        'done',
        <AiSummary
          key="d"
          status="ready"
          headline="Headline"
          attentionItems={[{ ...ITEMS[0], done: { message: 'Reminder sent', onUndo: vi.fn() } }]}
        />,
      ],
      [
        'resizable',
        <AiSummary key="z" status="ready" headline="Headline" attentionItems={ITEMS} resizable />,
      ],
      ['collapsed', <AiSummary key="c" status="ready" open={false} />],
    ])('has no axe violations when %s', async (_name, ui) => {
      const { container } = render(ui);
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
