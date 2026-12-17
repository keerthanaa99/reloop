import { Component } from 'react';
import Button from './Button.jsx';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error, info) {
    console.error('Uncaught UI error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
          <section
            role="alert"
            className="w-full max-w-md rounded-xl border border-rose-200 bg-white p-6 text-center shadow-sm"
          >
            <h1 className="text-xl font-semibold text-slate-900">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-slate-600">{this.state.message}</p>
            <div className="mt-5 flex justify-center gap-3">
              <Button onClick={this.handleReload}>Reload Page</Button>
              <Button
                variant="secondary"
                onClick={() => {
                  window.location.assign('/');
                }}
              >
                Go to Dashboard
              </Button>
            </div>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
