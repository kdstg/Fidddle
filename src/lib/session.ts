import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import crypto from "crypto";

export const WORKSPACE_COOKIE_NAME = "fiddle_workspace_id";

export async function getWorkspaceId(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(WORKSPACE_COOKIE_NAME)?.value || null;
}

export async function getOrCreateWorkspaceId(): Promise<{
  id: string;
  isNew: boolean;
}> {
  const existing = await getWorkspaceId();
  if (existing) {
    return { id: existing, isNew: false };
  }
  return { id: crypto.randomUUID(), isNew: true };
}

export function attachWorkspaceCookie(
  res: NextResponse,
  workspaceId: string
): NextResponse {
  res.cookies.set(WORKSPACE_COOKIE_NAME, workspaceId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365, // 1 year
  });
  return res;
}
