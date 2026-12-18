/**
 * Shared IntersectionObservers for elements that wait to be seen (<Reveal>, <CountUp>,
 * <TypeLines>), one per distance instead of one per element. Each callback runs once:
 * - `whenVisible`: the element's top has come 8 % above the bottom of the window;
 * - `whenNear`: the element is less than a quarter of the window below it (time to put it into
 *   its starting state while nobody sees it).
 * A share of the element as the threshold would never be reached by an element much taller than
 * the window, so the threshold is 0 and the margin does the work.
 */
type Callback = () => void;

const MARGINS = { visible: "0px 0px -8% 0px", near: "0px 0px 25% 0px" } as const;
type Distance = keyof typeof MARGINS;

const waiting: Record<Distance, Map<Element, Callback>> = { visible: new Map(), near: new Map() };
const observers: Partial<Record<Distance, IntersectionObserver>> = {};

function observer(distance: Distance): IntersectionObserver {
  observers[distance] ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const callback = waiting[distance].get(entry.target);
        unwatch(distance, entry.target);
        callback?.();
      }
    },
    { threshold: 0, rootMargin: MARGINS[distance] },
  );
  return observers[distance];
}

function watch(distance: Distance, element: Element, callback: Callback): () => void {
  // Without IntersectionObserver (old browsers, test DOMs) everything counts as seen at once.
  if (typeof IntersectionObserver === "undefined") {
    callback();
    return () => {};
  }
  waiting[distance].set(element, callback);
  observer(distance).observe(element);
  return () => unwatch(distance, element);
}

function unwatch(distance: Distance, element: Element) {
  waiting[distance].delete(element);
  observers[distance]?.unobserve(element);
}

export const whenVisible = (element: Element, callback: Callback) =>
  watch("visible", element, callback);

export const whenNear = (element: Element, callback: Callback) => watch("near", element, callback);
