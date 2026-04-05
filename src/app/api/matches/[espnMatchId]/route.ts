/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getMatchDetail } from "@/lib/queries";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ espnMatchId: string }> }
) {
  try {
    const { espnMatchId } = await params;
    const data = await getMatchDetail(espnMatchId);
    if (!data) {
      return NextResponse.json(
        { success: false, error: "Match not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
