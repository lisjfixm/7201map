import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface BoundaryState {
  errorMessage: string | null;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { errorMessage: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { errorMessage: error.message || '發生未預期的介面錯誤' };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error message is captured in state for user-visible recovery UI
  }

  render() {
    if (this.state.errorMessage) {
      return (
        <div className="flex h-[100dvh] w-full items-center justify-center bg-[#0b0c0e] p-6 text-[#e4e4e7]">
          <div className="max-w-md rounded-lg border border-[#3a3f4a] bg-[#14171d] p-5 text-center space-y-3">
            <h1 className="text-sm font-semibold text-[#f4f4f5]">場景載入發生異常</h1>
            <p className="text-xs text-[#9ca3af] leading-relaxed">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-3.5 py-1.5 rounded bg-[#2c5248] hover:bg-[#366559] text-xs font-medium text-[#f4f4f5] cursor-pointer"
            >
              重新整理
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);
