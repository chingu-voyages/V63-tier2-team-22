import { useEffect, useState } from "react";
import { Check, Copy, Mail, RefreshCw, Send, Sparkles, X } from "lucide-react";

import type { Attendee } from "./AttendeeForm";
import type { Concert } from "../../types/concert";
import {
  buildAttendeeEmail,
  generatePromo,
  mailtoHref,
  promoConcertFor,
  sendPromoEmail,
  type PromoCopy,
} from "../../api/promo";

type PromoEmailModalProps = {
  attendee: Attendee;
  concerts: Concert[];
  onClose: () => void;
};

type Status = "loading" | "ready" | "error";

const inputClass =
  "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200";

// AI-written promotional email + social caption for one attendee.
// Render with key={attendee.id} so each attendee starts fresh.
export default function PromoEmailModal({
  attendee,
  concerts,
  onClose,
}: PromoEmailModalProps) {
  // Concert details are captured when the modal opens
  const [concertInput] = useState(() => promoConcertFor(attendee, concerts));
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [caption, setCaption] = useState("");
  const [copied, setCopied] = useState<"email" | "caption" | null>(null);
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState("");

  const fill = (promo: PromoCopy) => {
    const email = buildAttendeeEmail(attendee, promo);
    setSubject(email.subject);
    setBody(email.body);
    setCaption(promo.caption);
    setStatus("ready");
  };
  const fail = (err: unknown) => {
    setError(
      err instanceof Error
        ? err.message
        : "Couldn't generate the promotional copy.",
    );
    setStatus("error");
  };

  // Generate when the modal opens
  useEffect(() => {
    let active = true;
    generatePromo(concertInput)
      .then((promo) => active && fill(promo))
      .catch((err) => active && fail(err));
    return () => {
      active = false;
    };
    // fill/fail only use setters and the attendee this modal was opened for
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [concertInput]);

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const regenerate = () => {
    setStatus("loading");
    setError("");
    generatePromo(concertInput, { refresh: true }).then(fill).catch(fail);
  };

  const send = async () => {
    setSending(true);
    setError("");
    try {
      setSentTo(await sendPromoEmail(attendee, subject, body));
    } catch (err) {
      setSentTo("");
      setError(err instanceof Error ? err.message : "Couldn't send the email.");
    } finally {
      setSending(false);
    }
  };

  const copy = async (what: "email" | "caption") => {
    const text = what === "email" ? `Subject: ${subject}\n\n${body}` : caption;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setError("Couldn't copy — select the text and copy it manually.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="promo-email-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-1 flex items-start justify-between gap-4">
          <h2
            id="promo-email-title"
            className="flex items-center gap-2 text-xl font-bold text-gray-900"
          >
            <Sparkles className="h-5 w-5 text-violet-700" />
            Promotional Copy
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded p-1 text-gray-500 hover:bg-gray-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mb-5 text-sm text-gray-500">
          For <span className="font-medium text-gray-800">{attendee.name}</span>{" "}
          ({attendee.email}) · {concertInput.name} ·{" "}
          {attendee.checkedIn ? "Checked in" : "Not checked in"}
        </p>

        {status === "loading" && (
          <div className="flex flex-col items-center gap-3 py-14 text-sm text-gray-500">
            <RefreshCw className="h-6 w-6 animate-spin text-violet-600" />
            Writing promotional copy with AI…
          </div>
        )}

        {status === "error" && (
          <div className="py-8 text-center">
            <p
              role="alert"
              className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
            <button
              type="button"
              onClick={regenerate}
              className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800"
            >
              Try again
            </button>
          </div>
        )}

        {status === "ready" && (
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">
                Email subject
              </span>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">
                Email body
              </span>
              <textarea
                rows={11}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">
                Social media caption
              </span>
              <textarea
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className={inputClass}
              />
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}
            {sentTo && !error && (
              <p
                role="status"
                className="flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-800"
              >
                <Check className="h-4 w-4" />
                Email sent to {sentTo}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={regenerate}
                className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                Regenerate
              </button>
              <button
                type="button"
                onClick={() => copy("caption")}
                className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                {copied === "caption" ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied === "caption" ? "Copied" : "Copy caption"}
              </button>
              <button
                type="button"
                onClick={() => copy("email")}
                className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                {copied === "email" ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied === "email" ? "Copied" : "Copy email"}
              </button>
              <a
                href={mailtoHref(attendee.email, subject, body)}
                className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <Mail className="h-4 w-4" />
                Open in email app
              </a>
              <button
                type="button"
                onClick={send}
                disabled={sending || !subject.trim() || !body.trim()}
                className="flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {sending ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {sending ? "Sending…" : sentTo ? "Send again" : "Send email"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
