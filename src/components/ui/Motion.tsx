"use client";

import * as React from "react";
import {
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * High-responsiveness RAF wheel inertia helper.
 * Uses `behavior: "instant"` on each frame so CSS `scroll-behavior: smooth`
 * never compounds latency, starting on frame 1 and settling within ~250ms.
 */
function SmoothWheelScroll() {
  const prefersReducedMotion = useReducedMotion();

  React.useEffect(() => {
    if (prefersReducedMotion) return;

    let currentY = window.scrollY;
    let targetY = window.scrollY;
    let rafId: number | null = null;
    let lastTime = 0;

    const getMaxScroll = () =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const canChildScrollY = (node: EventTarget | null, deltaY: number) => {
      let el = node instanceof HTMLElement ? node : null;
      while (el && el !== document.documentElement && el !== document.body) {
        const style = window.getComputedStyle(el);
        const overflowY = style.overflowY;
        if (
          (overflowY === "auto" || overflowY === "scroll") &&
          el.scrollHeight > el.clientHeight
        ) {
          if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) {
            return true;
          }
          if (deltaY < 0 && el.scrollTop > 1) {
            return true;
          }
        }
        el = el.parentElement;
      }
      return false;
    };

    const tick = (now: number) => {
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
      lastTime = now;

      const diff = targetY - currentY;
      if (Math.abs(diff) < 0.5) {
        window.scrollTo({ top: targetY, behavior: "instant" });
        currentY = targetY;
        rafId = null;
        lastTime = 0;
        return;
      }

      const alpha = 1 - Math.exp(-13 * dt);
      currentY += diff * alpha;
      window.scrollTo({ top: currentY, behavior: "instant" });
      rafId = window.requestAnimationFrame(tick);
    };

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX) || e.deltaY === 0) return;
      if (canChildScrollY(e.target, e.deltaY)) return;

      e.preventDefault();

      const multiplier =
        e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1;
      const delta = e.deltaY * multiplier;

      if (rafId === null) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }

      targetY = Math.max(0, Math.min(getMaxScroll(), targetY + delta));

      if (rafId === null) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleNativeScroll = () => {
      if (rafId === null) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("scroll", handleNativeScroll, { passive: true });

    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("scroll", handleNativeScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  return null;
}

/**
 * Global Framer Motion reduced-motion & silky wheel-scroll wrapper.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <SmoothWheelScroll />
      {children}
    </MotionConfig>
  );
}

/**
 * Responsive spring-damped top viewport scroll progress bar.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 z-50 h-[3px] origin-left bg-[#123D2B] pointer-events-none"
    />
  );
}

type RevealVariant = "up" | "fade" | "scale" | "slide-right";

interface RevealProps {
  children: React.ReactNode;
  delayMs?: number;
  variant?: RevealVariant;
  className?: string;
}

/**
 * Fluid Framer Motion scroll-triggered viewport reveal.
 */
export function Reveal({
  children,
  delayMs = 0,
  variant = "up",
  className = "",
}: RevealProps) {
  const initialMap: Record<
    RevealVariant,
    { opacity: number; y?: number; x?: number; scale?: number }
  > = {
    up: { opacity: 1, y: 24 },
    fade: { opacity: 1 },
    scale: { opacity: 1, scale: 0.965, y: 16 },
    "slide-right": { opacity: 1, x: -18 },
  };

  return (
    <motion.div
      initial={initialMap[variant]}
      whileInView={{ opacity: 1, y: 0, x: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.56,
        delay: delayMs / 1000,
        ease: EDITORIAL_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Hero entrance motion block with deterministic stagger support.
 */
export function HeroEnter({
  children,
  delayMs = 0,
  className = "",
}: {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 1, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay: delayMs / 1000,
        ease: EDITORIAL_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Spring-damped scroll-linked parallax wrapper powered by Framer Motion.
 */
export function HeroParallax({
  children,
  intensity = 42,
  className = "",
}: {
  children: React.ReactNode;
  intensity?: number;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  });
  const y = useTransform(smoothProgress, [0, 1], [0, intensity]);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <motion.div
        style={{ y }}
        className="relative h-full w-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Spring-damped scroll-linked scale + drift section wrapper.
 */
export function ScrollFloatSection({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "center center"],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 28,
    restDelta: 0.001,
  });
  const scale = useTransform(smoothProgress, [0, 1], [0.965, 1]);
  const y = useTransform(smoothProgress, [0, 1], [22, 0]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ scale, y }} className="will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}
