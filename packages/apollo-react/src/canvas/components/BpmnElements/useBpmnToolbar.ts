import { useMemo } from 'react';
import type { ToolbarAction, ToolbarActionItem } from '../Toolbar/shared/toolbar.types';
import {
  type BpmnNodeData,
  type BpmnToolbarActionId,
  useBpmnActions,
  useBpmnStrings,
} from './bpmn.model';

type ToolbarItem = Omit<ToolbarActionItem, 'testId' | 'id' | 'onHoverChange'> & {
  id: BpmnToolbarActionId;
};

/**
 * The node toolbar for an element kind: each action the host leaves out takes its button with it.
 * A host's `nodeToolbar` gets these as its defaults and has the last word.
 */
export function useBpmnToolbar(
  kind: 'activity' | 'element' | 'container',
  id: string,
  type: string,
  data: BpmnNodeData
) {
  const actions = useBpmnActions();
  const strings = useBpmnStrings();
  const defaults = useMemo<ToolbarAction[]>(() => {
    const hover = actions.hoverToolbarAction;
    // Test ids match the ones the host's own toolbar gives its buttons, so one end-to-end suite
    // drives both.
    const tested = ({ onAction, ...action }: ToolbarItem): ToolbarActionItem => ({
      ...action,
      // The host's action takes the node id alone, not the button pressed too.
      onAction: (nodeId) => onAction(nodeId),
      testId: `toolbar-item-${action.id}`,
      onHoverChange: hover && ((nodeId, hovered) => hover(nodeId, action.id, hovered)),
    });
    // Every kind can be duplicated and deleted, as in BPMN today.
    const trailing: ToolbarAction[] = [];
    if (actions.duplicate) {
      trailing.push(
        tested({
          id: 'duplicate',
          icon: 'copy',
          label: strings.duplicate,
          onAction: actions.duplicate,
        })
      );
    }
    if (actions.deleteNode) {
      trailing.push(
        tested({
          id: 'delete',
          icon: 'trash-2',
          label: strings.delete,
          onAction: actions.deleteNode,
        })
      );
    }
    if (kind === 'container') return trailing;

    // An action the host leaves out takes its button with it.
    const leading: ToolbarAction[] = [];
    if (actions.changeElement) {
      leading.push(
        tested({
          id: 'change-element',
          icon: 'replace',
          label: strings.changeElement,
          onAction: actions.changeElement,
        })
      );
    }
    if (kind === 'activity') {
      if (actions.toggleLoop) {
        leading.push(
          tested({
            id: 'iteration',
            icon: 'repeat',
            label: strings.iteration,
            isToggled: !!data.loopCharacteristics,
            onAction: actions.toggleLoop,
          })
        );
      }
      if (actions.addBoundaryEvent) {
        leading.push(
          tested({
            id: 'boundary-event',
            icon: 'circle-dot',
            label: strings.addBoundaryEvent,
            onAction: actions.addBoundaryEvent,
          })
        );
      }
    }
    if (actions.addAnnotation) {
      leading.push(
        tested({
          id: 'bpmn:TextAnnotation',
          icon: 'message-square-text',
          label: strings.addAnnotation,
          onAction: actions.addAnnotation,
        })
      );
    }
    if (kind === 'activity' && actions.toggleBreakpoint) {
      leading.push(
        tested({
          id: 'breakpoint',
          icon: 'octagon-pause',
          label: strings.toggleBreakpoint,
          isToggled: !!data.breakpoint,
          onAction: actions.toggleBreakpoint,
        })
      );
    }
    return leading.length && trailing.length
      ? [...leading, { id: 'separator' }, ...trailing]
      : [...leading, ...trailing];
  }, [actions, strings, kind, data.loopCharacteristics, data.breakpoint]);
  const { nodeToolbar } = actions;
  return useMemo(
    () => (nodeToolbar ? nodeToolbar({ id, type, data }, defaults) : defaults),
    [nodeToolbar, id, type, data, defaults]
  );
}
