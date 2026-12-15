import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { ValidationErrorSeverity } from '../../types/validation';
import { BPMN_GATEWAY_TYPES, BPMN_TASK_TYPES } from './bpmn.glyphs';
import {
  type BpmnEdge,
  type BpmnEdgeData,
  type BpmnEventDefinition,
  type BpmnNode,
  type BpmnNodeData,
  bpmnHandleId,
} from './bpmn.model';

const { Left, Right, Top, Bottom } = Position;

export type Diagram = { nodes: BpmnNode[]; edges: BpmnEdge[] };

/** Default sizes, as a BPMN host's type registry declares them. */
export function defaultSize(type: string) {
  if (type.endsWith('Event')) return { width: 36, height: 36 };
  // 48, not BPMN's usual 50: a multiple of the 16px grid, so centers line up with tasks after snapping.
  if (type.endsWith('Gateway')) return { width: 48, height: 48 };
  if (type === 'bpmn:DataStoreReference') return { width: 48, height: 48 };
  if (type.startsWith('bpmn:Data')) return { width: 36, height: 50 };
  if (type === 'bpmn:TextAnnotation') return { width: 140, height: 40 };
  return { width: 100, height: 80 };
}

function node(
  id: string,
  type: string,
  x: number,
  y: number,
  data: BpmnNodeData = {},
  extra: Partial<BpmnNode> = {}
): BpmnNode {
  return { id, type, position: { x, y }, data, ...defaultSize(type), ...extra };
}

const inside = (parentId: string): Partial<BpmnNode> => ({ parentId, extent: 'parent' });

function edge(
  id: string,
  type: string,
  [source, sourceSide]: [string, Position],
  [target, targetSide]: [string, Position],
  data: BpmnEdgeData = {}
): BpmnEdge {
  return {
    id,
    type,
    source,
    target,
    sourceHandle: bpmnHandleId(source, 'source', sourceSide),
    targetHandle: bpmnHandleId(target, 'target', targetSide),
    data,
  };
}

const SALES = 'Lane_sales';
const FULFILL = 'Lane_fulfillment';
const SHIP = 'SubProcess_ship';

// Layout: flow nodes sit at least 100px apart so handles, "+" buttons, edge toolbars and labels
// have room, and long connections run through empty corridors rather than behind nodes.
const POOL_WIDTH = 1438;
const LANE_WIDTH = POOL_WIDTH - 28;

/** A small collaboration: three pools, two lanes, a boundary event, sub-processes. */
const processNodes: BpmnNode[] = [
  node(
    'Participant_customer',
    'bpmn:Participant',
    0,
    0,
    { label: 'Customer' },
    { width: POOL_WIDTH, height: 100 }
  ),
  node(
    'Participant_orders',
    'bpmn:Participant',
    0,
    200,
    { label: 'Order handling' },
    { width: POOL_WIDTH, height: 610 }
  ),
  node(
    'Participant_finance',
    'bpmn:Participant',
    0,
    910,
    { label: 'Finance' },
    { width: POOL_WIDTH, height: 80 }
  ),
  node(
    SALES,
    'bpmn:Lane',
    28,
    0,
    { label: 'Sales' },
    {
      parentId: 'Participant_orders',
      width: LANE_WIDTH,
      height: 350,
      draggable: false,
    }
  ),
  node(
    FULFILL,
    'bpmn:Lane',
    28,
    350,
    { label: 'Fulfillment', laneIndex: 1 },
    {
      parentId: 'Participant_orders',
      width: LANE_WIDTH,
      height: 260,
      draggable: false,
    }
  ),

  node(
    'Start_order',
    'bpmn:StartEvent',
    80,
    72,
    { label: 'Order received', eventDefinition: 'message' },
    inside(SALES)
  ),
  node('Task_review', 'bpmn:UserTask', 220, 50, { label: 'Review order' }, inside(SALES)),
  node(
    'Boundary_timer',
    'bpmn:BoundaryEvent',
    32,
    62,
    { eventDefinition: 'timer', nonInterrupting: true },
    {
      parentId: 'Task_review',
    }
  ),
  node('Task_remind', 'bpmn:SendTask', 220, 200, { label: 'Send reminder' }, inside(SALES)),
  node('Gateway_approved', 'bpmn:ExclusiveGateway', 440, 66, { label: 'Approved?' }, inside(SALES)),
  node(
    'Task_reserve',
    'bpmn:ServiceTask',
    620,
    50,
    { label: 'Reserve stock', connected: true },
    inside(SALES)
  ),
  node(
    'End_rejected',
    'bpmn:EndEvent',
    446,
    212,
    { label: 'Rejected', eventDefinition: 'error' },
    inside(SALES)
  ),
  node('Data_orders', 'bpmn:DataStoreReference', 840, 66, { label: 'Orders' }, inside(SALES)),
  node(
    'Annotation_hold',
    'bpmn:TextAnnotation',
    990,
    70,
    { label: 'Stock is held for 24 hours' },
    inside(SALES)
  ),

  node('Gateway_split', 'bpmn:ParallelGateway', 110, 106, {}, inside(FULFILL)),
  node(
    'Task_pick',
    'bpmn:ScriptTask',
    250,
    20,
    { label: 'Pick items', loopCharacteristics: 'parallel' },
    inside(FULFILL)
  ),
  node(
    'Task_pack',
    'bpmn:ManualTask',
    250,
    160,
    { label: 'Pack order', loopCharacteristics: 'loop' },
    inside(FULFILL)
  ),
  node('Gateway_join', 'bpmn:ParallelGateway', 450, 106, {}, inside(FULFILL)),
  node(
    SHIP,
    'bpmn:SubProcess',
    570,
    30,
    { label: 'Ship', isExpanded: true },
    {
      ...inside(FULFILL),
      width: 400,
      height: 200,
    }
  ),
  node('Ship_start', 'bpmn:StartEvent', 30, 82, {}, inside(SHIP)),
  node('Ship_label', 'bpmn:Task', 150, 60, { label: 'Print label' }, inside(SHIP)),
  node('Ship_end', 'bpmn:EndEvent', 334, 82, {}, inside(SHIP)),
  node('SubProcess_invoice', 'bpmn:SubProcess', 1080, 90, { label: 'Invoice' }, inside(FULFILL)),
  node(
    'End_done',
    'bpmn:EndEvent',
    1290,
    112,
    { label: 'Order closed', eventDefinition: 'terminate' },
    inside(FULFILL)
  ),
];

const SEQUENCE = 'bpmn:SequenceFlow';

const processEdges: BpmnEdge[] = [
  edge('Flow_1', SEQUENCE, ['Start_order', Right], ['Task_review', Left]),
  edge('Flow_2', SEQUENCE, ['Task_review', Right], ['Gateway_approved', Left]),
  edge('Flow_3', SEQUENCE, ['Gateway_approved', Right], ['Task_reserve', Left], {
    label: 'Yes',
    conditionExpression: 'approved',
  }),
  edge('Flow_4', SEQUENCE, ['Gateway_approved', Bottom], ['End_rejected', Top], {
    defaultFlow: true,
  }),
  edge('Flow_5', SEQUENCE, ['Boundary_timer', Bottom], ['Task_remind', Top]),
  // Runs along the empty strip at the bottom of the Sales lane, clear of its nodes.
  edge('Flow_6', SEQUENCE, ['Task_reserve', Bottom], ['Gateway_split', Left], {
    waypoints: [
      { x: 698, y: 330 },
      { x: 698, y: 515 },
      { x: 100, y: 515 },
      { x: 100, y: 680 },
      { x: 138, y: 680 },
    ],
  }),
  edge('Flow_7', SEQUENCE, ['Gateway_split', Top], ['Task_pick', Left]),
  edge('Flow_8', SEQUENCE, ['Gateway_split', Bottom], ['Task_pack', Left]),
  edge('Flow_9', SEQUENCE, ['Task_pick', Right], ['Gateway_join', Top]),
  edge('Flow_10', SEQUENCE, ['Task_pack', Right], ['Gateway_join', Bottom]),
  edge('Flow_11', SEQUENCE, ['Gateway_join', Right], [SHIP, Left]),
  edge('Flow_12', SEQUENCE, ['Ship_start', Right], ['Ship_label', Left]),
  edge('Flow_13', SEQUENCE, ['Ship_label', Right], ['Ship_end', Left]),
  edge('Flow_14', SEQUENCE, [SHIP, Right], ['SubProcess_invoice', Left]),
  edge('Flow_15', SEQUENCE, ['SubProcess_invoice', Right], ['End_done', Left]),
  edge('Message_1', 'bpmn:MessageFlow', ['Participant_customer', Bottom], ['Start_order', Top], {
    label: 'Order',
  }),
  // Runs through the gap between the pools.
  edge(
    'Message_2',
    'bpmn:MessageFlow',
    ['SubProcess_invoice', Bottom],
    ['Participant_finance', Top],
    {
      label: 'Invoice',
      waypoints: [
        { x: 1158, y: 720 },
        { x: 1158, y: 860 },
        { x: 719, y: 860 },
        { x: 719, y: 910 },
      ],
    }
  ),
  edge('DataOut_1', 'bpmn:DataOutputAssociation', ['Task_reserve', Right], ['Data_orders', Left]),
  edge('Association_1', 'bpmn:Association', ['Annotation_hold', Left], ['Data_orders', Right]),
];

// Clears the story's info panel in the top-left corner.
const GALLERY_TOP = 100;
const ROW_GAP = 140;
const FIRST_COLUMN = 210;

type Item = [type: string, data?: BpmnNodeData, extra?: Partial<BpmnNode>];

/** One labeled row of standalone elements; returns the nodes laid out left to right. */
function row(index: number, title: string, items: Item[], gap = 90): BpmnNode[] {
  const y = GALLERY_TOP + index * ROW_GAP;
  let x = FIRST_COLUMN;
  const nodes = [
    node(`Heading_${index}`, 'story:heading', 0, y + 10, { label: title }, { selectable: false }),
  ];
  items.forEach(([type, data, extra], i) => {
    const item = node(`Gallery_${index}_${i}`, type, x, y, data, extra);
    nodes.push(item);
    x += (item.width ?? 100) + gap;
  });
  return nodes;
}

const events = (
  type: string,
  definitions: (BpmnEventDefinition | undefined)[],
  data: BpmnNodeData = {}
): Item[] =>
  definitions.map((eventDefinition) => {
    const name = eventDefinition ?? 'none';
    return [
      type,
      {
        ...data,
        eventDefinition,
        label: data.nonInterrupting ? `${name}, non-interrupting` : name,
      },
    ];
  });

/** Read off the type so labels cannot drift: `bpmn:BusinessRuleTask` reads "Business rule". */
function shortName(type: string, suffix: string) {
  const bare = type.replace(/^bpmn:/, '');
  const words = (bare.endsWith(suffix) ? bare.slice(0, -suffix.length) : bare)
    .replace(/\B([A-Z])/g, ' $1')
    .toLowerCase();
  // Plain `bpmn:Task` has nothing left after the suffix.
  if (!words) return suffix;
  // BPMN writes this one hyphenated.
  const name = words === 'event based' ? 'event-based' : words;
  return name.charAt(0).toUpperCase() + name.slice(1);
}

const BOUNDARY_HOST = 'Gallery_boundary_host';

const galleryNodes: BpmnNode[] = [
  ...row(0, 'Start events', [
    ...events('bpmn:StartEvent', [undefined, 'message', 'timer', 'conditional', 'signal']),
    ...events('bpmn:StartEvent', ['message', 'timer'], { nonInterrupting: true }),
  ]),
  ...row(1, 'Intermediate events', [
    ...events('bpmn:IntermediateCatchEvent', ['message', 'timer', 'signal', 'link', 'conditional']),
    ...events('bpmn:IntermediateThrowEvent', [
      undefined,
      'message',
      'signal',
      'link',
      'escalation',
      'compensation',
    ]),
  ]),
  ...row(
    2,
    'End events',
    events('bpmn:EndEvent', [
      undefined,
      'message',
      'error',
      'escalation',
      'signal',
      'compensation',
      'terminate',
    ])
  ),
  ...row(
    3,
    'Gateways',
    BPMN_GATEWAY_TYPES.map((type): Item => [type, { label: shortName(type, 'Gateway') }])
  ),
  ...row(
    4,
    'Tasks',
    [
      ...BPMN_TASK_TYPES.map((type): Item => [type, { label: shortName(type, 'Task') }]),
      ['bpmn:CallActivity', { label: 'Call activity' }],
    ],
    40
  ),
  ...row(
    5,
    'Markers and sub-processes',
    [
      ['bpmn:Task', { label: 'Loop', loopCharacteristics: 'loop' }],
      ['bpmn:Task', { label: 'Parallel', loopCharacteristics: 'parallel' }],
      ['bpmn:Task', { label: 'Sequential', loopCharacteristics: 'sequential' }],
      ['bpmn:SubProcess', { label: 'Collapsed' }],
      ['bpmn:SubProcess', { label: 'Collapsed loop', loopCharacteristics: 'loop' }],
      ['bpmn:UserTask', { label: 'Boundary events' }, { id: BOUNDARY_HOST }],
      [
        'bpmn:SubProcess',
        { label: 'Event sub-process', isExpanded: true, triggeredByEvent: true },
        { width: 200, height: 100 },
      ],
    ],
    40
  ),
  ...row(
    6,
    'Data and artifacts',
    [
      ['bpmn:DataObjectReference', { label: 'Object' }],
      ['bpmn:DataInput', { label: 'Input' }],
      ['bpmn:DataOutput', { label: 'Output' }],
      ['bpmn:DataStoreReference', { label: 'Store' }],
      ['bpmn:TextAnnotation', { label: 'Text annotation' }],
      ['bpmn:Group', { label: 'Group' }, { width: 180, height: 90 }],
    ],
    60
  ),
];

/**
 * Which states an element renders: an activity all of them, a carded shape (event, gateway,
 * data) all but the activity-only ones, and an element with no card only a modification.
 * Breakpoints are activity-only, matching the toolbar that toggles them.
 */
type StateSupport = 'activity' | 'card' | 'cardless';

const STATE_COLUMNS: { caption: string; data: BpmnNodeData; on: StateSupport[] }[] = [
  { caption: 'Completed', data: { executionStatus: 'Completed' }, on: ['activity', 'card'] },
  { caption: 'In progress', data: { executionStatus: 'InProgress' }, on: ['activity', 'card'] },
  { caption: 'Failed', data: { executionStatus: 'Failed' }, on: ['activity', 'card'] },
  {
    caption: 'Error',
    data: { validationStatus: ValidationErrorSeverity.ERROR },
    on: ['activity', 'card'],
  },
  {
    caption: 'Warning',
    data: { validationStatus: ValidationErrorSeverity.WARNING },
    on: ['activity', 'card'],
  },
  { caption: 'Added', data: { modification: 'add' }, on: ['activity', 'card', 'cardless'] },
  { caption: 'Updated', data: { modification: 'update' }, on: ['activity', 'card', 'cardless'] },
  { caption: 'Deleted', data: { modification: 'delete' }, on: ['activity', 'card', 'cardless'] },
  { caption: 'Breakpoint', data: { breakpoint: true }, on: ['activity'] },
  {
    caption: 'Fill',
    data: {
      backgroundColor: 'color-mix(in srgb, var(--canvas-info-icon) 15%, var(--canvas-background))',
    },
    on: ['activity', 'card'],
  },
  { caption: 'Mock, connector', data: { mocked: true, connected: true }, on: ['activity'] },
];

const STATE_ROWS: {
  title: string;
  type: string;
  support: StateSupport;
  data?: BpmnNodeData;
  size?: { width: number; height: number };
}[] = [
  { title: 'Start event', type: 'bpmn:StartEvent', support: 'card' },
  {
    title: 'Intermediate event',
    type: 'bpmn:IntermediateCatchEvent',
    support: 'card',
    data: { eventDefinition: 'timer' },
  },
  { title: 'End event', type: 'bpmn:EndEvent', support: 'card' },
  { title: 'Gateway', type: 'bpmn:ExclusiveGateway', support: 'card' },
  { title: 'Data object', type: 'bpmn:DataObjectReference', support: 'card' },
  { title: 'Data store', type: 'bpmn:DataStoreReference', support: 'card' },
  { title: 'Task', type: 'bpmn:ServiceTask', support: 'activity' },
  { title: 'Sub-process', type: 'bpmn:SubProcess', support: 'activity' },
  { title: 'Call activity', type: 'bpmn:CallActivity', support: 'activity' },
  {
    title: 'Text annotation',
    type: 'bpmn:TextAnnotation',
    support: 'cardless',
    size: { width: 120, height: 40 },
  },
  { title: 'Group', type: 'bpmn:Group', support: 'cardless', size: { width: 140, height: 70 } },
  {
    title: 'Pool',
    type: 'bpmn:Participant',
    support: 'cardless',
    size: { width: 160, height: 70 },
  },
  { title: 'Lane', type: 'bpmn:Lane', support: 'cardless', size: { width: 160, height: 70 } },
];

const STATE_PITCH = 180;
const STATE_GRID_TOP = 7;
// Events, gateways and data carry their name below the shape, which the row heading already gives.
const labelsItself = (support: StateSupport, type: string) =>
  support !== 'card' && type !== 'bpmn:Group';

/**
 * Every element kind against every state, one column per state, so a state reads down the page.
 * A cell is left empty where the element does not render that state.
 */
const stateGrid: BpmnNode[] = [
  node(
    'Heading_states',
    'story:heading',
    0,
    GALLERY_TOP + STATE_GRID_TOP * ROW_GAP + 10,
    { label: 'States and adornments' },
    { selectable: false }
  ),
  ...STATE_COLUMNS.map(({ caption }, column) =>
    node(
      `State_caption_${column}`,
      'story:caption',
      FIRST_COLUMN + column * STATE_PITCH,
      GALLERY_TOP + STATE_GRID_TOP * ROW_GAP + 12,
      { label: caption },
      { selectable: false, width: STATE_PITCH - 20 }
    )
  ),
  ...STATE_ROWS.flatMap(({ title, type, support, data, size }, index) => {
    const y = GALLERY_TOP + (STATE_GRID_TOP + 1 + index) * ROW_GAP;
    const { width, height } = size ?? defaultSize(type);
    const cells = STATE_COLUMNS.flatMap(({ caption, data: state, on }, column) =>
      on.includes(support)
        ? [
            node(
              `State_${index}_${column}`,
              type,
              FIRST_COLUMN + column * STATE_PITCH + (STATE_PITCH - 20 - width) / 2,
              y,
              { ...data, ...state, label: labelsItself(support, type) ? caption : undefined },
              { width, height }
            ),
          ]
        : []
    );
    return [
      node(
        `Heading_state_${index}`,
        'story:heading',
        0,
        y + 10,
        { label: title },
        { selectable: false }
      ),
      ...cells,
    ];
  }),
];

const VARIANT_ROW = STATE_GRID_TOP + 1 + STATE_ROWS.length;
const VARIANT_LANES = 'Gallery_variant_lanes';

const variantRow = [
  ...row(
    VARIANT_ROW,
    'Variants',
    [
      ['bpmn:StartEvent', { label: 'Label top', labelPlacement: 'top' }],
      ['bpmn:StartEvent', { label: 'Label left', labelPlacement: 'left' }],
      ['bpmn:StartEvent', { label: 'Label right', labelPlacement: 'right' }],
      // Story data, drawn as a host icon and host badges.
      ['bpmn:StartEvent', { label: 'Queue trigger', eventDefinition: 'message', queue: true }],
      ['bpmn:IntermediateCatchEvent', { label: 'Queue wait', queue: true }],
      [
        'bpmn:ServiceTask',
        {
          label: 'Host badges',
          executionStatus: 'Completed',
          mocked: true,
          decoration: true,
          connected: true,
        },
      ],
      ['bpmn:StartEvent', { label: 'Entry point', entryPoint: true, decoration: true }],
      ['bpmn:SubProcess', { label: 'Expanded', isExpanded: true }, { width: 160, height: 90 }],
      ['bpmn:Transaction', { label: 'Transaction' }],
      [
        'bpmn:Transaction',
        { label: 'Expanded transaction', isExpanded: true },
        { width: 160, height: 90 },
      ],
      ['bpmn:Participant', { label: 'Lanes' }, { id: VARIANT_LANES, width: 220, height: 100 }],
      ['bpmn:Participant', { label: 'Vertical', isHorizontal: false }, { width: 100, height: 110 }],
      ['bpmn:Participant', { label: 'Black box', isEmpty: true }, { width: 160, height: 60 }],
      [
        'bpmn:Participant',
        { label: 'Multiplicity', multiplicity: true },
        { width: 160, height: 80 },
      ],
    ],
    90
  ),
  node(
    'Gallery_variant_lane_1',
    'bpmn:Lane',
    28,
    0,
    { label: 'One' },
    { parentId: VARIANT_LANES, width: 192, height: 50, draggable: false }
  ),
  node(
    'Gallery_variant_lane_2',
    'bpmn:Lane',
    28,
    50,
    { label: 'Two', laneIndex: 1 },
    { parentId: VARIANT_LANES, width: 192, height: 50, draggable: false }
  ),
];

/** An interrupting timer and a non-interrupting message on the gallery's "Boundary events" task. */
const galleryBoundaryEvents: BpmnNode[] = [
  node(
    'Gallery_boundary_timer',
    'bpmn:BoundaryEvent',
    12,
    62,
    { eventDefinition: 'timer' },
    { parentId: BOUNDARY_HOST }
  ),
  node(
    'Gallery_boundary_message',
    'bpmn:BoundaryEvent',
    56,
    62,
    { eventDefinition: 'message', nonInterrupting: true },
    { parentId: BOUNDARY_HOST }
  ),
];

type FlowVariant = {
  caption: string;
  type: string;
  ends: [source: string, target: string];
  data?: BpmnEdgeData;
};

const FLOW_SPAN = 100;
const FLOW_PITCH = 210;

/** One labeled row of connected pairs, one pair per edge variant. */
function flowRow(index: number, title: string, variants: FlowVariant[], pitch = FLOW_PITCH) {
  const y = GALLERY_TOP + index * ROW_GAP;
  const nodes: BpmnNode[] = [
    node(`Heading_${index}`, 'story:heading', 0, y + 10, { label: title }, { selectable: false }),
  ];
  const edges: BpmnEdge[] = [];
  variants.forEach(({ caption, type, ends, data }, i) => {
    const x = FIRST_COLUMN + i * pitch;
    const [sourceSize, targetSize] = ends.map(defaultSize) as [
      ReturnType<typeof defaultSize>,
      ReturnType<typeof defaultSize>,
    ];
    const center = y + 25;
    const source = `FlowRow_${index}_${i}_source`;
    const target = `FlowRow_${index}_${i}_target`;
    nodes.push(
      node(
        source,
        ends[0],
        x,
        center - sourceSize.height / 2,
        // An empty annotation is only a bracket, which reads as detached from its association.
        ends[0] === 'bpmn:TextAnnotation' ? { label: 'Annotation' } : {}
      ),
      node(target, ends[1], x + sourceSize.width + FLOW_SPAN, center - targetSize.height / 2),
      node(
        `FlowRow_${index}_${i}_caption`,
        'story:caption',
        x,
        y + 62,
        { label: caption },
        { selectable: false, width: sourceSize.width + FLOW_SPAN + targetSize.width }
      )
    );
    edges.push(edge(`FlowRow_${index}_${i}`, type, [source, Right], [target, Left], data));
  });
  return { nodes, edges };
}

const EVENTS: FlowVariant['ends'] = ['bpmn:StartEvent', 'bpmn:EndEvent'];

const FLOW_ROW = VARIANT_ROW + 1;

const sequenceFlows = flowRow(FLOW_ROW, 'Sequence flows', [
  { caption: 'Sequence flow', type: SEQUENCE, ends: EVENTS },
  {
    caption: 'Conditional',
    type: SEQUENCE,
    ends: EVENTS,
    data: { conditionExpression: 'approved' },
  },
  { caption: 'Default', type: SEQUENCE, ends: EVENTS, data: { defaultFlow: true } },
  { caption: 'With label', type: SEQUENCE, ends: EVENTS, data: { label: 'Yes' } },
  {
    caption: 'Long label',
    type: SEQUENCE,
    ends: EVENTS,
    data: { label: 'Approved by the regional manager' },
  },
  { caption: 'Added', type: SEQUENCE, ends: EVENTS, data: { modification: 'add' } },
  { caption: 'Updated', type: SEQUENCE, ends: EVENTS, data: { modification: 'update' } },
  { caption: 'Deleted', type: SEQUENCE, ends: EVENTS, data: { modification: 'delete' } },
  { caption: 'Dimmed', type: SEQUENCE, ends: EVENTS, data: { dimmed: true } },
]);

const otherFlows = flowRow(FLOW_ROW + 1, 'Messages and data', [
  { caption: 'Message flow', type: 'bpmn:MessageFlow', ends: EVENTS },
  {
    caption: 'Message flow with label',
    type: 'bpmn:MessageFlow',
    ends: EVENTS,
    data: { label: 'Order' },
  },
  {
    caption: 'Data input association',
    type: 'bpmn:DataInputAssociation',
    ends: ['bpmn:DataObjectReference', 'bpmn:EndEvent'],
  },
  {
    caption: 'Data output association',
    type: 'bpmn:DataOutputAssociation',
    ends: ['bpmn:StartEvent', 'bpmn:DataObjectReference'],
  },
]);

const ANNOTATION_ENDS: FlowVariant['ends'] = ['bpmn:TextAnnotation', 'bpmn:EndEvent'];

// Wider apart than the other flow rows: an annotation is wider than the other endpoints.
const associations = flowRow(
  FLOW_ROW + 2,
  'Associations',
  [
    { caption: 'Association', type: 'bpmn:Association', ends: ANNOTATION_ENDS },
    {
      caption: 'One way',
      type: 'bpmn:Association',
      ends: ANNOTATION_ENDS,
      data: { associationDirection: 'one' },
    },
    {
      caption: 'Both ways',
      type: 'bpmn:Association',
      ends: ANNOTATION_ENDS,
      data: { associationDirection: 'both' },
    },
  ],
  320
);

// Run, validation and host states a flow takes from its data.
const flowStates = flowRow(FLOW_ROW + 3, 'Flow states', [
  { caption: 'Completed', type: SEQUENCE, ends: EVENTS, data: { executionStatus: 'Completed' } },
  { caption: 'In progress', type: SEQUENCE, ends: EVENTS, data: { executionStatus: 'InProgress' } },
  { caption: 'Failed', type: SEQUENCE, ends: EVENTS, data: { executionStatus: 'Failed' } },
  {
    caption: 'Not executed',
    type: SEQUENCE,
    ends: EVENTS,
    data: { executionStatus: 'NotExecuted' },
  },
  {
    caption: 'Warning',
    type: SEQUENCE,
    ends: EVENTS,
    data: { validationStatus: ValidationErrorSeverity.WARNING },
  },
  { caption: 'Insert target', type: SEQUENCE, ends: EVENTS, data: { insertTarget: true } },
  { caption: 'Hidden', type: SEQUENCE, ends: EVENTS, data: { hidden: true } },
  { caption: 'Preview', type: SEQUENCE, ends: EVENTS, data: { preview: true } },
  { caption: 'Emphasized', type: SEQUENCE, ends: EVENTS, data: { emphasized: true } },
  {
    caption: 'Emphasized, completed',
    type: SEQUENCE,
    ends: EVENTS,
    data: { emphasized: true, executionStatus: 'Completed' },
  },
]);

// Diagram data holds no React content, so the story puts its host control on this flow.
const pathControls = flowRow(FLOW_ROW + 4, 'Path control', [
  { caption: 'Host control at 0.3', type: SEQUENCE, ends: EVENTS },
]);
/** The catalog flow a story gives a `pathControl`. */
export const PATH_CONTROL_FLOW_ID = pathControls.edges[0]!.id;

/** A worked collaboration, wired with sequence, message, data output and association flows. */
export const exampleDiagram: Diagram = {
  nodes: processNodes,
  edges: processEdges,
};

/**
 * The element kinds, event definitions, markers, every state on every element, layout variants
 * and edge variants, one per item in labeled rows.
 */
export const elementCatalog: Diagram = {
  nodes: [
    ...galleryNodes,
    ...galleryBoundaryEvents,
    ...stateGrid,
    ...variantRow,
    ...sequenceFlows.nodes,
    ...otherFlows.nodes,
    ...associations.nodes,
    ...flowStates.nodes,
    ...pathControls.nodes,
  ],
  edges: [
    ...sequenceFlows.edges,
    ...otherFlows.edges,
    ...associations.edges,
    ...flowStates.edges,
    ...pathControls.edges,
  ],
};
