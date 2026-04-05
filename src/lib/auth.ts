import jwt from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";

export function verifyAdmin(request: NextRequest): Record<string, unknown> | null {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  try {
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as Record<string, unknown>;
    if (!decoded.isAdmin) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function unauthorized() {
  return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
}
