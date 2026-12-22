import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleProp, StyleSheet, useWindowDimensions, View, ViewStyle } from 'react-native';
import Animated, { cubicBezier, useReducedMotion, type CSSAnimationKeyframes } from 'react-native-reanimated';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';

type IconName = React.ComponentProps<typeof Icon>['name'];

export const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
export const EASE_IN_OUT = cubicBezier(0.77, 0, 0.175, 1);

/* ---- Touch ---- */

// Loaded on first use: an installed app built before this package was added keeps working, only without the tick.
let haptics: typeof import('expo-haptics') | null | undefined;
const touch = (use: (h: typeof import('expo-haptics')) => Promise<void>) => {
  if (haptics === undefined) {
    try { haptics = require('expo-haptics'); } catch { haptics = null; }
  }
  if (haptics) use(haptics).catch(() => {});
};
/** A choice clicked into place. */
export const feelTick = () => touch((h) => h.selectionAsync());
/** Something landed: a lamp lit, a bell struck. */
export const feelTap = () => touch((h) => h.impactAsync(h.ImpactFeedbackStyle.Light));
/** Something sent and received. */
export const feelDone = () => touch((h) => h.notificationAsync(h.NotificationFeedbackType.Success));

/** The button around a thing: how often it was pressed, and whether it is held now, so what is inside can answer. */
export const Press = createContext({ beat: 0, held: false });

/* ---- Seen ---- */

type Watcher = () => void;
const Watch = createContext<Set<Watcher> | null>(null);

/** Put around a scrolling page. Call the returned function while it scrolls. */
export function useWatch() {
  const watchers = useRef(new Set<Watcher>()).current;
  const last = useRef(0);
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(settle.current), []);
  const look = useCallback(() => {
    if (watchers.size === 0) return;
    const run = () => { last.current = Date.now(); [...watchers].forEach((watcher) => watcher()); };
    clearTimeout(settle.current);
    // The last look always runs, so what the page stops on is never missed.
    if (Date.now() - last.current > 120) run();
    else settle.current = setTimeout(run, 130);
  }, [watchers]);
  return useMemo(() => ({ watchers, look }), [watchers, look]);
}
export function WatchProvider({ watch, children }: { watch: ReturnType<typeof useWatch>; children: React.ReactNode }) {
  return <Watch.Provider value={watch.watchers}>{children}</Watch.Provider>;
}

/** `seen` is true from the moment the view first comes on screen; `wait` grows down the page, so a full screen starts as a cascade.
 *  With `follow`, `here` also says whether it is on screen now, so what moves without end can rest while nobody sees it. */
export function useSeen(follow = false) {
  const watchers = useContext(Watch);
  const { height } = useWindowDimensions();
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const [seen, setSeen] = useState<{ wait: number } | null>(null);
  const [here, setHere] = useState(false);
  const done = seen !== null && !follow;

  const check = useCallback(() => {
    ref.current?.measureInWindow((_x, y, _w, h) => {
      const inView = h > 0 && y < height * 0.92 && y + h > 0;
      if (follow) setHere(inView);
      // A page that does not report its scrolling shows everything at once.
      if (inView || (h > 0 && !watchers)) setSeen((now) => now ?? { wait: Math.round(Math.min(1, Math.max(0, y / height)) * 260) });
    });
  }, [height, follow, watchers]);
  useEffect(() => {
    if (done || !watchers) return;
    watchers.add(check);
    return () => { watchers.delete(check); };
  }, [done, watchers, check]);

  return { ref, onLayout: check, seen: seen !== null, here, wait: seen?.wait ?? 0 };
}

/* ---- Live icons ---- */

type Move = { frames: CSSAnimationKeyframes; ms: number; origin?: string };
const turn = (deg: number) => ({ transform: [{ rotate: `${deg}deg` }] });
const at = (x: number, y: number) => ({ transform: [{ translateX: x }, { translateY: y }] });
const size = (scale: number) => ({ transform: [{ scale }] });

const MOVES = {
  ring: { ms: 900, origin: 'top', frames: { '0%': turn(0), '15%': turn(18), '32%': turn(-15), '50%': turn(10), '68%': turn(-6), '84%': turn(3), '100%': turn(0) } },
  beat: { ms: 800, frames: { '0%': size(1), '18%': size(1.2), '36%': size(1), '54%': size(1.13), '100%': size(1) } },
  needle: { ms: 900, frames: { '0%': turn(0), '25%': turn(-48), '55%': turn(24), '78%': turn(-9), '100%': turn(0) } },
  spin: { ms: 800, frames: { '0%': turn(0), '100%': turn(360) } },
  cog: { ms: 700, frames: { '0%': turn(0), '100%': turn(90) } },
  hop: { ms: 520, frames: { '0%': at(0, 0), '40%': at(0, -4), '75%': at(0, 1), '100%': at(0, 0) } },
  drop: { ms: 640, origin: 'bottom', frames: { '0%': at(0, 0), '30%': at(0, -7), '60%': at(0, 0), '78%': at(0, -2), '100%': at(0, 0) } },
  onward: { ms: 520, frames: { '0%': at(0, 0), '45%': at(5, 0), '100%': at(0, 0) } },
  fly: { ms: 640, frames: { '0%': at(0, 0), '45%': at(5, -5), '100%': at(0, 0) } },
  page: { ms: 700, frames: { '0%': { transform: [{ perspective: 200 }, { rotateY: '0deg' }] }, '40%': { transform: [{ perspective: 200 }, { rotateY: '-52deg' }] }, '100%': { transform: [{ perspective: 200 }, { rotateY: '0deg' }] } } },
  bloom: { ms: 760, origin: 'bottom', frames: { '0%': { transform: [{ rotate: '0deg' }, { scale: 1 }] }, '20%': { transform: [{ rotate: '-10deg' }, { scale: 0.86 }] }, '60%': { transform: [{ rotate: '6deg' }, { scale: 1.16 }] }, '100%': { transform: [{ rotate: '0deg' }, { scale: 1 }] } } },
  tilt: { ms: 720, frames: { '0%': turn(0), '28%': turn(-11), '62%': turn(9), '100%': turn(0) } },
  blink: { ms: 380, frames: { '0%': { transform: [{ scaleY: 1 }] }, '45%': { transform: [{ scaleY: 0.2 }] }, '100%': { transform: [{ scaleY: 1 }] } } },
  pop: { ms: 480, frames: { '0%': size(0.8), '55%': size(1.16), '100%': size(1) } },
} satisfies Record<string, Move>;

// Each icon moves the way the thing itself moves. The first match wins.
const BY_NAME: [RegExp, keyof typeof MOVES][] = [
  [/^bell/, 'ring'], [/^phone/, 'ring'],
  [/heart/, 'beat'], [/podcast|microphone|forum|chat/, 'beat'],
  [/compass/, 'needle'], [/cog/, 'cog'], [/sunny|^web$|refresh|reset|light-dark/, 'spin'],
  [/marker/, 'drop'], [/email|send|share/, 'fly'],
  [/arrow-right|chevron-right|logout|^play$/, 'onward'], [/^play/, 'beat'],
  [/book|calendar|file|text-box|translate/, 'page'], [/flower/, 'bloom'],
  [/eye/, 'blink'], [/check|alert/, 'pop'], [/shield|scale-balance|hand-|image|account|lock/, 'tilt'],
];
const moveFor = (name: string) => MOVES[BY_NAME.find(([pattern]) => pattern.test(name))?.[1] ?? 'hop'] as Move;

/** An icon that moves once when it first comes on screen, and again when the button around it is pressed.
 *  With `active` it moves when that turns true instead, for tabs and choices. With `quiet` only a press moves it. */
export function LiveIcon({ name, active, quiet, style, ...rest }: React.ComponentProps<typeof Icon> & { active?: boolean; quiet?: boolean }) {
  const still = useReducedMotion();
  const { beat } = useContext(Press);
  const { ref, onLayout, seen, wait } = useSeen();
  const move = moveFor(name as string);
  const byState = active !== undefined || !!quiet;
  const play = !still && (byState ? !!active || (!!quiet && beat > 0) : seen);
  return (
    <View ref={ref} onLayout={byState ? undefined : onLayout} collapsable={false} style={style as StyleProp<ViewStyle>}>
      <Animated.View
        // A new key starts the movement again.
        key={`${beat}${play}`}
        style={play ? {
          transformOrigin: move.origin ?? 'center',
          animationName: move.frames, animationDuration: move.ms, animationDelay: beat || byState ? 0 : wait + 120, animationTimingFunction: 'ease-out',
        } : undefined}
      >
        <Icon name={name as IconName} {...rest} />
      </Animated.View>
    </View>
  );
}

/* ---- Small moving parts ---- */

/** Wraps a picture inside a button: it leans in a little while the button is held. */
export function LeanIn({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const { held } = useContext(Press);
  return (
    <Animated.View style={[style ?? StyleSheet.absoluteFill, still ? null : { transform: [{ scale: held ? 1.05 : 1 }], transitionProperty: 'transform', transitionDuration: 320, transitionTimingFunction: EASE_OUT }]}>
      {children}
    </Animated.View>
  );
}

/** Fills from the left the first time it is seen. */
export function Bar({ share, color, track, height = 6, style }: { share: number; color: string; track: string; height?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const { ref, onLayout, seen, wait } = useSeen();
  const width = `${Math.max(0, Math.min(1, share)) * 100}%` as const;
  return (
    <View ref={ref} onLayout={onLayout} collapsable={false} style={[{ height, borderRadius: height / 2, overflow: 'hidden', backgroundColor: track }, style]}>
      <Animated.View
        style={[
          { width, height, borderRadius: height / 2, backgroundColor: color, transform: [{ translateX: seen || still ? '0%' : '-100%' }] },
          still ? null : { transitionProperty: 'transform', transitionDuration: 900, transitionDelay: wait, transitionTimingFunction: EASE_OUT },
        ]}
      />
    </View>
  );
}

/** A thread that draws itself downward, for steps that happen in order. */
export function Thread({ color, style }: { color: string; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const { ref, onLayout, seen } = useSeen();
  return (
    <View ref={ref} onLayout={onLayout} collapsable={false} pointerEvents="none" style={[style, { backgroundColor: 'transparent' }]}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: color, transformOrigin: 'top', transform: [{ scaleY: seen || still ? 1 : 0.02 }] },
          still ? null : { transitionProperty: 'transform', transitionDuration: 1400, transitionTimingFunction: EASE_IN_OUT },
        ]}
      />
    </View>
  );
}

const BREATHE: CSSAnimationKeyframes = { '0%': { opacity: 1 }, '50%': { opacity: 0.45 }, '100%': { opacity: 1 } };
/** Something still loading, or live right now. */
export function Breathe({ children, style, ms = 1500 }: { children?: React.ReactNode; style?: StyleProp<ViewStyle>; ms?: number }) {
  const still = useReducedMotion();
  return (
    <Animated.View style={[style, still ? null : { animationName: BREATHE, animationDuration: ms, animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out' }]}>
      {children}
    </Animated.View>
  );
}
