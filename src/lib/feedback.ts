import { APP_VERSION } from "./changelog";
import { supabase } from "./supabase";

/** Where in the app the feedback is about; stored as the id. */
export const FEEDBACK_PAGES = [
  { value: "general", label: "Celkově" },
  { value: "diary", label: "Deník" },
  { value: "detail", label: "Detail titulu" },
  { value: "add", label: "Přidání zhlédnutí" },
  { value: "watchlist", label: "Chci vidět" },
  { value: "calendar", label: "Kalendář" },
  { value: "settings", label: "Nastavení" },
  { value: "integrations", label: "Propojení (Jellyfin)" },
] as const;

export type FeedbackPage = (typeof FEEDBACK_PAGES)[number]["value"];

export const FEEDBACK_MAX_LENGTH = 4000;

export function feedbackPageLabel(page: string | null): string {
  return FEEDBACK_PAGES.find((p) => p.value === page)?.label ?? page ?? "—";
}

export interface FeedbackInput {
  do_differently: string;
  change_request: string;
  rating: number | null;
  page: FeedbackPage;
}

export interface FeedbackEntry {
  id: number;
  user_id: string;
  do_differently: string | null;
  change_request: string | null;
  rating: number | null;
  page: string | null;
  app_version: string | null;
  created_at: string;
}

/** Message for the UI, or null when the input can be sent. */
export function feedbackProblem(input: FeedbackInput): string | null {
  const a = input.do_differently.trim();
  const b = input.change_request.trim();
  if (!a && !b) return "Vyplň aspoň jedno pole.";
  if (a.length > FEEDBACK_MAX_LENGTH || b.length > FEEDBACK_MAX_LENGTH) {
    return `Každé pole může mít nejvýš ${FEEDBACK_MAX_LENGTH} znaků.`;
  }
  return null;
}

function friendlyError(error: { code?: string; message: string }): Error {
  // 42P01 = table missing: migration 0008_feedback.sql is not applied yet.
  const missing = /feedback/.test(error.message) && /does not exist|schema cache/.test(error.message);
  if (error.code === "42P01" || error.code === "PGRST205" || missing) {
    return new Error("Zpětná vazba zatím není v databázi zapnutá (chybí migrace 0008_feedback.sql).");
  }
  return new Error(error.message);
}

export async function sendFeedback(input: FeedbackInput): Promise<void> {
  const problem = feedbackProblem(input);
  if (problem) throw new Error(problem);
  const { error } = await supabase.from("feedback").insert({
    do_differently: input.do_differently.trim() || null,
    change_request: input.change_request.trim() || null,
    rating: input.rating,
    page: input.page,
    app_version: APP_VERSION,
    user_agent: typeof navigator === "undefined" ? null : navigator.userAgent.slice(0, 400),
  });
  if (error) throw friendlyError(error);
}

/** Own feedback for users, everyone's for admins (RLS decides), newest first. */
export async function listFeedback(): Promise<FeedbackEntry[]> {
  const { data, error } = await supabase
    .from("feedback")
    .select("id, user_id, do_differently, change_request, rating, page, app_version, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw friendlyError(error);
  return data as FeedbackEntry[];
}

export async function deleteFeedback(id: number): Promise<void> {
  const { error } = await supabase.from("feedback").delete().eq("id", id);
  if (error) throw friendlyError(error);
}
