"use client";
import * as React from "react";
import { APP_NAME } from "@/constants/app";
/**
 * Keeps `document.title` in sync with a loaded public record (supplier,
 * industry, part). Static route metadata provides the title before load.
 */
export function useDocumentTitle(title) {
    React.useEffect(() => {
        if (!title)
            return;
        const previous = document.title;
        document.title = `${title} · ${APP_NAME}`;
        return () => {
            document.title = previous;
        };
    }, [title]);
}
