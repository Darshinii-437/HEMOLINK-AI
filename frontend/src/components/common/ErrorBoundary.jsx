import React from 'react';
import { AlertCircle, RefreshCw, Home, ShieldAlert } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('HEMO LINK ErrorBoundary caught a rendering error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.reload();
  };

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6">
          <div className="max-w-xl w-full bg-white rounded-2xl border border-red-200 shadow-xl p-6 md:p-8 space-y-6">
            <div className="flex items-center space-x-3 text-red-600">
              <div className="p-3 bg-red-100 rounded-xl">
                <ShieldAlert className="w-8 h-8 text-red-600" />
              </div>
              <div>
                <span className="text-[10px] font-bold tracking-wider uppercase text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200">
                  HEMO LINK Safe Mode
                </span>
                <h2 className="text-xl font-bold text-slate-800 mt-0.5">
                  Module UI Temporarily Interrupted
                </h2>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              An unexpected display issue occurred while rendering this medical coordination view. 
              The emergency database and background services remain active and unaffected.
            </p>

            {this.state.error && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <p className="text-[11px] font-mono text-red-600 break-words">
                  {this.state.error.toString()}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                onClick={this.handleReload}
                className="px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload Module</span>
              </button>
              <button
                onClick={this.handleReset}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all"
              >
                Try Re-rendering
              </button>
              <a
                href="/"
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-all flex items-center space-x-2"
              >
                <Home className="w-4 h-4" />
                <span>Return to Home</span>
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
