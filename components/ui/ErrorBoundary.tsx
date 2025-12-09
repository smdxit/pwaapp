
import React, { Component, ErrorInfo, ReactNode } from "react";
import { Button } from "./Button";
import { analytics } from "../../shared/lib/analytics";
import { AlertTriangle } from "lucide-react";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    analytics.track('error_boundary_triggered', {
        message: error.message,
        stack: errorInfo.componentStack
    });
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center bg-nutriqs-alabaster p-6">
          <div className="bg-white p-8 rounded-3xl shadow-xl text-center max-w-sm w-full">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-500">
                <AlertTriangle size={32} />
            </div>
            <h1 className="text-xl font-bold text-nutriqs-charcoal mb-2">Something went wrong</h1>
            <p className="text-gray-500 text-sm mb-6">
              We encountered an unexpected error. Our engineering team has been notified.
            </p>
            <Button onClick={this.handleReset} fullWidth variant="primary">
              Reload Application
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
