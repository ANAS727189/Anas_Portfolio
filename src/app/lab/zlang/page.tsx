import type { Metadata } from "next";
import LabFrame from "@/components/lab/LabFrame";
import Playground from "@/components/lab/zlang/Playground";

export const metadata: Metadata = {
  title: "Z-- playground | Lab",
  description: "Write Z--, see its tokens, syntax tree and LLVM IR, and run it as WebAssembly in your browser.",
};

export default function ZlangPage() {
  return (
    <LabFrame
      title="Z-- playground"
      lead="My compiler, running in your browser. Hover a token, node or line to find it in the code."
      sourceUrl="https://github.com/ANAS727189/Z-Studio"
    >
      <Playground />
      <p className="mt-4 text-sm text-muted-foreground">
        Real: the lexer, parser, type checker and code generators are the ones from Z-Studio. Run uses its WebAssembly
        backend; the LLVM IR and C are generated for you to read, not executed. Your code stays on this page.
      </p>
    </LabFrame>
  );
}
