"use client";

import { useEffect, useRef, type ReactNode, type ElementType } from "react";

/**
 * Wraps content with an IntersectionObserver that flips data-reveal="in" once
 * in view. Pairs with the [data-reveal] CSS in globals.css.
 *
 * `delay` adds a staggered delay in ms before the reveal class flips.
 */
export function ScrollReveal({
  children,
  className = "",
  delay = 0,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: ElementType;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            window.setTimeout(() => {
              el.setAttribute("data-reveal", "in");
            }, delay);
            io.unobserve(el);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -80px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [delay]);

  const Component = Tag;
  return (
    <Component ref={ref as React.RefObject<HTMLElement>} data-reveal="" className={className}>
      {children}
    </Component>
  );
}
