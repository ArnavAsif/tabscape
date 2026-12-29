import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

interface Props {
  name?: string;
  children: React.ReactNode;
}

export class WidgetErrorBoundary extends React.Component<Props, State> {
  override state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected widget error' };
  }

  override componentDidCatch(error: Error): void {
    console.error(`[Tabscape] Widget "${this.props.name ?? 'unknown'}" error:`, error);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="p-5 rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-rose-200 dark:border-rose-900/50 text-sm flex flex-col gap-3">
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{this.props.name ?? 'Widget'} ran into a problem</span>
          </div>
          <p className="text-xs opacity-75">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-rose-500 text-white hover:bg-rose-600 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retry widget
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
