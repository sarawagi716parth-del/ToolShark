import { Component, type ComponentType, type ErrorInfo, type ReactNode } from 'react';

export interface ToolErrorBoundaryProps {
  children: ReactNode;
}

export interface ToolErrorBoundaryState {
  hasError: boolean;
}

/**
 * Error boundary wrapping each interactive tool island so unexpected runtime
 * exceptions display a privacy-safe recovery panel instead of a blank screen.
 */
export class ToolErrorBoundary extends Component<
  ToolErrorBoundaryProps,
  ToolErrorBoundaryState
> {
  state: ToolErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ToolErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Tool render error:', error, info);
  }

  handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-6 text-center space-y-3"
        >
          <p className="text-sm font-medium text-red-900">
            Something went wrong in this tool. Your files never left your device.
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center justify-center rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            Reload the tool
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function withToolErrorBoundary<P extends object>(
  WrappedComponent: ComponentType<P>
): ComponentType<P> {
  function SafeTool(props: P) {
    return (
      <ToolErrorBoundary>
        <WrappedComponent {...props} />
      </ToolErrorBoundary>
    );
  }
  SafeTool.displayName = `SafeTool(${
    WrappedComponent.displayName || WrappedComponent.name || 'Tool'
  })`;
  return SafeTool;
}

export default ToolErrorBoundary;
