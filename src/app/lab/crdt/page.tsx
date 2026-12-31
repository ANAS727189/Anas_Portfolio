import CrdtDemo from "@/components/lab/crdt/CrdtDemo";
import LabFrame from "@/components/lab/LabFrame";
import { generateMetadata as getMeta } from "@/config/Meta";
import { projectsData } from "@/data/projects/projects";

export function generateMetadata() {
  const base = getMeta("/lab/crdt");
  const title = "Cut the cable: CRDT demo | Anas Khan";
  const description = "Edit two Yjs replicas, cut the simulated network between them and watch them converge.";
  return {
    ...base,
    title,
    description,
    keywords: undefined,
    openGraph: { ...base.openGraph, title, description },
    twitter: { ...base.twitter, title, description },
  };
}

const lattice = projectsData.find((p) => p.title === "Lattice");

export default function CrdtPage() {
  return (
    <LabFrame
      title="Cut the cable"
      lead="The idea behind Lattice: with a CRDT (Yjs), two copies of a document can be edited apart and still end up identical."
      sourceUrl={lattice?.githubLink ?? "https://github.com/ANAS727189/Lattice"}
    >
      <CrdtDemo />
    </LabFrame>
  );
}
