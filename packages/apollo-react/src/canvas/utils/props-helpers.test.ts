import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { vi } from 'vitest';
import type { IRawSpan } from '../../types/TraceModels';
import { ResourceNodeType } from '../components/AgentCanvas';
import type { AgentFlowProps, AgentFlowResourceNodeData } from '../types';
import {
  computeNodesAndEdges,
  createResourceEdge,
  EDGE_ID_DELIMITER,
  NODE_ID_DELIMITER,
} from './props-helpers';

describe('props-helpers', () => {
  const mockAgentFlowProps: AgentFlowProps = {
    name: 'Test Agent',
    description: 'A test agent',
    definition: {
      inputSchema: {},
      outputSchema: {},
      messages: [{ role: 'User', content: 'Test message' }],
      processKey: 'test-process-key',
      processVersion: '1.0.0',
      feedId: 'test-feed-id',
      tenantId: 'test-tenant-id',
    },
    resources: [
      {
        id: 'tool-1',
        name: 'Test Tool',
        description: 'A test tool',
        type: 'tool' as const,
        iconUrl: 'test-icon.png',
      },
      {
        id: 'context-1',
        name: 'Test Context',
        description: 'A test context',
        type: 'context' as const,
      },
      {
        id: 'escalation-1',
        name: 'Test Escalation',
        description: 'A test escalation',
        type: 'escalation' as const,
      },
    ],
    spans: [],
    mode: 'design' as const,
    activeResourceIds: [],
    setSpanForSelectedNode: vi.fn(),
    getNodeFromSelectedSpan: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('computeNodesAndEdges', () => {
    it('creates nodes and edges successfully', () => {
      const result = computeNodesAndEdges(mockAgentFlowProps);

      expect(result.nodes).toBeDefined();
      expect(result.edges).toBeDefined();
      expect(Array.isArray(result.nodes)).toBe(true);
      expect(Array.isArray(result.edges)).toBe(true);
    });
    it('creates agent node', () => {
      const { nodes } = computeNodesAndEdges(mockAgentFlowProps);

      const agentNode = nodes.find((node) => node.type === 'agent');
      expect(agentNode).toBeDefined();
      expect(agentNode?.data.name).toBe('Test Agent');
      expect(agentNode?.data.description).toBe('A test agent');
    });

    it('creates resource nodes', () => {
      const { nodes } = computeNodesAndEdges(mockAgentFlowProps);

      const resourceNodes = nodes.filter((node) => node.type === 'resource');
      expect(resourceNodes.length).toBeGreaterThan(0);
    });

    it('creates edges for resources', () => {
      const { edges } = computeNodesAndEdges(mockAgentFlowProps);

      // In design mode, edges should be created since handles are now rendered
      expect(edges.length).toBeGreaterThan(0);

      // Check that edges have basic structure
      for (const edge of edges) {
        expect(edge.source).toBeDefined();
        expect(edge.target).toBeDefined();
        expect(edge.type).toBe('default');
      }
    });

    it('creates edges for resources in view mode', () => {
      const viewProps = { ...mockAgentFlowProps, mode: 'view' as const };
      const { edges } = computeNodesAndEdges(viewProps);

      expect(edges.length).toBeGreaterThan(0);

      // Check that edges have basic structure
      for (const edge of edges) {
        expect(edge.source).toBeDefined();
        expect(edge.target).toBeDefined();
        expect(edge.type).toBe('default');
      }
    });

    it('sets draggable property based on props', () => {
      const designResult = computeNodesAndEdges({ ...mockAgentFlowProps, allowDragging: true });
      const viewResult = computeNodesAndEdges({
        ...mockAgentFlowProps,
        mode: 'view' as const,
      });

      const designResourceNodes = designResult.nodes.filter((node) => node.type === 'resource');
      const viewResourceNodes = viewResult.nodes.filter((node) => node.type === 'resource');

      for (const node of designResourceNodes) {
        expect(node.draggable).toBe(true);
      }

      for (const node of viewResourceNodes) {
        expect(node.draggable).toBe(false);
      }
    });

    it('handles null model', () => {
      const propsWithoutModel = { ...mockAgentFlowProps, model: null };
      const result = computeNodesAndEdges(propsWithoutModel);

      expect(result.nodes).toBeDefined();
      expect(result.edges).toBeDefined();
    });

    it('does not create edges in design mode', () => {
      const designProps = { ...mockAgentFlowProps, mode: 'design' as const };
      const result = computeNodesAndEdges(designProps);

      // In design mode, edges should be created since handles are now rendered
      expect(result.edges.length).toBeGreaterThan(0);
    });

    it('creates edges in view mode', () => {
      const viewProps = { ...mockAgentFlowProps, mode: 'view' as const };
      const result = computeNodesAndEdges(viewProps);

      expect(result.edges.length).toBeGreaterThan(0);
    });

    it('leaves out subagents and their edges unless subagents are enabled', () => {
      const { nodes, edges } = computeNodesAndEdges({
        ...mockAgentFlowProps,
        resources: [
          { id: 'subagent-1', name: 'researcher', description: 'Reads', type: 'subagent' as const },
        ],
      });

      expect(nodes.some((node) => node.type === 'resource' && node.data.type === 'subagent')).toBe(
        false
      );
      expect(edges.map((edge) => edge.sourceHandle)).not.toContain(ResourceNodeType.Subagent);
    });

    it('creates a subagent node carrying model and mode, wired to the subagent handle', () => {
      const { nodes, edges } = computeNodesAndEdges({
        ...mockAgentFlowProps,
        enableSubagents: true,
        resources: [
          {
            id: 'subagent-1',
            name: 'general-purpose',
            description: 'Delegates research',
            type: 'subagent' as const,
            model: 'gpt-4o',
            mode: 'fork' as const,
          },
        ],
      });

      const subagentNode = nodes.find(
        (node) => node.type === 'resource' && node.data.type === 'subagent'
      );
      expect(subagentNode?.data).toMatchObject({
        type: 'subagent',
        name: 'general-purpose',
        model: 'gpt-4o',
        mode: 'fork',
      });
      expect(edges.map((edge) => edge.sourceHandle)).toContain(ResourceNodeType.Subagent);
    });

    it('gives a subagent no breakpoint or guardrail even when the resource carries them', () => {
      const { nodes } = computeNodesAndEdges({
        ...mockAgentFlowProps,
        enableSubagents: true,
        resources: [
          JSON.parse(
            '{"id":"subagent-1","name":"researcher","description":"Reads","type":"subagent","hasBreakpoint":true,"isCurrentBreakpoint":true,"hasGuardrails":true}'
          ),
        ],
      });

      const subagentNode = nodes.find(
        (node) => node.type === 'resource' && node.data.type === 'subagent'
      );
      expect(subagentNode?.data).toMatchObject({
        hasBreakpoint: false,
        isCurrentBreakpoint: false,
        hasGuardrails: false,
      });
    });

    it('handles parent node ID correctly', () => {
      const parentNodeId = 'parent-node';
      const result = computeNodesAndEdges(mockAgentFlowProps, parentNodeId);

      const agentNode = result.nodes.find((node) => node.type === 'agent');
      expect(agentNode?.id).toBe(`${parentNodeId}${NODE_ID_DELIMITER}test-process-key`);
    });

    it('sets active state for resources', () => {
      const propsWithActiveResources = {
        ...mockAgentFlowProps,
        activeResourceIds: ['tool-1', 'context-1'],
      };

      const { nodes } = computeNodesAndEdges(propsWithActiveResources);

      const toolNode = nodes.find((node) => node.type === 'resource' && node.data.type === 'tool');
      const contextNode = nodes.find(
        (node) => node.type === 'resource' && node.data.type === 'context'
      );

      expect((toolNode?.data as any).isActive).toBe(true);
      expect((contextNode?.data as any).isActive).toBe(true);
    });
  });

  describe('createResourceEdge', () => {
    const mockAgentNode = {
      id: 'agent-1',
      type: 'agent' as const,
      position: { x: 0, y: 0 },
      data: {
        name: 'Test Agent',
        description: 'Test Agent Description',
        definition: {},
      },
      draggable: false,
    } as any;

    const mockToolNode = {
      id: 'tool-1',
      type: 'resource' as const,
      position: { x: 0, y: 0 },
      data: {
        type: 'tool' as const,
        name: 'Test Tool',
        description: 'Test Tool Description',
        isActive: false,
      },
      draggable: true,
    } as any;

    const mockContextNode = {
      id: 'context-1',
      type: 'resource' as const,
      position: { x: 0, y: 0 },
      data: {
        type: 'context' as const,
        name: 'Test Context',
        description: 'Test Context Description',
        isActive: false,
      },
      draggable: true,
    } as any;

    const mockEscalationNode = {
      id: 'escalation-1',
      type: 'resource' as const,
      position: { x: 0, y: 0 },
      data: {
        type: 'escalation' as const,
        name: 'Test Escalation',
        description: 'Test Escalation Description',
        isActive: false,
      },
      draggable: true,
    } as any;

    const mockSubagentNode = {
      id: 'subagent-1',
      type: 'resource' as const,
      position: { x: 0, y: 0 },
      data: {
        type: 'subagent' as const,
        name: 'general-purpose',
        description: 'Delegates research',
        isActive: false,
      },
      draggable: true,
    } as any;

    it('creates subagent edge from the subagent handle', () => {
      const edge = createResourceEdge(mockAgentNode, mockSubagentNode, mockAgentFlowProps);

      expect(edge.source).toBe(mockAgentNode.id);
      expect(edge.target).toBe(mockSubagentNode.id);
      expect(edge.sourceHandle).toBe(ResourceNodeType.Subagent);
    });

    it('creates tool edge correctly', () => {
      const edge = createResourceEdge(mockAgentNode, mockToolNode, mockAgentFlowProps);

      expect(edge.id).toBe(`${mockAgentNode.id}${EDGE_ID_DELIMITER}${mockToolNode.id}`);
      expect(edge.source).toBe(mockAgentNode.id);
      expect(edge.target).toBe(mockToolNode.id);
      expect(edge.sourceHandle).toBe(ResourceNodeType.Tool);
      expect(edge.targetHandle).toBe(Position.Top);
      expect(edge.type).toBe('default');
      expect(edge.animated).toBe(false);
      expect(edge.selectable).toBe(false);
    });

    it('creates context edge correctly', () => {
      const edge = createResourceEdge(mockAgentNode, mockContextNode, mockAgentFlowProps);

      expect(edge.source).toBe(mockAgentNode.id);
      expect(edge.target).toBe(mockContextNode.id);
      expect(edge.sourceHandle).toBe(ResourceNodeType.Context);
      expect(edge.targetHandle).toBe(Position.Top);
    });

    it('creates escalation edge correctly', () => {
      const edge = createResourceEdge(mockAgentNode, mockEscalationNode, mockAgentFlowProps);

      expect(edge.source).toBe(mockAgentNode.id);
      expect(edge.target).toBe(mockEscalationNode.id);
      expect(edge.sourceHandle).toBe(ResourceNodeType.Escalation);
      expect(edge.targetHandle).toBe(Position.Top);
    });

    it('creates animated edge in view mode with active resource', () => {
      const viewProps = { ...mockAgentFlowProps, mode: 'view' as const };
      const activeToolNode = {
        ...mockToolNode,
        data: { ...mockToolNode.data, isActive: true },
      };

      const edge = createResourceEdge(mockAgentNode, activeToolNode, viewProps);

      expect(edge.animated).toBe(true);
    });

    it('creates non-animated edge in design mode', () => {
      const activeToolNode = {
        ...mockToolNode,
        data: { ...mockToolNode.data, isActive: true },
      };

      const edge = createResourceEdge(mockAgentNode, activeToolNode, mockAgentFlowProps);

      expect(edge.animated).toBe(false);
    });
  });

  describe('constants', () => {
    it('exports NODE_ID_DELIMITER', () => {
      expect(NODE_ID_DELIMITER).toBe('=>');
    });

    it('exports EDGE_ID_DELIMITER', () => {
      expect(EDGE_ID_DELIMITER).toBe('::');
    });
  });

  describe('resource status detection', () => {
    it('detects tool error status', () => {
      const spans = [
        {
          Attributes: JSON.stringify({ toolName: 'Test_Tool' }),
          Status: 2, // ERROR status
        } as any,
      ];

      const propsWithSpans = { ...mockAgentFlowProps, spans };
      const { nodes } = computeNodesAndEdges(propsWithSpans);

      const toolNode = nodes.find((node) => node.type === 'resource' && node.data.type === 'tool');

      expect((toolNode?.data as any).hasError).toBe(true);
      expect((toolNode?.data as any).hasSuccess).toBe(false);
      expect((toolNode?.data as any).hasRunning).toBe(false);
    });

    it('detects tool success status', () => {
      const spans = [
        {
          Attributes: JSON.stringify({ toolName: 'Test_Tool' }),
          Status: 1, // SUCCESS status
        } as any,
      ];

      const propsWithSpans = { ...mockAgentFlowProps, spans };
      const { nodes } = computeNodesAndEdges(propsWithSpans);

      const toolNode = nodes.find((node) => node.type === 'resource' && node.data.type === 'tool');

      expect((toolNode?.data as any).hasError).toBe(false);
      expect((toolNode?.data as any).hasSuccess).toBe(true);
      expect((toolNode?.data as any).hasRunning).toBe(false);
    });

    it('detects tool running status', () => {
      const spans = [
        {
          Attributes: JSON.stringify({ toolName: 'Test_Tool' }),
          Status: 0, // RUNNING status
        } as any,
      ];

      const propsWithSpans = { ...mockAgentFlowProps, spans };
      const { nodes } = computeNodesAndEdges(propsWithSpans);

      const toolNode = nodes.find((node) => node.type === 'resource' && node.data.type === 'tool');

      expect((toolNode?.data as any).hasError).toBe(false);
      expect((toolNode?.data as any).hasSuccess).toBe(false);
      expect((toolNode?.data as any).hasRunning).toBe(true);
    });

    describe('subagent run status', () => {
      const subagentStatus = (spans: Array<Pick<IRawSpan, 'Attributes' | 'Status'>>) => {
        const { nodes } = computeNodesAndEdges({
          ...mockAgentFlowProps,
          enableSubagents: true,
          resources: [
            { id: 'sub-1', name: 'researcher', description: 'Reads', type: 'subagent' as const },
            { id: 'sub-2', name: 'writer', description: 'Writes', type: 'subagent' as const },
          ],
          spans: spans as IRawSpan[],
        });
        return Object.fromEntries(
          nodes
            .filter((node) => node.type === 'resource' && node.data.type === 'subagent')
            .map((node) => {
              const data = node.data as AgentFlowResourceNodeData;
              return [
                data.name,
                { running: data.hasRunning, error: data.hasError, success: data.hasSuccess },
              ];
            })
        );
      };

      const subAgentRun = (agentName: string, Status: number) => ({
        Attributes: JSON.stringify({ type: 'subAgentRun', agentName }),
        Status,
      });

      it('lights only the subagent the run span names', () => {
        expect(subagentStatus([subAgentRun('researcher', 0)])).toEqual({
          researcher: { running: true, error: false, success: false },
          writer: { running: false, error: false, success: false },
        });
      });

      it('shows a failed and a finished subagent run', () => {
        expect(subagentStatus([subAgentRun('researcher', 2), subAgentRun('writer', 1)])).toEqual({
          researcher: { running: false, error: true, success: false },
          writer: { running: false, error: false, success: true },
        });
      });

      it('ignores the parent agent run span even when it names a subagent', () => {
        expect(
          subagentStatus([
            {
              Attributes: JSON.stringify({ type: 'agentRun', agentName: 'researcher' }),
              Status: 0,
            },
          ])
        ).toEqual({
          researcher: { running: false, error: false, success: false },
          writer: { running: false, error: false, success: false },
        });
      });

      it('ignores a tool span that happens to share a subagent name', () => {
        expect(
          subagentStatus([{ Attributes: JSON.stringify({ toolName: 'researcher' }), Status: 0 }])
        ).toEqual({
          researcher: { running: false, error: false, success: false },
          writer: { running: false, error: false, success: false },
        });
      });
    });

    it('handles escalation tool name normalization', () => {
      const spans = [
        {
          Attributes: JSON.stringify({ toolName: 'escalate_test_escalation' }),
          Status: 1, // SUCCESS status
        } as any,
      ];

      const propsWithSpans = { ...mockAgentFlowProps, spans };
      const { nodes } = computeNodesAndEdges(propsWithSpans);

      const escalationNode = nodes.find(
        (node) => node.type === 'resource' && node.data.type === 'escalation'
      );

      expect((escalationNode?.data as any).hasSuccess).toBe(true);
    });

    it('matches escalation status case-insensitively (span preserves resource-name casing)', () => {
      // Backend emits `escalate_Test_Escalation` (case preserved); normalizeToolName lowercases.
      const spans = [
        {
          Attributes: JSON.stringify({ toolName: 'escalate_Test_Escalation' }),
          Status: 0, // RUNNING status
        } as any,
      ];

      const propsWithSpans = { ...mockAgentFlowProps, spans };
      const { nodes } = computeNodesAndEdges(propsWithSpans);

      const escalationNode = nodes.find(
        (node) => node.type === 'resource' && node.data.type === 'escalation'
      );

      expect((escalationNode?.data as any).hasRunning).toBe(true);
    });

    it('handles context tool name normalization', () => {
      const spans = [
        {
          Attributes: JSON.stringify({ toolName: 'Test_Context' }),
          Status: 1, // SUCCESS status
        } as any,
      ];

      const propsWithSpans = { ...mockAgentFlowProps, spans };
      const { nodes } = computeNodesAndEdges(propsWithSpans);

      const contextNode = nodes.find(
        (node) => node.type === 'resource' && node.data.type === 'context'
      );

      expect((contextNode?.data as any).hasSuccess).toBe(true);
    });

    it('skips spans with malformed Attributes without throwing, still detecting valid spans', () => {
      const spans = [
        { Attributes: '{ this is not valid json', Status: 0 } as any,
        { Attributes: JSON.stringify({ toolName: 'Test_Tool' }), Status: 1 } as any,
      ];

      const propsWithSpans = { ...mockAgentFlowProps, spans };
      let nodes;
      expect(() => {
        nodes = computeNodesAndEdges(propsWithSpans).nodes;
      }).not.toThrow();

      const toolNode = nodes!.find(
        (node: any) => node.type === 'resource' && node.data.type === 'tool'
      );
      expect((toolNode?.data as any).hasSuccess).toBe(true);
    });

    it('treats an in-flight span with missing Status as RUNNING', () => {
      const spans = [
        {
          // Status omitted entirely (span streamed before Status populated)
          Attributes: JSON.stringify({ toolName: 'Test_Tool' }),
        } as any,
      ];

      const propsWithSpans = { ...mockAgentFlowProps, spans };
      const { nodes } = computeNodesAndEdges(propsWithSpans);

      const toolNode = nodes.find((node) => node.type === 'resource' && node.data.type === 'tool');
      expect((toolNode?.data as any).hasRunning).toBe(true);
      expect((toolNode?.data as any).hasSuccess).toBe(false);
    });
  });
});
