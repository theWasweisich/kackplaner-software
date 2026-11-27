import { ErrorBoundary as ReactErrorBoundary, type FallbackProps } from 'react-error-boundary';
import { useLocation } from "react-router-dom";
import type {ReactNode} from "react";

function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
    return (
        <div role="alert">
            <h2>Something went wrong</h2>
            <pre>{error instanceof Error ? error.message : String(error)}</pre>
            <button onClick={resetErrorBoundary}>Try again</button>
        </div>
    )
}

export function ErrorBoundary({ children }: { children: ReactNode }) {
    const { pathname } = useLocation();

    return (
        <ReactErrorBoundary
            FallbackComponent={ErrorFallback}
            resetKeys={[pathname]}
            onError={(error, info) => console.error("Caught render error:", error, info)}
        >
            {children}
        </ReactErrorBoundary>
    )
}