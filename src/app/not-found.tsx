import type { Metadata } from "next";
import LostCat from "@/components/cat/LostCat";

export const metadata: Metadata = { title: "Page not found | Anas Khan" };

export default function NotFound() {
  return <LostCat />;
}
