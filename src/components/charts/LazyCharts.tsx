"use client";
// Recharts is only downloaded once a chart is close to the viewport.
// Every wrapper reserves its height up front so nothing shifts when it loads.
import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

function WhenNearViewport({ className, children }: { className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {visible ? children : null}
    </div>
  );
}

const LanguagePie = dynamic(() => import("./LanguagePieChart"), { ssr: false });
const CategoryBar = dynamic(() => import("./CategoryBarChart"), { ssr: false });
const TimelineLine = dynamic(() => import("./TimelineLineChart"), { ssr: false });
const LeetcodeBar = dynamic(() => import("./LeetcodeBarChart"), { ssr: false });

export function LazyLanguagePie(props: React.ComponentProps<typeof LanguagePie>) {
  return (
    <WhenNearViewport className="h-full w-full">
      <LanguagePie {...props} />
    </WhenNearViewport>
  );
}

export function LazyCategoryBar(props: React.ComponentProps<typeof CategoryBar>) {
  return (
    <WhenNearViewport className="h-full w-full">
      <CategoryBar {...props} />
    </WhenNearViewport>
  );
}

export function LazyTimelineLine(props: React.ComponentProps<typeof TimelineLine>) {
  return (
    <WhenNearViewport className="h-full w-full">
      <TimelineLine {...props} />
    </WhenNearViewport>
  );
}

export function LazyLeetcodeBar(props: React.ComponentProps<typeof LeetcodeBar>) {
  return (
    <WhenNearViewport className="h-full w-full">
      <LeetcodeBar {...props} />
    </WhenNearViewport>
  );
}
