"use client";
import * as React from "react";
import { useToast } from "@/components/common/Toast";
import { getErrorMessage, isAbortError, isApiClientError } from "@/lib/errors";
import * as notificationService from "@/services/notification.service";
import { useAuth } from "./AuthProvider";
/** Section 19: poll every 30 seconds and on window focus while authenticated. */
export const NOTIFICATION_POLL_INTERVAL_MS = 30_000;
const INITIAL_STATE = {
    ownerId: null,
    phase: "idle",
    items: [],
    unreadCount: 0,
    error: null,
};
/** Stable empty list so derived context values do not change identity every render. */
const NO_NOTIFICATIONS = [];
const NotificationContext = React.createContext(null);
function isUnauthorized(error) {
    return isApiClientError(error) && error.status === 401;
}
/**
 * In-app notifications (section 19). Fetches GET /notifications on sign-in,
 * every 30 seconds while the tab is visible, and on window focus. Resets
 * implicitly on logout because state is keyed by the authenticated user id.
 */
export function NotificationProvider({ children }) {
    const { user, isAuthenticated, isDemo } = useAuth();
    const { toast } = useToast();
    const userId = isAuthenticated ? (user?._id ?? null) : null;
    const live = isAuthenticated && !isDemo && userId !== null;
    const [state, setState] = React.useState(INITIAL_STATE);
    const [pendingIds, setPendingIds] = React.useState(() => new Set());
    const [isMarkingAll, setIsMarkingAll] = React.useState(false);
    const [isRefreshing, setIsRefreshing] = React.useState(false);
    /* Initial load + polling + focus refresh. setState only runs after an await. */
    React.useEffect(() => {
        if (!live || !userId)
            return;
        const controller = new AbortController();
        let disposed = false;
        let polling = false;
        const load = async () => {
            try {
                const result = await notificationService.listNotifications({ signal: controller.signal });
                if (disposed)
                    return;
                setState({
                    ownerId: userId,
                    phase: "ready",
                    items: Array.isArray(result.data) ? result.data : [],
                    unreadCount: typeof result.unreadCount === "number" ? result.unreadCount : 0,
                    error: null,
                });
            }
            catch (error) {
                if (disposed || isAbortError(error))
                    return;
                setState((previous) => {
                    // A failed background poll keeps the last good snapshot; only a
                    // first load (or a retry after an error) surfaces the error state.
                    if (previous.ownerId === userId && previous.phase === "ready")
                        return previous;
                    return {
                        ownerId: userId,
                        phase: "error",
                        items: [],
                        unreadCount: 0,
                        error: getErrorMessage(error, "Could not load notifications."),
                    };
                });
            }
        };
        const loadInBackground = async () => {
            if (polling || controller.signal.aborted)
                return;
            polling = true;
            try {
                await load();
            }
            finally {
                polling = false;
            }
        };
        void load();
        const intervalId = window.setInterval(() => {
            if (document.visibilityState === "visible")
                void loadInBackground();
        }, NOTIFICATION_POLL_INTERVAL_MS);
        const handleFocus = () => {
            void loadInBackground();
        };
        const handleVisibility = () => {
            if (document.visibilityState === "visible")
                void loadInBackground();
        };
        window.addEventListener("focus", handleFocus);
        document.addEventListener("visibilitychange", handleVisibility);
        return () => {
            disposed = true;
            controller.abort();
            window.clearInterval(intervalId);
            window.removeEventListener("focus", handleFocus);
            document.removeEventListener("visibilitychange", handleVisibility);
        };
    }, [live, userId]);
    const belongsToUser = userId !== null && state.ownerId === userId;
    const visible = live && belongsToUser;
    const notifications = React.useMemo(() => (visible ? state.items : NO_NOTIFICATIONS), [state.items, visible]);
    const unreadCount = visible ? state.unreadCount : 0;
    const error = visible && state.phase === "error" ? state.error : null;
    const isLoading = live && !belongsToUser;
    const refresh = React.useCallback(async () => {
        if (!live || !userId)
            return;
        setIsRefreshing(true);
        try {
            const result = await notificationService.listNotifications();
            setState({
                ownerId: userId,
                phase: "ready",
                items: Array.isArray(result.data) ? result.data : [],
                unreadCount: typeof result.unreadCount === "number" ? result.unreadCount : 0,
                error: null,
            });
        }
        catch (caught) {
            if (isAbortError(caught))
                return;
            setState((previous) => ({
                ownerId: userId,
                phase: "error",
                items: previous.ownerId === userId ? previous.items : [],
                unreadCount: previous.ownerId === userId ? previous.unreadCount : 0,
                error: getErrorMessage(caught, "Could not load notifications."),
            }));
        }
        finally {
            setIsRefreshing(false);
        }
    }, [live, userId]);
    const markRead = React.useCallback(async (id) => {
        if (!live || !userId)
            return;
        const target = state.items.find((item) => item._id === id);
        if (!target || target.isRead)
            return;
        setState((previous) => {
            if (previous.ownerId !== userId)
                return previous;
            return {
                ...previous,
                items: previous.items.map((item) => (item._id === id ? { ...item, isRead: true } : item)),
                unreadCount: Math.max(0, previous.unreadCount - 1),
            };
        });
        setPendingIds((previous) => new Set(previous).add(id));
        try {
            await notificationService.markNotificationRead(id);
        }
        catch (caught) {
            if (isAbortError(caught))
                return;
            setState((previous) => {
                if (previous.ownerId !== userId)
                    return previous;
                return {
                    ...previous,
                    items: previous.items.map((item) => (item._id === id ? { ...item, isRead: false } : item)),
                    unreadCount: previous.unreadCount + 1,
                };
            });
            if (!isUnauthorized(caught)) {
                toast({
                    tone: "error",
                    title: "Could not mark notification as read",
                    description: getErrorMessage(caught),
                });
            }
        }
        finally {
            setPendingIds((previous) => {
                const next = new Set(previous);
                next.delete(id);
                return next;
            });
        }
    }, [live, state.items, toast, userId]);
    const markAllRead = React.useCallback(async () => {
        if (!live || !userId || isMarkingAll || unreadCount === 0)
            return;
        setIsMarkingAll(true);
        try {
            await notificationService.markAllNotificationsRead();
            setState((previous) => {
                if (previous.ownerId !== userId)
                    return previous;
                return {
                    ...previous,
                    items: previous.items.map((item) => ({ ...item, isRead: true })),
                    unreadCount: 0,
                };
            });
            toast({ tone: "success", title: "All notifications marked as read" });
        }
        catch (caught) {
            if (isAbortError(caught))
                return;
            if (!isUnauthorized(caught)) {
                toast({
                    tone: "error",
                    title: "Could not mark notifications as read",
                    description: getErrorMessage(caught),
                });
            }
        }
        finally {
            setIsMarkingAll(false);
        }
    }, [isMarkingAll, live, toast, unreadCount, userId]);
    const value = React.useMemo(() => ({
        notifications,
        unreadCount,
        isLoading,
        isRefreshing,
        isMarkingAll,
        isDemo: isAuthenticated && isDemo,
        error,
        pendingIds,
        refresh,
        markRead,
        markAllRead,
    }), [
        notifications,
        unreadCount,
        isLoading,
        isRefreshing,
        isMarkingAll,
        isAuthenticated,
        isDemo,
        error,
        pendingIds,
        refresh,
        markRead,
        markAllRead,
    ]);
    return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
export function useNotifications() {
    const context = React.useContext(NotificationContext);
    if (!context) {
        throw new Error("useNotifications must be used inside <NotificationProvider> (mounted by AppProviders in src/app/layout.tsx).");
    }
    return context;
}
