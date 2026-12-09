"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ChevronLeft, Star, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { formatDayCzech } from "@/lib/models";
import {
  deleteFeedback,
  FEEDBACK_MAX_LENGTH,
  FEEDBACK_PAGES,
  FeedbackEntry,
  FeedbackPage,
  feedbackPageLabel,
  feedbackProblem,
  listFeedback,
  sendFeedback,
} from "@/lib/feedback";
import { Select } from "./Select";

/** Sheet where a tester writes what they would do differently / what to change. */
export function FeedbackModal({
  initialPage,
  onClose,
}: {
  initialPage: FeedbackPage;
  onClose: () => void;
}) {
  const [doDifferently, setDoDifferently] = useState("");
  const [changeRequest, setChangeRequest] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [page, setPage] = useState<FeedbackPage>(initialPage);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const input = { do_differently: doDifferently, change_request: changeRequest, rating, page };
  const problem = feedbackProblem(input);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await sendFeedback(input);
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Zpětnou vazbu se nepodařilo odeslat.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-navbar">
          <button type="button" className="nav-btn" onClick={onClose}>
            Zrušit
          </button>
          <div className="nav-title">Zpětná vazba</div>
          <button
            type="button"
            className="nav-btn bold"
            disabled={busy || problem !== null || sent}
            onClick={() => void submit()}
          >
            Odeslat
          </button>
        </div>
        <div className="modal-body">
          <div className="ios-section">
            <div className="ios-section-footer">
              Díky, že Filmotéku zkoušíš. Napiš, co ti nesedí nebo co bys udělal(a) jinak. Vidí to jen správce.
            </div>
          </div>

          <div className="ios-section">
            <div className="ios-section-header">Co bys udělal(a) jinak?</div>
            <div className="ios-card">
              <div className="ios-row">
                <textarea
                  className="ios-textarea"
                  placeholder="Např. „Kalendář bych dal jako první záložku.“"
                  rows={4}
                  maxLength={FEEDBACK_MAX_LENGTH}
                  value={doDifferently}
                  onChange={(e) => setDoDifferently(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="ios-section">
            <div className="ios-section-header">Co upravit nebo opravit?</div>
            <div className="ios-card">
              <div className="ios-row">
                <textarea
                  className="ios-textarea"
                  placeholder="Chyby, nejasnosti, co chybí…"
                  rows={4}
                  maxLength={FEEDBACK_MAX_LENGTH}
                  value={changeRequest}
                  onChange={(e) => setChangeRequest(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="ios-section">
            <div className="ios-section-header">Nepovinné</div>
            <div className="ios-card">
              <div className="ios-row space-between">
                <span>Týká se</span>
                <Select<FeedbackPage>
                  value={page}
                  options={FEEDBACK_PAGES.map((p) => ({ value: p.value, label: p.label }))}
                  onChange={setPage}
                  ariaLabel="Které části se zpětná vazba týká"
                />
              </div>
              <div className="ios-row space-between">
                <span>Celkový dojem</span>
                <span className="feedback-stars" role="radiogroup" aria-label="Hodnocení 1 až 5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={rating === n}
                      aria-label={`${n} z 5`}
                      className={`feedback-star ${rating !== null && n <= rating ? "on" : ""}`}
                      onClick={() => setRating(rating === n ? null : n)}
                    >
                      <Star size={22} />
                    </button>
                  ))}
                </span>
              </div>
            </div>
          </div>

          {error && (
            <div className="ios-section">
              <div className="ios-card">
                <div className="ios-row error-text">{error}</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {sent && (
        <div className="modal-backdrop" onClick={onClose}>
          <div className="ios-alert" onClick={(e) => e.stopPropagation()}>
            <h3>Děkujeme!</h3>
            <p>Zpětná vazba je odeslaná.</p>
            <div className="ios-alert-actions">
              <button type="button" className="ios-alert-btn bold" onClick={onClose}>
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const day = formatDayCzech(
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
  );
  return `${day} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Sent feedback: the user's own, or everyone's for an admin (RLS decides). */
export function FeedbackListScreen({
  isAdmin,
  onBack,
}: {
  isAdmin: boolean;
  onBack: () => void;
}) {
  const [items, setItems] = useState<FeedbackEntry[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const list = await listFeedback();
      setItems(list);
      if (isAdmin) {
        const { data } = await supabase.from("profiles").select("user_id, username");
        setNames(Object.fromEntries((data ?? []).map((p) => [p.user_id as string, p.username as string])));
      }
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nepodařilo se načíst zpětnou vazbu.");
    } finally {
      setLoaded(true);
    }
  }, [isAdmin]);

  useEffect(() => {
    void load();
  }, [load]);

  async function remove(id: number) {
    try {
      await deleteFeedback(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nepodařilo se smazat.");
    }
  }

  return (
    <div className="screen-container">
      <div className="top-navbar">
        <button type="button" className="nav-back-btn" onClick={onBack}>
          <ChevronLeft size={22} />
          <span>Nastavení</span>
        </button>
        <div className="nav-inline-title">{isAdmin ? "Zpětná vazba testerů" : "Moje zpětná vazba"}</div>
        <span className="nav-btn-placeholder" />
      </div>

      {error && (
        <div className="ios-section">
          <div className="ios-card">
            <div className="ios-row error-text">{error}</div>
          </div>
        </div>
      )}

      {!loaded ? (
        <div className="ios-section">
          <div className="ios-card">
            <div className="ios-row secondary-text">Načítám…</div>
          </div>
        </div>
      ) : items.length === 0 && !error ? (
        <div className="ios-section">
          <div className="ios-card">
            <div className="ios-row secondary-text">Zatím tu nic není.</div>
          </div>
        </div>
      ) : (
        items.map((item) => (
          <div key={item.id} className="ios-section">
            <div className="ios-section-header space-between">
              <span>
                {isAdmin && (names[item.user_id] ?? "?") + " · "}
                {feedbackPageLabel(item.page)}
                {item.rating !== null && ` · ${"★".repeat(item.rating)}`}
              </span>
              <span>{formatDateTime(item.created_at)}</span>
            </div>
            <div className="ios-card">
              {item.do_differently && (
                <div className="ios-row feedback-text">
                  <span className="secondary-text">Jinak: </span>
                  {item.do_differently}
                </div>
              )}
              {item.change_request && (
                <div className="ios-row feedback-text">
                  <span className="secondary-text">Upravit: </span>
                  {item.change_request}
                </div>
              )}
              <button
                type="button"
                className="ios-row ios-button-row destructive-text row-with-icon"
                onClick={() => void remove(item.id)}
              >
                <Trash2 size={16} />
                <span>Smazat</span>
              </button>
            </div>
            {item.app_version && <div className="ios-section-footer">Verze {item.app_version}</div>}
          </div>
        ))
      )}
    </div>
  );
}
