import { useEffect, useRef, useState } from "react";

/** Quicker than this, and the loading state never shows: the content just fades in */
const SHOW_AFTER_MS = 250;
/** Once shown, it stays at least this long (about one breath of the breathing dot), so it never flickers */
const SHOW_AT_LEAST_MS = 900;

/**
 * Whether to show a loading state, so it never flashes up for a split second. Pass whether the thing is
 * still loading; this turns true only if loading takes longer than a quarter of a second, and once true
 * it stays true for at least 0.9 seconds, even if loading has finished, before handing over to the content.
 *
 * While loading but before it's shown, show nothing in its place (keeping the same height), not the content.
 */
export function useCalmLoading(loading: boolean) {
  const [showing, setShowing] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    if (loading && !showing) {
      const timer = setTimeout(() => {
        shownAt.current = Date.now();
        setShowing(true);
      }, SHOW_AFTER_MS);
      return () => clearTimeout(timer);
    }
    if (!loading && showing) {
      const left = SHOW_AT_LEAST_MS - (Date.now() - shownAt.current);
      const timer = setTimeout(() => setShowing(false), Math.max(0, left));
      return () => clearTimeout(timer);
    }
  }, [loading, showing]);

  return showing;
}
