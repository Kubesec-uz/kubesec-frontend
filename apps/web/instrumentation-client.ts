import { startRouteProgress } from "@kubesec/ui/route-progress";

/** Next calls this when a client-side navigation starts: the top progress bar begins. */
export function onRouterTransitionStart(url: string) {
  startRouteProgress(url);
}
