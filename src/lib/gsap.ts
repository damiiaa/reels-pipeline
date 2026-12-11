import {useMemo} from "react";
import {useCurrentFrame, useVideoConfig} from "remotion";
import gsap from "gsap";

/**
 * GSAP controlat per fotogrames: el timeline està en pausa i es fa seek() al
 * temps actual, així el resultat és determinista en el render.
 *
 *   const v = useGsapTimeline({n: 0}, (tl, t) => tl.to(t, {n: 100, duration: 2}));
 *   v.n  // valor al fotograma actual
 */
export function useGsapTimeline<T extends object>(
  initial: T,
  build: (tl: gsap.core.Timeline, target: T) => void,
): T {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {tl, target} = useMemo(() => {
    const target = {...initial};
    const tl = gsap.timeline({paused: true});
    build(tl, target);
    return {tl, target};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  tl.seek(frame / fps, false);
  return target;
}
