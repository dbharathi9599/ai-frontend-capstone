import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "ai-frontend-capstone",
    environment: process.env.NODE_ENV ?? "production",
    timestamp: new Date().toISOString(),
  });
}
