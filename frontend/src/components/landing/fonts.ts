import { Kalam } from "next/font/google";

/** Handwriting. Used only for the owner's own words, so handwriting always means
 * "what the business owner wrote" and set type means "what Sokongin understood". */
export const hand = Kalam({ weight: ["400", "700"], subsets: ["latin"], display: "swap", variable: "--font-hand" });
