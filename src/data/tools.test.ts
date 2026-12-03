import { describe, expect, it } from 'vitest';
import {
  categories,
  getCategory,
  getTool,
  getToolsByCategory,
  tools,
} from './tools';

describe('tools registry', () => {
  it('has exactly 8 categories with unique slugs and non-empty fields', () => {
    expect(categories).toHaveLength(8);
    const slugs = new Set(categories.map((c) => c.slug));
    expect(slugs.size).toBe(8);
    for (const cat of categories) {
      expect(cat.name.trim().length).toBeGreaterThan(0);
      expect(cat.description.trim().length).toBeGreaterThan(0);
      expect(cat.icon.trim().length).toBeGreaterThan(0);
    }
  });

  it('has exactly 57 tools', () => {
    expect(tools).toHaveLength(57);
  });

  it('references valid categories for every tool', () => {
    const categorySlugs = new Set(categories.map((c) => c.slug));
    for (const tool of tools) {
      expect(categorySlugs.has(tool.category)).toBe(true);
    }
  });

  it('has no duplicate tool slugs', () => {
    const slugs = tools.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(tools.length);
  });

  it('has non-empty names, descriptions, and keywords for every tool', () => {
    for (const tool of tools) {
      expect(tool.name.trim().length).toBeGreaterThan(0);
      expect(tool.description.trim().length).toBeGreaterThan(0);
      expect(tool.keywords.length).toBeGreaterThan(0);
    }
  });

  it('marks the 22 finance, math, health, and everyday tools as live and remaining 35 as coming-soon', () => {
    const liveTools = tools.filter((t) => t.status === 'live');
    const comingSoonTools = tools.filter((t) => t.status === 'coming-soon');
    expect(liveTools).toHaveLength(22);
    expect(comingSoonTools).toHaveLength(35);
    for (const tool of liveTools) {
      expect(['finance', 'math', 'health', 'everyday']).toContain(tool.category);
    }
  });

  it('resolves helpers accurately', () => {
    expect(getCategory('finance')?.name).toBe('Finance');
    expect(getCategory('non-existent')).toBeUndefined();

    expect(getToolsByCategory('finance')).toHaveLength(6);
    expect(getToolsByCategory('math')).toHaveLength(6);
    expect(getToolsByCategory('health')).toHaveLength(5);
    expect(getToolsByCategory('everyday')).toHaveLength(5);
    expect(getToolsByCategory('converters')).toHaveLength(9);
    expect(getToolsByCategory('developer')).toHaveLength(10);
    expect(getToolsByCategory('image')).toHaveLength(7);
    expect(getToolsByCategory('pdf')).toHaveLength(9);
    expect(getToolsByCategory('unknown')).toHaveLength(0);

    expect(getTool('finance', 'emi-calculator')?.name).toBe('EMI Calculator');
    expect(getTool('finance', 'merge-pdf')).toBeUndefined();
    expect(getTool('pdf', 'merge-pdf')?.name).toBe('Merge PDF');
  });
});
