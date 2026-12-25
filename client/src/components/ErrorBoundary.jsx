import { Component } from "react";

// Shows a message instead of a blank page; React needs a class for this
class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-4 text-center">
        <h1 className="text-xl font-medium text-slate-900">
          Something went wrong
        </h1>
        <p className="text-sm text-slate-500">
          Your files are safe. Reload the page to continue.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-lg bg-[#27c45e] hover:bg-[#20a74e] text-white text-sm font-medium transition"
        >
          Reload
        </button>
      </div>
    );
  }
}

export default ErrorBoundary;
