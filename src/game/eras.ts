import type { Player } from "./types";

export const ARC_TURNS = 300;

export interface EraBand {
  id: string;
  name: string;
  from: number;
  thin: boolean;
  twist: string;
}

/** Turn bands for a tribe-to-modern arc. Later bands are playable and thinner. */
export const ERAS: EraBand[] = [
  { id: "tribal", name: "Tribal", from: 1, thin: false, twist: "One tribe among related tribes. Folk religion. Survival is the starting purpose." },
  { id: "ancient", name: "Ancient", from: 31, thin: false, twist: "First cities. Chiefdoms become monarchies. A folk faith can grow into a world faith." },
  { id: "classical", name: "Classical", from: 76, thin: false, twist: "Empires, republics, philosophy. About ten nations should hold the map." },
  { id: "medieval", name: "Medieval", from: 121, thin: true, twist: "Church and crown, feudal monarchy, town criers, the first schisms." },
  { id: "renaissance", name: "Early Modern", from: 171, thin: true, twist: "Printing, gunpowder, absolute monarchy, universities as the science engine." },
  { id: "industrial", name: "Industrial", from: 216, thin: true, twist: "Factories, mass armies, revolutionaries, liberal and nationalist ideas." },
  { id: "modern", name: "Modern", from: 261, thin: true, twist: "Mass media, ideology, and intelligence at full power." },
];

export function eraBand(turn: number): EraBand {
  let band = ERAS[0];
  for (const era of ERAS) if (turn >= era.from) band = era;
  return band;
}

export function eraName(turn: number, p?: Player): string {
  if (p?.techs.includes("massMedia") && turn >= 200) return "Modern";
  return eraBand(turn).name;
}
