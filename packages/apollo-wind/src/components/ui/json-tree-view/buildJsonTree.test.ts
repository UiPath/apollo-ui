import { describe, expect, it, vi } from 'vitest';
import {
  appendPathSegment,
  buildJsonTree,
  collectContainerPaths,
  flattenJsonTree,
  formatLeafValue,
  getValueAtPath,
  hasVisibleRows,
  isArrayItemTemplateRoot,
  nodeMatchesItself,
  removeValueAtPath,
  setValueAtPath,
} from './buildJsonTree';
import type { JsonObject, JsonSchema, JsonTreeNode } from './JsonTree.types';

const SCHEMA: JsonSchema = {
  type: 'object',
  required: ['statusCode'],
  properties: {
    statusCode: { type: 'integer' },
    responseBody: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        amount: { type: 'number' },
        currency: { type: 'string', enum: ['USD', 'EUR'] },
      },
    },
    errorMessage: { type: ['string', 'null'] },
    cached: { type: 'boolean' },
  },
};

function byKey(nodes: JsonTreeNode[] | undefined, key: string): JsonTreeNode {
  const node = nodes?.find((n) => n.key === key);
  if (!node) throw new Error(`node ${key} not found`);
  return node;
}

describe('appendPathSegment', () => {
  it('joins identifier keys with dots', () => {
    expect(appendPathSegment('a', 'b')).toBe('a.b');
    expect(appendPathSegment('', 'root')).toBe('root');
  });

  it('bracket-quotes non-identifier keys', () => {
    expect(appendPathSegment('headers', 'content-type')).toBe('headers["content-type"]');
  });

  it('brackets array indices', () => {
    expect(appendPathSegment('items', 2)).toBe('items[2]');
  });
});

describe('buildJsonTree', () => {
  it('builds nodes from the value with their schema attached', () => {
    const tree = buildJsonTree({
      schema: SCHEMA,
      value: { statusCode: 200, errorMessage: null, cached: false },
    });
    const statusCode = byKey(tree, 'statusCode');
    expect(statusCode.type).toBe('number');
    expect(statusCode.value).toBe(200);
    expect(statusCode.schema).toEqual({ type: 'integer' });
    expect(statusCode.required).toBe(true);
    expect(byKey(tree, 'errorMessage').type).toBe('null');
    expect(byKey(tree, 'cached').value).toBe(false);
  });

  it('renders schema-declared keys absent from the value as unset', () => {
    const tree = buildJsonTree({ schema: SCHEMA, value: { statusCode: 200 } });
    const unset = byKey(tree, 'responseBody');
    expect(unset.value).toBeUndefined();
    expect(unset.type).toBe('object');
    // Structure keeps extending from the schema below the unset branch.
    expect(byKey(unset.children, 'id').value).toBeUndefined();
    expect(byKey(unset.children, 'id').type).toBe('string');
  });

  it('renders value keys the schema does not declare', () => {
    const tree = buildJsonTree({
      schema: SCHEMA,
      value: { statusCode: 200, debugInfo: { attempt: 1 } },
    });
    const undeclared = byKey(tree, 'debugInfo');
    expect(undeclared.schema).toBeUndefined();
    expect(byKey(undeclared.children, 'attempt').value).toBe(1);
  });

  it('attaches an additionalProperties schema to undeclared keys', () => {
    const schema: JsonSchema = {
      type: 'object',
      properties: {},
      additionalProperties: { type: 'string', enum: ['yes', 'no'] },
    };
    const tree = buildJsonTree({ schema, value: { ok: 'yes' } });
    expect(byKey(tree, 'ok').schema).toEqual({ type: 'string', enum: ['yes', 'no'] });
  });

  it('paths array items by index and attaches the items schema', () => {
    const schema: JsonSchema = {
      type: 'object',
      properties: { tags: { type: 'array', items: { type: 'string' } } },
    };
    const tree = buildJsonTree({ schema, value: { tags: ['a', 'b'] } });
    const tags = byKey(tree, 'tags');
    expect(tags.children?.map((c) => c.path)).toEqual(['tags[0]', 'tags[1]']);
    expect(tags.children?.[0]?.schema).toEqual({ type: 'string' });
  });

  it('previews a scalar array item shape from the schema when there is no value', () => {
    const schema: JsonSchema = {
      type: 'object',
      properties: { tags: { type: 'array', items: { type: 'string' } } },
    };
    const tree = buildJsonTree({ schema });
    const tags = byKey(tree, 'tags');
    expect(tags.type).toBe('array');
    expect(tags.value).toBeUndefined();
    expect(tags.children).toHaveLength(1);
    const [preview] = tags.children!;
    expect(preview?.isArrayItemTemplate).toBe(true);
    expect(preview?.type).toBe('string');
    expect(preview?.value).toBeUndefined();
    expect(preview?.path).toBe('tags[0]');
  });

  it('previews an object array item shape, flagging the whole subtree', () => {
    const schema: JsonSchema = {
      type: 'object',
      properties: {
        rows: {
          type: 'array',
          items: {
            type: 'object',
            properties: { name: { type: 'string' }, count: { type: 'integer' } },
          },
        },
      },
    };
    const tree = buildJsonTree({ schema });
    const [preview] = byKey(tree, 'rows').children!;
    expect(preview?.isArrayItemTemplate).toBe(true);
    expect(preview?.type).toBe('object');
    expect(byKey(preview?.children, 'name')?.isArrayItemTemplate).toBe(true);
    expect(byKey(preview?.children, 'name')?.type).toBe('string');
    expect(byKey(preview?.children, 'count')?.type).toBe('number');
  });

  it('previews the item shape for a present-but-empty array', () => {
    const schema: JsonSchema = {
      type: 'object',
      properties: { tags: { type: 'array', items: { type: 'string' } } },
    };
    const tree = buildJsonTree({ schema, value: { tags: [] } });
    const [preview] = byKey(tree, 'tags').children!;
    expect(preview?.isArrayItemTemplate).toBe(true);
    expect(preview?.type).toBe('string');
  });

  it('does not add a preview item once the array has real items', () => {
    const schema: JsonSchema = {
      type: 'object',
      properties: { tags: { type: 'array', items: { type: 'string' } } },
    };
    const tree = buildJsonTree({ schema, value: { tags: ['a'] } });
    const tags = byKey(tree, 'tags');
    expect(tags.children).toHaveLength(1);
    expect(tags.children?.[0]?.isArrayItemTemplate).toBeUndefined();
    expect(tags.children?.[0]?.value).toBe('a');
  });

  it('adds no preview item when the schema declares no items', () => {
    const schema: JsonSchema = {
      type: 'object',
      properties: { tags: { type: 'array' } },
    };
    const tree = buildJsonTree({ schema });
    expect(byKey(tree, 'tags').children).toHaveLength(0);
  });

  it('previews the item shape for a schema-only root array', () => {
    const tree = buildJsonTree({ schema: { type: 'array', items: { type: 'string' } } });
    expect(tree).toHaveLength(1);
    expect(tree[0]?.isArrayItemTemplate).toBe(true);
    expect(tree[0]?.type).toBe('string');
    expect(tree[0]?.path).toBe('[0]');
  });

  it('marks only the preview item itself as the template root, not its fields', () => {
    const schema: JsonSchema = {
      type: 'object',
      properties: {
        rows: {
          type: 'array',
          items: { type: 'object', properties: { name: { type: 'string' } } },
        },
      },
    };
    const [preview] = byKey(buildJsonTree({ schema }), 'rows').children!;
    // The preview item (an array element) is the "item" row; its object fields
    // are template nodes but not the root, so they keep their own key/label.
    expect(isArrayItemTemplateRoot(preview!)).toBe(true);
    expect(isArrayItemTemplateRoot(byKey(preview?.children, 'name'))).toBe(false);
  });

  it('builds a value-driven tree when no schema is given', () => {
    const tree = buildJsonTree({ value: { anything: { nested: true } } });
    const anything = byKey(tree, 'anything');
    expect(anything.type).toBe('object');
    expect(byKey(anything.children, 'nested').value).toBe(true);
  });

  it('prefixes paths with basePath', () => {
    const tree = buildJsonTree({ value: { a: 1 }, basePath: 'node1' });
    expect(byKey(tree, 'a').path).toBe('node1.a');
  });

  it('keeps value keys named after Object.prototype members', () => {
    // JSON.parse gives these as own data properties, not prototype members.
    const value = JSON.parse('{"constructor":1,"toString":"x","__proto__":{"a":2}}') as Record<
      string,
      unknown
    >;
    const tree = buildJsonTree({ value: value as never });
    const keys = tree.map((n) => n.key);
    expect(keys).toEqual(expect.arrayContaining(['constructor', 'toString', '__proto__']));
    expect(byKey(tree, 'constructor').value).toBe(1);
  });

  it('lets the value shape win over a mismatched root schema', () => {
    // A stale array schema must not hide an object value.
    const tree = buildJsonTree({
      schema: { type: 'array', items: { type: 'string' } },
      value: { a: 1 },
    });
    expect(byKey(tree, 'a').value).toBe(1);
  });
});

describe('flattenJsonTree', () => {
  const tree = buildJsonTree({
    schema: SCHEMA,
    value: {
      statusCode: 200,
      responseBody: { id: 'inv-001', amount: 1500, currency: 'USD' },
      debugInfo: { attempt: 1 },
    },
  });

  it('respects collapsed containers', () => {
    const open = flattenJsonTree(tree);
    const closed = flattenJsonTree(tree, { collapsed: { responseBody: true, debugInfo: true } });
    expect(open.length).toBeGreaterThan(closed.length);
    expect(closed.some((r) => r.node.key === 'id')).toBe(false);
  });

  it('filters by search query, keeping matching ancestors', () => {
    const rows = flattenJsonTree(tree, { query: 'currency' });
    expect(rows.some((r) => r.node.key === 'responseBody')).toBe(true);
    expect(rows.some((r) => r.node.key === 'currency')).toBe(true);
    expect(rows.some((r) => r.node.key === 'statusCode')).toBe(false);
  });

  it('shows the whole subtree when the query matches a container itself', () => {
    const rows = flattenJsonTree(tree, { query: 'responsebody' });
    const keys = rows.map((r) => r.node.key);
    // The container matched by its own key renders all of its children,
    // not just the ones that also match the query.
    expect(keys).toEqual(expect.arrayContaining(['responseBody', 'id', 'amount', 'currency']));
    expect(keys).not.toContain('statusCode');
  });

  it('still honors collapse state under a query-matched container', () => {
    const rows = flattenJsonTree(tree, {
      query: 'responsebody',
      collapsed: { responseBody: true },
    });
    expect(rows.map((r) => r.node.key)).toEqual(['responseBody']);
  });

  it('filters rows with a consumer predicate, keeping matching subtrees', () => {
    const rows = flattenJsonTree(tree, {
      filterPredicate: (node) => node.value === undefined,
    });
    const keys = rows.map((r) => r.node.key);
    expect(keys).toContain('errorMessage');
    expect(keys).toContain('cached');
    expect(keys).not.toContain('statusCode');
    expect(keys).not.toContain('debugInfo');
  });

  it('shows the whole subtree when the predicate matches a container itself', () => {
    const rows = flattenJsonTree(tree, {
      filterPredicate: (node) => node.key === 'responseBody',
    });
    const keys = rows.map((r) => r.node.key);
    expect(keys).toEqual(expect.arrayContaining(['responseBody', 'id', 'amount', 'currency']));
    expect(keys).not.toContain('statusCode');
  });
});

describe('hasVisibleRows', () => {
  const tree = buildJsonTree({
    schema: SCHEMA,
    value: {
      statusCode: 200,
      responseBody: { id: 'inv-001', amount: 1500, currency: 'USD' },
      debugInfo: { attempt: 1 },
    },
  });
  const displayTexts = (node: JsonTreeNode) =>
    node.key === 'debugInfo' ? { label: 'Diagnostics', sublabel: 'retry details' } : undefined;
  const isKey = (key: string) => (node: JsonTreeNode) => node.key === key;

  // Must agree with flattenJsonTree, which renders what this predicts.
  it.each([
    ['no narrowing', {}],
    ['a blank query', { query: '   ' }],
    ['a key match', { query: 'CURRENCY' }],
    ['a value match', { query: 'inv-001' }],
    ['a decoration label', { query: 'diagnostics', displayTexts }],
    ['a decoration sublabel', { query: 'retry', displayTexts }],
    ['a label without display texts', { query: 'diagnostics' }],
    ['no query match', { query: 'nowhere' }],
    ['a filter', { filterPredicate: isKey('attempt') }],
    ['no filter match', { filterPredicate: () => false }],
    ['query and filter on one node', { query: 'amount', filterPredicate: isKey('amount') }],
    // Different descendants of one top-level node still keep it.
    ['query and filter on siblings', { query: 'currency', filterPredicate: isKey('amount') }],
    [
      'query and filter in different subtrees',
      { query: 'currency', filterPredicate: isKey('attempt') },
    ],
  ])('matches flattenJsonTree for %s', (_, options) => {
    expect(hasVisibleRows(tree, options)).toBe(flattenJsonTree(tree, options).length > 0);
  });

  it('has no rows for an empty tree', () => {
    expect(hasVisibleRows([])).toBe(false);
  });
});

// A subtree bigger than the engine's argument limit: spreading its rows into the
// parent's `push` (`push(...rows)`) throws RangeError once a container holds more
// descendants than a call can take arguments — a real run output reaches this.
describe('nodeMatchesItself', () => {
  const [responseBody] = buildJsonTree({
    value: { responseBody: { id: 'inv-001', amount: 1500 } },
  });

  it('checks the node itself, not what is below it', () => {
    expect(nodeMatchesItself(responseBody!, { query: 'response' })).toBe(true);
    expect(nodeMatchesItself(responseBody!, { query: 'inv-001' })).toBe(false);
    expect(nodeMatchesItself(responseBody!, {})).toBe(true);
  });

  it('hands the filter the node as it is, children included', () => {
    const hasChildren = (node: JsonTreeNode) => !!node.children?.length;
    expect(nodeMatchesItself(responseBody!, { filterPredicate: hasChildren })).toBe(true);
    expect(nodeMatchesItself(responseBody!.children![0]!, { filterPredicate: hasChildren })).toBe(
      false
    );
  });

  it('needs the query and the filter both', () => {
    const always = () => true;
    const never = () => false;
    expect(nodeMatchesItself(responseBody!, { query: 'RESPONSE ', filterPredicate: always })).toBe(
      true
    );
    expect(nodeMatchesItself(responseBody!, { query: 'response', filterPredicate: never })).toBe(
      false
    );
  });
});

describe('large trees', () => {
  const tree = buildJsonTree({
    value: {
      body: Array.from({ length: 20_000 }, (_, index) => ({
        id: index,
        name: `Record ${index}`,
        tags: ['alpha', 'beta'],
      })),
    },
  });

  it('flattens without exceeding the call-stack argument limit', () => {
    // 20k records x (record + id + name + tags + 2 tag items), plus the body array.
    expect(flattenJsonTree(tree)).toHaveLength(120_001);
  });

  it('collects container paths without exceeding it either', () => {
    // The body array, each record, and each record's tags array.
    expect(collectContainerPaths(tree)).toHaveLength(40_001);
  });
});

describe('keys named after Object.prototype members', () => {
  it('expands a container named constructor unless its own path is collapsed', () => {
    const tree = buildJsonTree({ value: { constructor: { name: 'x' } } });
    expect(flattenJsonTree(tree, { collapsed: {} })).toHaveLength(2);
    expect(flattenJsonTree(tree, { collapsed: { constructor: true } })).toHaveLength(1);
  });
});

describe('deeply nested trees', () => {
  // Deeper than the old recursive walks survived (they overflowed by 2,000 levels).
  const DEPTH = 3_000;
  let value: JsonObject = { leaf: 'found' };
  for (let level = 0; level < DEPTH; level += 1) value = { a: value };
  const tree = buildJsonTree({ value });

  it('builds, flattens, searches, and collects paths without overflowing the stack', () => {
    const rows = flattenJsonTree(tree);
    // DEPTH `a` containers, then the leaf.
    expect(rows).toHaveLength(DEPTH + 1);
    expect(rows.at(-1)).toMatchObject({ depth: DEPTH, node: { key: 'leaf', value: 'found' } });
    // Search keeps the whole ancestor chain of the match.
    expect(flattenJsonTree(tree, { query: 'found' })).toHaveLength(DEPTH + 1);
    expect(collectContainerPaths(tree)).toHaveLength(DEPTH);
  });

  it('checks each node once when filtering, so deep trees stay linear', () => {
    const predicate = vi.fn((node: JsonTreeNode) => node.key === 'leaf');
    const rows = flattenJsonTree(tree, { filterPredicate: predicate });
    expect(rows).toHaveLength(DEPTH + 1);
    // DEPTH containers plus the leaf, each tested exactly once.
    expect(predicate).toHaveBeenCalledTimes(DEPTH + 1);
  });

  it('keeps sibling order while walking with a stack', () => {
    const rows = flattenJsonTree(buildJsonTree({ value: { b: { c: 1, d: 2 }, e: [3, 4] } }));
    expect(rows.map(({ node, depth }) => `${depth}:${node.path}`)).toEqual([
      '0:b',
      '1:b.c',
      '1:b.d',
      '0:e',
      '1:e[0]',
      '1:e[1]',
    ]);
  });

  it('numbers each row among the siblings left visible', () => {
    const tree = buildJsonTree({ value: { a: { x: 1, y: 2, z: 3 }, b: 'no', c: { y: 4 } } });
    const position = (rows: ReturnType<typeof flattenJsonTree>) =>
      rows.map(({ node, posInSet, setSize }) => `${node.path}:${posInSet}/${setSize}`);

    expect(position(flattenJsonTree(tree))).toEqual([
      'a:1/3',
      'a.x:1/3',
      'a.y:2/3',
      'a.z:3/3',
      'b:2/3',
      'c:3/3',
      'c.y:1/1',
    ]);
    expect(position(flattenJsonTree(tree, { query: 'y' }))).toEqual([
      'a:1/2',
      'a.y:1/1',
      'c:2/2',
      'c.y:1/1',
    ]);
  });
});

describe('value path helpers', () => {
  it('collects container paths with depth', () => {
    const tree = buildJsonTree({ value: { a: { b: { c: 1 } } } });
    expect(collectContainerPaths(tree)).toEqual([
      { path: 'a', depth: 0 },
      { path: 'a.b', depth: 1 },
    ]);
  });

  it('sets values immutably', () => {
    const original = { a: { b: 1 }, keep: true };
    const next = setValueAtPath(original, ['a', 'b'], 2);
    expect(next).toEqual({ a: { b: 2 }, keep: true });
    expect(original.a.b).toBe(1);
  });

  it('creates missing containers along the path', () => {
    expect(setValueAtPath({}, ['a', 0, 'b'], 'x')).toEqual({ a: [{ b: 'x' }] });
    expect(setValueAtPath(undefined, ['a'], 1)).toEqual({ a: 1 });
  });

  it('reads values back', () => {
    expect(getValueAtPath({ a: [{ b: 'x' }] }, ['a', 0, 'b'])).toBe('x');
    expect(getValueAtPath({ a: 1 }, ['missing'])).toBeUndefined();
  });

  it('removes object keys immutably', () => {
    const original = { a: { b: 1, c: 2 }, keep: true };
    const next = removeValueAtPath(original, ['a', 'b']);
    expect(next).toEqual({ a: { c: 2 }, keep: true });
    expect(original.a.b).toBe(1);
  });

  it('splices removed array items', () => {
    expect(removeValueAtPath({ a: [1, 2, 3] }, ['a', 1])).toEqual({ a: [1, 3] });
  });

  it('returns the root unchanged when the path does not resolve', () => {
    const original = { a: 1 };
    expect(removeValueAtPath(original, ['missing'])).toBe(original);
    expect(removeValueAtPath(original, ['a', 'deep'])).toBe(original);
  });

  it('removes the root itself when given no segments', () => {
    expect(removeValueAtPath({ a: 1 }, [])).toBeUndefined();
  });

  it('sets a prototype-name key as own, JSON-serializable data', () => {
    // Assignment would hit the `__proto__` setter and drop the value; the
    // helper must store an own data property that survives JSON.stringify.
    const next = setValueAtPath({}, ['__proto__'], { a: 1 });
    // A string compare avoids the `{ __proto__: … }` object-literal trap (which
    // would set the prototype rather than an own key).
    expect(JSON.stringify(next)).toBe('{"__proto__":{"a":1}}');
    expect(Object.hasOwn(next as object, '__proto__')).toBe(true);
    expect(Object.getPrototypeOf(next)).toBe(Object.prototype);
  });

  it('reads and removes prototype-name keys as own data', () => {
    const root = JSON.parse('{"toString":"x"}') as Record<string, unknown>;
    expect(getValueAtPath(root as never, ['toString'])).toBe('x');
    // A non-own inherited name resolves to undefined, not the prototype method.
    expect(getValueAtPath({ a: 1 }, ['toString'])).toBeUndefined();
    expect(removeValueAtPath(root as never, ['toString'])).toEqual({});
  });
});

describe('formatLeafValue', () => {
  it('quotes strings and passes scalars through', () => {
    expect(formatLeafValue('string', 'hi')).toBe('"hi"');
    const s = `multi
    line`;
    expect(formatLeafValue('string', s)).toBe('"multi\\n    line"');
    expect(formatLeafValue('string', s, { preserveStringWhitespace: true })).toBe(`"${s}"`);
    expect(formatLeafValue('number', 42)).toBe('42');
    expect(formatLeafValue('boolean', false)).toBe('false');
    expect(formatLeafValue('null', null)).toBe('null');
  });
});
