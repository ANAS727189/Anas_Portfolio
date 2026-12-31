import CatSVG, { CAT_PALETTES, SleepingCat } from "./CatSVG";

/** A black cat on white, a white cat on black, so it never vanishes into the page. */
export default function ThemedCat({
  pose,
  size,
}: {
  pose: "walk" | "sit" | "sleep";
  size?: number;
}) {
  const draw = (variant: "black" | "white") =>
    pose === "sleep" ? (
      <SleepingCat palette={CAT_PALETTES[variant]} size={size} />
    ) : (
      <CatSVG pose={pose} palette={CAT_PALETTES[variant]} size={size} />
    );

  return (
    <>
      <span className="block dark:hidden">{draw("black")}</span>
      <span className="hidden dark:block">{draw("white")}</span>
    </>
  );
}
