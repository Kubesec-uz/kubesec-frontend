"use client";

import "@xterm/xterm/css/xterm.css";
import { color } from "@kubesec/tokens";
import { useEffect, useRef } from "react";
import { cn } from "../../lib/cn";
import type { TerminalSocket } from "./mock-socket";

/** xterm.js colours taken from the design's terminal blocks. */
const THEME = {
  background: color.bg.code,
  foreground: color.text.body,
  cursor: color.brand.accent,
  cursorAccent: color.bg.code,
  selectionBackground: color.border.accent,
  blue: color.brand.accent,
  brightBlue: color.brand.accentHover,
  green: color.brand.greenLight,
  brightGreen: color.brand.green,
  yellow: color.status.warning,
  brightYellow: color.text.warningLight,
  red: color.status.danger,
  brightRed: color.text.dangerLight,
  white: color.text.body,
  brightWhite: color.text.primary,
  black: color.bg.base,
  brightBlack: color.text.subtle,
};

/**
 * Interactive terminal (xterm.js). `connect` returns the socket: the lab gateway's (an adapter
 * over `WebSocket` in the web app) or `createMockShellSocket(...)` for the design gallery.
 * Loaded on the client only, since xterm.js needs the DOM.
 */
export function XtermTerminal({
  connect,
  label,
  fontSize = 14,
  lineHeight = 1.25,
  className,
}: {
  connect: () => TerminalSocket;
  /** Accessible name, e.g. "Lab terminali". */
  label: string;
  fontSize?: number;
  /** Multiple of the cell height (xterm); about 1.4 gives the lab design's 24.5px lines. */
  lineHeight?: number;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  // Keep the latest connect function without re-creating the terminal on every render.
  const connectRef = useRef(connect);
  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    void (async () => {
      const [{ Terminal }, { FitAddon }] = await Promise.all([
        import("@xterm/xterm"),
        import("@xterm/addon-fit"),
      ]);
      if (disposed || !host.current) return;

      const fontFamily = getComputedStyle(host.current).fontFamily;
      const term = new Terminal({
        theme: THEME,
        fontFamily,
        fontSize,
        lineHeight,
        cursorBlink: true,
        convertEol: false,
        screenReaderMode: true,
      });
      const fit = new FitAddon();
      term.loadAddon(fit);
      term.open(host.current);
      fit.fit();

      const socket = connectRef.current();
      const onMessage = (e: { data: string }) => term.write(e.data);
      socket.addEventListener("message", onMessage);
      const input = term.onData((data) => socket.send(data));
      socket.resize?.(term.cols, term.rows);
      const resized = term.onResize(({ cols, rows }) => socket.resize?.(cols, rows));
      const resize = new ResizeObserver(() => fit.fit());
      resize.observe(host.current);

      cleanup = () => {
        resize.disconnect();
        resized.dispose();
        input.dispose();
        socket.removeEventListener("message", onMessage as never);
        socket.close();
        term.dispose();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [fontSize, lineHeight]);

  // The padding sits on the outer box: FitAddon measures the host's full height and does not
  // subtract the host's own padding, so a padded host gets too many rows and overflows.
  // data-terminal: the box, there before xterm (loaded on demand) draws into it (browser tests).
  return (
    <div
      data-terminal=""
      role="region"
      aria-label={label}
      className={cn("bg-code h-full min-h-[240px] w-full p-4 font-mono", className)}
    >
      <div ref={host} className="size-full" />
    </div>
  );
}
