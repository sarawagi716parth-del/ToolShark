import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToolErrorBoundary } from './ToolErrorBoundary';

function GoodChild() {
  return createElement('div', null, 'Tool workspace active');
}

function findButton(node: unknown): { onClick?: () => void } | null {
  if (!node || typeof node !== 'object') return null;
  const el = node as ReactElement<{
    children?: unknown;
    onClick?: () => void;
  }>;
  if (el.type === 'button' && typeof el.props?.onClick === 'function') {
    return el.props;
  }
  const children = el.props?.children;
  if (Array.isArray(children)) {
    for (const child of children) {
      const found = findButton(child);
      if (found) return found;
    }
  } else if (children) {
    return findButton(children);
  }
  return null;
}

describe('ToolErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders fallback notice when a child throws, logs to console only, and re-renders child on reload', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const boundary = new ToolErrorBoundary({
      children: createElement(GoodChild),
    });

    // Normal render renders the child
    expect(renderToStaticMarkup(boundary.render() as ReactElement)).toContain(
      'Tool workspace active'
    );

    // Simulate React error capture
    const err = new Error('Simulated crash');
    boundary.state = ToolErrorBoundary.getDerivedStateFromError();
    boundary.componentDidCatch(err, { componentStack: '\n    at ExplodingChild' });
    expect(consoleSpy).toHaveBeenCalledWith(
      'Tool render error:',
      err,
      expect.objectContaining({ componentStack: expect.any(String) })
    );

    const fallbackTree = boundary.render();
    const html = renderToStaticMarkup(fallbackTree as ReactElement);
    expect(html).toContain(
      'Something went wrong in this tool. Your files never left your device.'
    );
    expect(html).toContain('Reload the tool');

    // Simulate clicking "Reload the tool" resetting state via setState
    boundary.setState = (updater) => {
      const next =
        typeof updater === 'function'
          ? updater(boundary.state, boundary.props)
          : updater;
      boundary.state = { ...boundary.state, ...next };
    };
    const btn = findButton(fallbackTree);
    expect(btn?.onClick).toBeTypeOf('function');
    btn?.onClick?.();

    expect(boundary.state.hasError).toBe(false);
    expect(renderToStaticMarkup(boundary.render() as ReactElement)).toContain(
      'Tool workspace active'
    );
  });
});
