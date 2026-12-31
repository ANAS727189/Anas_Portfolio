"use client";
import { useEffect, useState } from "react";

const absolute = (iso: string) => `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;

/** Server renders the exact time; the browser then shows how long ago it was. */
export default function CheckedAgo({ iso }: { iso: string }) {
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    const update = () => {
      const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
      if (minutes < 1) setLabel("just now");
      else if (minutes < 60) setLabel(`${minutes} min ago`);
      else if (minutes < 1440) setLabel(`${Math.floor(minutes / 60)} h ago`);
      else setLabel(absolute(iso));
    };
    update();
    const timer = window.setInterval(update, 30_000);
    return () => window.clearInterval(timer);
  }, [iso]);

  return (
    <time dateTime={iso} title={absolute(iso)}>
      {label ?? absolute(iso)}
    </time>
  );
}
