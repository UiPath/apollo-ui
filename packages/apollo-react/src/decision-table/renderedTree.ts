// Node types, not `instanceof`, so a node of an iframe's window passes too: it is not an instance of this window's classes.
export const isNode = (target: EventTarget | null): target is Node =>
  target !== null && 'nodeType' in target;

export const isElement = (node: Node): node is Element => node.nodeType === Node.ELEMENT_NODE;

export const isDocument = (node: Node): node is Document => node.nodeType === Node.DOCUMENT_NODE;

export const isShadowRoot = (node: Node): node is ShadowRoot =>
  node.nodeType === Node.DOCUMENT_FRAGMENT_NODE && 'host' in node;

/** What holds `node` where it renders: the slot it is assigned to, a shadow root's host, else its parent. */
export const renderedParentOf = (node: Node): Node | null => {
  if (isShadowRoot(node)) return node.host;
  return (isElement(node) ? node.assignedSlot : null) ?? node.parentNode;
};

/** The document and shadow roots of everything `node` is rendered inside: where a scroll of anything holding it reaches. */
export const scrollRootsOf = (node: Node): Node[] => {
  const roots = new Set<Node>();
  for (let at: Node | null = node; at; at = renderedParentOf(at)) roots.add(at.getRootNode());
  return [...roots];
};

/** Whether `element` has a box: connected, and neither it nor anything holding it is hidden from rendering. */
export const isRendered = (element: Element): boolean =>
  typeof element.checkVisibility === 'function'
    ? element.checkVisibility()
    : element.getClientRects().length > 0;
