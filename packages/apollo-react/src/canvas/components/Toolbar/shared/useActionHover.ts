import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';

type Input = { pointer: boolean; focus: boolean };

// Not in the toolbar barrel: an internal helper shared by the toolbar's buttons and menu items.
/**
 * Props that report an action as hovered while the pointer is over it or it has keyboard
 * focus. An unmount while hovered reports the leave, since a toolbar that closes under the
 * pointer fires no event for it. Pass `disabled` for an action that cannot hold focus.
 */
export function useActionHover(
  onHover: ((hovered: boolean) => void) | undefined,
  disabled = false
) {
  // The latest callback, kept out of render so a render React throws away cannot leave it set.
  const latest = useRef(onHover);
  // Whoever was told `true`, so the matching `false` reaches them even if the callback changes.
  const recipient = useRef<typeof onHover>(undefined);
  const state = useRef<Input>({ pointer: false, focus: false });

  // Reads only refs, so any render's copy behaves the same.
  const set = (change: Partial<Input>) => {
    Object.assign(state.current, change);
    const hovered = state.current.pointer || state.current.focus;
    if (hovered === !!recipient.current) return;
    if (!hovered) {
      recipient.current?.(false);
      recipient.current = undefined;
      return;
    }
    recipient.current = latest.current;
    recipient.current?.(true);
  };

  useLayoutEffect(() => {
    latest.current = onHover;
    // Reporting stopped: no leave or blur will reach us, so end the report and forget the input.
    if (!onHover) set({ pointer: false, focus: false });
    // A control disabled while focused loses focus without a blur event.
    else if (disabled) set({ focus: false });
  });

  useEffect(() => () => set({ pointer: false, focus: false }), []);

  const reporting = !!onHover;
  return useMemo(() => {
    if (!reporting) return undefined;
    return {
      onPointerEnter: () => set({ pointer: true }),
      onPointerLeave: () => set({ pointer: false }),
      onFocus: () => set({ focus: true }),
      onBlur: () => set({ focus: false }),
    };
  }, [reporting]);
}
