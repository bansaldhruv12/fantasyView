/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin, unauthorized } from "@/lib/auth";
import { getUnresolvedPlayers } from "@/lib/queries";

export async function GET(request: NextRequest) {
  const admin = verifyAdmin(request);
  if (!admin) return unauthorized();

  try {
    const data = await getUnresolvedPlayers();
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
