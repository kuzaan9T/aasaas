import type { StaticImageData } from "next/image";
import cafe from "@/images/hero/cafe.webp";
import cafeMedium from "@/images/hero/cafe-medium.avif";
import cafeTall from "@/images/hero/cafe-tall.avif";
import cafeWide from "@/images/hero/cafe-wide.avif";
import delivery from "@/images/hero/delivery.webp";
import deliveryMedium from "@/images/hero/delivery-medium.avif";
import deliveryTall from "@/images/hero/delivery-tall.avif";
import deliveryWide from "@/images/hero/delivery-wide.avif";
import textile from "@/images/hero/textile.webp";
import textileMedium from "@/images/hero/textile-medium.avif";
import textileTall from "@/images/hero/textile-tall.avif";
import textileWide from "@/images/hero/textile-wide.avif";

export type Scene = {
  title: string;
  /** What "Try an example" writes. */
  idea: string;
  alt: string;
  /** For phones held upright: the same photograph, cut around the person. */
  tall: StaticImageData;
  medium: StaticImageData;
  wide: StaticImageData;
  /** For browsers without AVIF. */
  fallback: StaticImageData;
};

export const SCENES: [Scene, ...Scene[]] = [
  {
    title: "A clothing business",
    idea: "I want to sell clothes made from handwoven fabric in Mogadishu. I have $1,500 and a small shop.",
    alt: "A woman in an ochre headscarf unfolds blue woven fabric in her shop.",
    tall: textileTall,
    medium: textileMedium,
    wide: textileWide,
    fallback: textile,
  },
  {
    title: "A coffee shop",
    idea: "I want to open a small coffee shop near the university in Hargeisa. I have $3,000 to start.",
    alt: "A man in an apron pours milk into a cup of coffee behind his counter.",
    tall: cafeTall,
    medium: cafeMedium,
    wide: cafeWide,
    fallback: cafe,
  },
  {
    title: "A delivery business",
    idea: "I want to deliver parcels for small shops in Kismayo. I have $800 and one motorbike.",
    alt: "A young man ties a parcel to the back of his motorbike.",
    tall: deliveryTall,
    medium: deliveryMedium,
    wide: deliveryWide,
    fallback: delivery,
  },
];
