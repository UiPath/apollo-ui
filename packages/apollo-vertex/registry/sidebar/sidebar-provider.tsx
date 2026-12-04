"use client";

import * as React from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

const SIDEBAR_COOKIE_NAME = "sidebar_state";
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
const SIDEBAR_WIDTH = "16rem";
const SIDEBAR_WIDTH_ICON = "3rem";
const SIDEBAR_KEYBOARD_SHORTCUT = "b";

/** Parse a CSS length value (e.g. "280px", "16rem") to pixels */
function parseCssLengthToPx(value: string): number {
  const num = Number.parseFloat(value);
  if (Number.isNaN(num)) return 0;
  if (value.includes("rem")) {
    const rootFontSize =
      typeof document === "undefined"
        ? 16
        : Number.parseFloat(
            getComputedStyle(document.documentElement).fontSize,
          );
    return num * rootFontSize;
  }
  return num;
}

type SidebarContextProps = {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
  /** Resolved expanded width in pixels (for framer-motion animations) */
  sidebarWidthPx: number;
  /** Resolved collapsed icon width in pixels (for framer-motion animations) */
  sidebarWidthIconPx: number;
  /** True when the latest open state change came from the keyboard shortcut */
  toggledByShortcut: boolean;
};

const SidebarContext = React.createContext<SidebarContextProps | null>(null);

export function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }

  return context;
}

/**
 * This provider only *writes* `sidebar_state`. Reading it back is the consumer's
 * job: a server component passes the cookie in as `defaultOpen`, and an app with
 * no server render has to read it on the client and do the same. Without that,
 * `defaultOpen` always wins and the collapsed state does not survive a reload.
 */
export function SidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange: setOpenProp,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = React.useState(false);

  // This is the internal state of the sidebar.
  // We use openProp and setOpenProp for control from outside the component.
  const [_open, _setOpen] = React.useState(defaultOpen);
  const [toggledByShortcut, setToggledByShortcut] = React.useState(false);
  const open = openProp ?? _open;
  function applyOpen(value: boolean | ((value: boolean) => boolean)) {
    const openState = typeof value === "function" ? value(open) : value;
    if (setOpenProp) {
      setOpenProp(openState);
    } else {
      _setOpen(openState);
    }

    // eslint-disable-next-line unicorn/no-document-cookie -- Standard shadcn pattern for persisting sidebar state
    document.cookie = `${SIDEBAR_COOKIE_NAME}=${openState}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}; samesite=lax`;
  }

  function setOpen(value: boolean | ((value: boolean) => boolean)) {
    setToggledByShortcut(false);
    applyOpen(value);
  }

  // Resolve CSS width values to pixels, accounting for style overrides from consumers
  /* oxlint-disable typescript-eslint(no-unsafe-type-assertion) -- CSS custom property access */
  const mergedStyle = {
    "--sidebar-width": SIDEBAR_WIDTH,
    "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
    ...style,
  } as Record<string, string> & React.CSSProperties;
  /* oxlint-enable typescript-eslint(no-unsafe-type-assertion) */

  const sidebarWidthPx = parseCssLengthToPx(
    mergedStyle["--sidebar-width"] ?? SIDEBAR_WIDTH,
  );
  const sidebarWidthIconPx = parseCssLengthToPx(
    mergedStyle["--sidebar-width-icon"] ?? SIDEBAR_WIDTH_ICON,
  );

  // Helper to toggle the sidebar.
  function toggleSidebar() {
    return isMobile ? setOpenMobile((prev) => !prev) : setOpen((prev) => !prev);
  }

  // Adds a keyboard shortcut to toggle the sidebar.
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === SIDEBAR_KEYBOARD_SHORTCUT &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault();
        if (isMobile) {
          setOpenMobile((prev) => !prev);
        } else {
          setToggledByShortcut(true);
          applyOpen((prev) => !prev);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // oxlint-disable-next-line react-hooks(exhaustive-deps) -- React Compiler handles function memoization
  }, [isMobile, applyOpen]);

  // We add a state so that we can do data-state="expanded" or "collapsed".
  // This makes it easier to style the sidebar with Tailwind classes.
  const state = open ? "expanded" : "collapsed";

  const contextValue: SidebarContextProps = {
    state,
    open,
    setOpen,
    isMobile,
    openMobile,
    setOpenMobile,
    toggleSidebar,
    sidebarWidthPx,
    sidebarWidthIconPx,
    toggledByShortcut,
  };

  return (
    <SidebarContext.Provider value={contextValue}>
      <TooltipProvider delayDuration={0}>
        <div
          data-slot="sidebar-wrapper"
          /* oxlint-disable typescript-eslint(no-unsafe-type-assertion) -- CSS custom properties not in React.CSSProperties */
          style={
            {
              "--sidebar-width": SIDEBAR_WIDTH,
              "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
              ...style,
            } as React.CSSProperties
          }
          /* oxlint-enable typescript-eslint(no-unsafe-type-assertion) */
          className={cn(
            "group/sidebar-wrapper has-data-[variant=inset]:bg-sidebar flex min-h-svh w-full",
            className,
          )}
          {...props}
        >
          {children}
        </div>
      </TooltipProvider>
    </SidebarContext.Provider>
  );
}
