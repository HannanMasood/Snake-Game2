import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled app error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  public render() {
    if (this.state.hasError) {
      let friendly = 'Something interrupted the view. You can try reloading this screen.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'Your account does not have permission to access that record right now.';
      }
      return (
        <div className="min-h-screen bg-[#F6F8F6] text-[#1A2621] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E2E8E4] rounded-2xl p-6 text-center space-y-4">
            <h1 className="text-xl font-semibold">Pause and try again</h1>
            <p className="text-sm text-[#55665E] leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#236B5E] text-white text-sm font-medium hover:bg-[#1B544A] transition-colors cursor-pointer"
            >
              Return to app
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
