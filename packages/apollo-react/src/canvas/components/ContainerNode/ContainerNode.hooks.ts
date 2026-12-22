import { type ReactFlowState, useStore } from '@uipath/apollo-react/canvas/xyflow/react';
import { useCallback, useEffect } from 'react';
import { shallow } from 'zustand/shallow';
import { useBatchedUpdateNodeInternals } from '../../hooks/useBatchedUpdateNodeInternals';
import type { HandleGroupManifest } from '../../schema/node-definition';
import { type ContainerResizeMinimums, getContainerResizeMinimums } from '../../utils/container';
import { DEFAULT_RESIZE_MINIMUMS } from './ContainerNode.constants';
import type { ContainerHandleGroup } from './ContainerNode.helpers';

export function resolveInteractionState(
  dragging: boolean,
  selected: boolean,
  isHovered: boolean
): 'drag' | 'selected' | 'hover' | 'default' {
  if (dragging) return 'drag';
  if (selected) return 'selected';
  if (isHovered) return 'hover';
  return 'default';
}

export function useHasChildNodes(id: string, enabled: boolean): boolean {
  return useStore(
    useCallback(
      (state: ReactFlowState) => !enabled || (state.parentLookup.get(id)?.size ?? 0) > 0,
      [id, enabled]
    )
  );
}

/**
 * The height the host stored on the node (`height`, else a numeric `style.height`). React Flow's
 * `height` prop falls back to the measured height, which would pin a collapsed node at its
 * expanded size, so a collapsed container reads the stored value instead.
 */
export function useStoredNodeHeight(id: string, enabled: boolean): number | undefined {
  return useStore(
    useCallback(
      (state: ReactFlowState) => {
        if (!enabled) return undefined;
        const node = state.nodeLookup?.get(id);
        if (!node) return undefined;
        if (typeof node.height === 'number') return node.height;
        const styleHeight = node.style?.height;
        return typeof styleHeight === 'number' ? styleHeight : undefined;
      },
      [id, enabled]
    )
  );
}

export function useContainerResizeMinimums(
  id: string,
  width: number,
  height: number,
  enabled: boolean
): ContainerResizeMinimums {
  return useStore(
    useCallback(
      (state: ReactFlowState) => {
        if (!enabled) {
          return DEFAULT_RESIZE_MINIMUMS;
        }

        return getContainerResizeMinimums(
          { id, width, height },
          Array.from(state.parentLookup.get(id)?.values() ?? [])
        );
      },
      [enabled, height, id, width]
    ),
    shallow
  );
}

export function useContainerNodeInternalsRefresh(
  id: string,
  handleGroups: ContainerHandleGroup[],
  width: number,
  height: number
) {
  const updateNodeInternals = useBatchedUpdateNodeInternals();

  // biome-ignore lint/correctness/useExhaustiveDependencies: dimensions and resolved handle groups are intentional rerun triggers for React Flow internals recalculation
  useEffect(() => {
    updateNodeInternals(id);
  }, [id, handleGroups, updateNodeInternals, width, height]);
}

/** Match BaseNode priority: data override, then manifest defaults. */
export function resolveContainerHandleConfigurations(
  manifestHandleConfigurations: HandleGroupManifest[] | undefined,
  data: Record<string, unknown>
): HandleGroupManifest[] {
  if (Array.isArray(data.handleConfigurations)) {
    return data.handleConfigurations as HandleGroupManifest[];
  }

  return manifestHandleConfigurations ?? [];
}
