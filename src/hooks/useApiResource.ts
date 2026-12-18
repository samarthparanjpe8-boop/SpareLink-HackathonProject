"use client";

import * as React from "react";

import { getErrorMessage, isAbortError, isApiClientError } from "@/lib/errors";

export interface ApiResource<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  /** HTTP status of the failure when it came from the API (0 for network errors). */
  errorStatus: number | null;
  reload: () => void;
}

interface ResourceState<T> {
  token: string;
  ok: boolean;
  data: T | null;
  error: string | null;
  errorStatus: number | null;
}

export interface UseApiResourceOptions {
  /** When false the request is deferred (e.g. while a dependency resolves). */
  enabled?: boolean;
  fallbackMessage?: string;
}

/**
 * Small client-side data loader for public views.
 *
 * - `key` identifies the request; when it changes (filters, page, id) the
 *   previous result is cleared and a new request starts.
 * - `loader` is always read through a ref, so callers do not need to memoise it.
 * - Aborts in-flight requests on unmount or when the key changes.
 * - Never calls setState synchronously inside the effect.
 */
export function useApiResource<T>(
  key: string,
  loader: (signal: AbortSignal) => Promise<T>,
  options: UseApiResourceOptions = {},
): ApiResource<T> {
  const { enabled = true, fallbackMessage = "Could not load data. Please try again." } = options;
  const [reloadKey, setReloadKey] = React.useState(0);
  const token = enabled ? `${key}#${reloadKey}` : "";

  const [state, setState] = React.useState<ResourceState<T>>({
    token: "",
    ok: false,
    data: null,
    error: null,
    errorStatus: null,
  });

  const loaderRef = React.useRef(loader);
  const fallbackRef = React.useRef(fallbackMessage);

  React.useEffect(() => {
    loaderRef.current = loader;
    fallbackRef.current = fallbackMessage;
  }, [loader, fallbackMessage]);

  React.useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    let cancelled = false;

    const run = async () => {
      try {
        const data = await loaderRef.current(controller.signal);
        if (cancelled) return;
        setState({ token, ok: true, data, error: null, errorStatus: null });
      } catch (error) {
        if (cancelled || isAbortError(error)) return;
        setState({
          token,
          ok: false,
          data: null,
          error: getErrorMessage(error, fallbackRef.current),
          errorStatus: isApiClientError(error) ? error.status : null,
        });
      }
    };

    void run();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [token]);

  const reload = React.useCallback(() => {
    setReloadKey((value) => value + 1);
  }, []);

  const isCurrent = token !== "" && state.token === token;
  return {
    data: isCurrent && state.ok ? state.data : null,
    loading: enabled && !isCurrent,
    error: isCurrent && !state.ok ? state.error : null,
    errorStatus: isCurrent && !state.ok ? state.errorStatus : null,
    reload,
  };
}
