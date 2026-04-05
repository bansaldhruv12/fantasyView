/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { getPlayers } from "@/lib/queries";

export async function GET(request: NextRequest) {
  try {
    const teamCode = request.nextUrl.searchParams.get("teamCode") || undefined;
    const role = request.nextUrl.searchParams.get("role") || undefined;
    const data = await getPlayers({ teamCode, role });
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
