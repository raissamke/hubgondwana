import { useCallback, useRef, useState } from "react";

/**
 * Hook that tracks whether a scrollable container has been scrolled to the bottom.
 * Returns a ref to attach to the scrollable element and a boolean indicating completion.
 */
export function useScrollCompletion(threshold = 50) {
  const [hasScrolledToEnd, setHasScrolledToEnd] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const handleScroll = useCallback(() => {
    const el = ref.current;
    if (!el) return;

    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom <= threshold) {
      setHasScrolledToEnd(true);
    }
  }, [threshold]);

  const reset = useCallback(() => setHasScrolledToEnd(false), []);

  return { ref, hasScrolledToEnd, handleScroll, reset };
}
