import React from 'react';

interface FirebaseErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  FirebaseErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): FirebaseErrorBoundaryState {
    let display = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(display) as { error?: string; operationType?: string; path?: string };
      if (parsed && parsed.error) {
        display = `Database ${parsed.operationType || 'operation'} failed (${parsed.path || 'record'}): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: display };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] dark:bg-[#101B18] text-[#343B39] dark:text-[#F1F5F2] p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#1A2924] border border-[#E4E9E5] dark:border-[#30443B] rounded-2xl p-6 shadow-sm flex flex-col gap-4 text-center">
            <h1 className="font-display font-bold text-xl text-[#153B35] dark:text-[#F1F5F2]">
              Something went wrong
            </h1>
            <p className="font-body text-sm text-[#737D78] dark:text-[#A6B4AC] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-xl bg-[#247A64] hover:bg-[#153B35] dark:bg-[#55B89A] dark:hover:bg-[#86CDB2] text-white dark:text-[#0C1714] font-label text-sm font-semibold transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
