/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin, unauthorized } from "@/lib/auth";
import { resolvePlayerMapping } from "@/lib/queries";

export async function POST(request: NextRequest) {
  const admin = verifyAdmin(request);
  if (!admin) return unauthorized();

  try {
    const { unresolvedId, playerId } = await request.json();
    if (!unresolvedId || !playerId) {
      return NextResponse.json(
        { success: false, error: "unresolvedId and playerId required" },
        { status: 400 }
      );
    }

    const result = await resolvePlayerMapping(unresolvedId, playerId);
    if (result.error) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ success: true, message: "Resolved" });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
