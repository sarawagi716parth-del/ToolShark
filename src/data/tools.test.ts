import { describe, expect, it } from 'vitest';
import {
  categories,
  getCategory,
  getTool,
  getToolsByCategory,
  tools,
} from './tools';

describe('tools registry', () => {
  it('has exactly 7 categories with unique slugs and non-empty fields', () => {
    expect(categories).toHaveLength(7);
    const slugs = new Set(categories.map((c) => c.slug));
    expect(slugs.size).toBe(7);
    expect(getCategory('converters')).toBeUndefined();
    for (const cat of categories) {
      expect(cat.name.trim().length).toBeGreaterThan(0);
      expect(cat.description.trim().length).toBeGreaterThan(0);
      expect(cat.icon.trim().length).toBeGreaterThan(0);
    }
  });

  it('has exactly 44 tools', () => {
    expect(tools).toHaveLength(44);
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

  it('marks the 34 finance, math, health, everyday, image, and pdf tools as live', () => {
    const liveTools = tools.filter((t) => t.status === 'live');
    const comingSoonTools = tools.filter((t) => t.status === 'coming-soon');
    expect(liveTools).toHaveLength(34);
    expect(comingSoonTools).toHaveLength(10);
    for (const tool of liveTools) {
      expect(['finance', 'math', 'health', 'everyday', 'image', 'pdf']).toContain(
        tool.category
      );
    }
  });

  it('resolves helpers and moved tools accurately', () => {
    expect(getCategory('finance')?.name).toBe('Finance');
    expect(getCategory('non-existent')).toBeUndefined();

    expect(getToolsByCategory('finance')).toHaveLength(6);
    expect(getToolsByCategory('math')).toHaveLength(6);
    expect(getToolsByCategory('health')).toHaveLength(5);
    expect(getToolsByCategory('everyday')).toHaveLength(6);
    expect(getToolsByCategory('developer')).toHaveLength(9);
    expect(getToolsByCategory('image')).toHaveLength(5);
    expect(getToolsByCategory('pdf')).toHaveLength(7);
    expect(getToolsByCategory('converters')).toHaveLength(0);

    expect(getTool('finance', 'emi-calculator')?.name).toBe('EMI Calculator');
    expect(getTool('developer', 'color-converter')?.name).toBe('Color Converter');
    expect(getTool('developer', 'px-to-rem-converter')?.name).toBe(
      'PX to REM Converter'
    );
    expect(getTool('everyday', 'cooking-converter')?.name).toBe(
      'Cooking Converter'
    );
    expect(getTool('pdf', 'merge-pdf')?.name).toBe('Merge PDF');
  });
});
