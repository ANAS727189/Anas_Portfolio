import type { Metadata } from "next";
import BrokerDemo from "@/components/lab/broker/BrokerDemo";
import LabFrame from "@/components/lab/LabFrame";

export const metadata: Metadata = {
  title: "Live message broker | Lab",
  description: "Anas Khan's Go message broker storage engine, compiled to WebAssembly and running in your browser.",
};

const REPO = "https://github.com/ANAS727189/Message-Broker-System";

const FACTS = [
  ["Real", "The Go storage engine: append, segment rotation, .idx lookup, recovery and committed offsets, compiled to WebAssembly and run in a Web Worker."],
  ["Simulated", "The disk is an in-memory file system in this tab. Consumers are JavaScript loops calling the store. There is no TCP server or wire protocol."],
  ["Changed", "Segments are 160 bytes instead of 1 MiB."],
];

export default function BrokerPage() {
  return (
    <LabFrame
      title="Message broker, live"
      lead="My Go log store, running in this tab. Fill segments, kill a consumer, restart the broker."
      sourceUrl={REPO}
    >
      <BrokerDemo />
      <dl className="mt-10 grid gap-4 border-t pt-6 text-sm sm:grid-cols-3">
        {FACTS.map(([term, text]) => (
          <div key={term}>
            <dt className="font-bold text-blue-600 dark:text-blue-400">{term}</dt>
            <dd className="mt-1 text-muted-foreground">{text}</dd>
          </div>
        ))}
      </dl>
    </LabFrame>
  );
}
