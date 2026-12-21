/*
 * The framework-free part of the library: nothing here imports Next.js, hls.js or xterm.
 * apps/auth-theme (a Vite bundle served by the identity server) imports from this entry.
 */
export { cn } from "./lib/cn";
export { Button, buttonVariants, Spinner, type ButtonProps } from "./components/button";
export { Checkbox, CheckboxOption } from "./components/checkbox";
export { Field, Input, inputVariants } from "./components/input";
export { Logo, LogoMark, Wordmark, type LogoSize, type LogoSurface } from "./components/logo";
export { OtpInput } from "./components/otp-input";
export { SegmentedNav, SegmentedNavLink } from "./components/segmented-control";
export { Prompt, TerminalOutput } from "./components/terminal/terminal-output";
export { Presence, Reveal, Stagger, prefersReducedMotion, useReducedMotion } from "./motion";
