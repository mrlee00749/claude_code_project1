import listingsData from "@/data/krx-listings.json";
import type { KrxListing } from "@/types/stock";

const listings = listingsData as KrxListing[];

const byCode = new Map<string, KrxListing>(listings.map((l) => [l.code, l]));

const byNormalizedName = new Map<string, KrxListing>(
  listings.map((l) => [normalizeName(l.name), l]),
);

function normalizeName(s: string): string {
  return s.trim().toLowerCase();
}

export function resolveByCode(code: string): KrxListing | null {
  return byCode.get(code) ?? null;
}

export function resolveByName(name: string): KrxListing | null {
  return byNormalizedName.get(normalizeName(name)) ?? null;
}
