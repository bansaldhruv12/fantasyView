/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin, unauthorized } from "@/lib/auth";
import { recalculateMatch } from "@/lib/queries";
import { processMatch } from "@/lib/matchProcessor";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ matchId: string }> }
) {
  const admin = verifyAdmin(request);
  if (!admin) return unauthorized();

  try {
    const { matchId } = await params;
    const result = await recalculateMatch(matchId);

    if (result.error) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: result.status }
      );
    }

    // Reprocess the single match
    const processResult = await processMatch(matchId);

    return NextResponse.json({
      success: true,
      message: "Recalculation started",
      data: processResult,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
