import { NextResponse } from "next/server";

import { resolveByCode } from "@/lib/krx-listings";
import { fetchSnapshot } from "@/lib/ohlcv-source";
import { STOCK_CODE_PATTERN } from "@/types/stock";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;

  if (!STOCK_CODE_PATTERN.test(code)) {
    return NextResponse.json({ error: "invalid_format" }, { status: 400 });
  }

  const listing = resolveByCode(code);
  if (!listing) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const result = await fetchSnapshot(listing);
  if (!result.ok) {
    const status = result.reason === "not_found" ? 404 : 502;
    return NextResponse.json({ error: result.reason }, { status });
  }

  return NextResponse.json(result.data);
}
