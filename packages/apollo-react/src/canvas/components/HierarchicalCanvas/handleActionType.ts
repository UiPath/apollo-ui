import type { CanvasHandleActionEvent } from '../../utils/CanvasEventBus';

/**
 * Which way a handle action adds a node: `target` when the clicked handle is the new edge's target
 * (an incoming "+"), `source` otherwise. Older hand-built events carry no `type`, so an `input`
 * handle stands for a target there.
 */
export const getHandleActionType = (
  event: Pick<CanvasHandleActionEvent, 'type' | 'handleType'>
): 'source' | 'target' => event.type ?? (event.handleType === 'input' ? 'target' : 'source');
