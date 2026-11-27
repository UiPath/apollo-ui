import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@uipath/apollo-wind';
import { Minimize2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  buildJsonTree,
  collectContainerPaths,
  isPathCollapsed,
  JsonTreeToolbar,
  JsonTreeView,
} from '../JsonTree';
import { ProbeCardFrame } from './ProbeCardFrame';

const meta: Meta<typeof ProbeCardFrame> = {
  title: 'Components/Panels/Probe Card Frame',
  component: ProbeCardFrame,
  parameters: { layout: 'fullscreen' },
};

export default meta;
type Story = StoryObj<typeof meta>;

const MIN_WIDTH = 200;
const MIN_HEIGHT = 80;

// A decision's result: one value, a record, and a list of rows, enough to need a scrollbar in the card.
const SAMPLE_OUTPUT = {
  score: 42,
  approved: true,
  tier: { band: 'A', limit: 5000, flags: ['trusted', 'returning'] },
  picks: [
    { code: 'x', rate: 1 },
    { code: 'y', rate: 2 },
    { code: 'z', rate: 3 },
  ],
  note: 'Matched rule 3 of 7',
};

/** The body a decision's probe uses: a search box and collapse-all above a read-only tree of its outputs. */
function OutputTree() {
  const nodes = useMemo(() => buildJsonTree({ value: SAMPLE_OUTPUT }), []);
  const containerPaths = useMemo(() => collectContainerPaths(nodes), [nodes]);
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const allCollapsed =
    containerPaths.length > 0 && containerPaths.every((c) => isPathCollapsed(collapsed, c.path));

  return (
    <>
      <JsonTreeToolbar
        query={query}
        onQueryChange={setQuery}
        allCollapsed={allCollapsed}
        onToggleAll={() =>
          setCollapsed(
            allCollapsed ? {} : Object.fromEntries(containerPaths.map((c) => [c.path, true]))
          )
        }
      />
      <JsonTreeView
        nodes={nodes}
        readOnly
        collapsed={collapsed}
        onToggleCollapsed={(path) =>
          setCollapsed((prev) => ({ ...prev, [path]: !isPathCollapsed(prev, path) }))
        }
        query={query}
      />
    </>
  );
}

/**
 * A frame with a JSON tree of a decision's output as its body, the way a DRD probe uses it. Drag the
 * header, resize from a corner, or focus the card and use the arrow keys to move it, Shift plus the arrow
 * keys to resize it, and Delete to close it. The tree scrolls on its own and the wheel pans the canvas
 * only once it reaches its end. Escape in the search box clears the search and leaves the card open.
 */
function FrameDemo() {
  const [open, setOpen] = useState(true);
  const [rect, setRect] = useState({ x: 80, y: 80, width: 340, height: 220 });
  const start = useRef(rect);

  if (!open) {
    return (
      <div className="p-6">
        <Button onClick={() => setOpen(true)}>Show the card</Button>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-full">
      <div
        className="absolute"
        style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
      >
        <ProbeCardFrame
          title="Output"
          headerActions={
            <Button
              variant="ghost"
              size="3xs"
              icon
              aria-label="Collapse"
              title="Collapse"
              onClick={() => setRect((r) => ({ ...r, height: MIN_HEIGHT }))}
            >
              <Minimize2 />
            </Button>
          }
          onDragStart={() => {
            start.current = rect;
          }}
          onDrag={(delta) =>
            setRect({
              ...start.current,
              x: start.current.x + delta.x,
              y: start.current.y + delta.y,
            })
          }
          onDragEnd={() => {}}
          onResizeStart={() => {
            start.current = rect;
          }}
          onResize={(delta, edges) => {
            const { x, y, width, height } = start.current;
            const nextWidth = Math.max(
              MIN_WIDTH,
              edges.right ? width + delta.x : edges.left ? width - delta.x : width
            );
            const nextHeight = Math.max(
              MIN_HEIGHT,
              edges.bottom ? height + delta.y : edges.top ? height - delta.y : height
            );
            setRect({
              x: edges.left ? x + (width - nextWidth) : x,
              y: edges.top ? y + (height - nextHeight) : y,
              width: nextWidth,
              height: nextHeight,
            });
          }}
          onResizeEnd={() => {}}
          onClose={() => setOpen(false)}
          onNudge={(delta) => setRect((r) => ({ ...r, x: r.x + delta.x, y: r.y + delta.y }))}
          onResizeBy={(delta) =>
            setRect((r) => ({
              ...r,
              width: Math.max(MIN_WIDTH, r.width + delta.x),
              height: Math.max(MIN_HEIGHT, r.height + delta.y),
            }))
          }
        >
          <OutputTree />
        </ProbeCardFrame>
      </div>
    </div>
  );
}

export const Default: Story = {
  render: () => <FrameDemo />,
};
