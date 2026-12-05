import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { emailMode } from "@/lib/email";
import { geminiConfigured, geminiModels } from "@/lib/assistant";
import { storageHealth } from "@/lib/storage";

/** Owner only. Reports whether saving, uploads and customer sign-in are set up on this site. */
export async function GET(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const mode = emailMode();
  const secret = Boolean(process.env.AUTH_SECRET);
  const signIn = {
    secret: secret
      ? { ok: true, detail: "AUTH_SECRET is set." }
      : { ok: false, detail: "Add AUTH_SECRET (a long random value). Customer sign-in cannot work without it." },
    google: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
      ? { ok: true, detail: "Google client ID is set. In Google Cloud, the site address must be listed under Authorised JavaScript origins." }
      : { ok: false, detail: "Add NEXT_PUBLIC_GOOGLE_CLIENT_ID as a build variable, then redeploy." },
    email:
      mode === "provider" ? { ok: secret, detail: secret ? "Codes are emailed through Resend." : "Needs AUTH_SECRET too." }
      : mode === "dev-log" ? { ok: false, detail: "No email provider yet: codes only print in the server log (testing only). Add RESEND_API_KEY and EMAIL_FROM." }
      : { ok: false, detail: "Add RESEND_API_KEY and EMAIL_FROM so customers can sign in with an emailed code." },
  };
  const assistant = geminiConfigured()
    ? { ok: true, detail: `Gemini key found. Models tried in order: ${geminiModels().join(", ")}.` }
    : { ok: false, detail: "Add GEMINI_API_KEY (a free key from Google AI Studio) so the AI assistant can answer." };
  return NextResponse.json({ ...(await storageHealth()), signIn, assistant }, { headers: { "Cache-Control": "no-store" } });
}
