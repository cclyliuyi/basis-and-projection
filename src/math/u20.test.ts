import { describe, expect, it } from 'vitest';
import {
  addGraphEdge,
  addGraphNode,
  BLIND_TEST_CASES,
  createInitialEditableGraph,
  deserializeGraph,
  exportBlindTestMarkdown,
  removeGraphNode,
  serializeGraph,
  validateGraph,
} from './u20';

describe('U20 isomorphism graph workbench and blind tests', () => {
  it('validates default 20-chapter graph and supports add/remove with edge cascade', () => {
    const g0 = createInitialEditableGraph();
    expect(g0.nodes.length).toBe(20);
    expect(validateGraph(g0).valid).toBe(true);

    const g1 = addGraphNode(g0, {
      id: 'X01',
      label: '扩散模型',
      x: 500,
      y: 50,
      primaryIdea: 'M7',
      act: 5,
    });
    const g2 = addGraphEdge(g1, {
      source: 'X01',
      target: 'U15',
      idea: 'M7',
      relation: '由粗到细多尺度去噪',
    });
    expect(g2.nodes.length).toBe(21);
    expect(g2.edges.length).toBe(g0.edges.length + 1);

    const g3 = removeGraphNode(g2, 'X01');
    expect(g3.nodes.length).toBe(20);
    expect(g3.edges.length).toBe(g0.edges.length);
  });

  it('round-trips JSON serialization and rejects broken edge references', () => {
    const g = createInitialEditableGraph();
    const ok = deserializeGraph(serializeGraph(g));
    expect(ok.ok).toBe(true);

    const bad = deserializeGraph('{"nodes":[{"id":"A","label":"n","x":0,"y":0,"primaryIdea":"M1","act":1}],"edges":[{"source":"A","target":"MISSING","idea":"M1","relation":"x"}]}');
    expect(bad.ok).toBe(false);
  });

  it('includes 3 blind test cases and exports markdown report', () => {
    expect(BLIND_TEST_CASES.length).toBe(3);
    const md = exportBlindTestMarkdown(BLIND_TEST_CASES[0].title, BLIND_TEST_CASES[0].steps);
    expect(md).toContain('LoRA');
    expect(md).toContain('RoPE');
  });
});
