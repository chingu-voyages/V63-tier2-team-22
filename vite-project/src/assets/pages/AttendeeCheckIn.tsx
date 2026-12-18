// Public check-in screen an attendee lands on from the link in their
// promotional email: /?checkin=<attendeeId>&org=<organizerUid>
//
// Reads users/{org}/attendees/{checkin} and lets the attendee mark themselves
// checked in. The Attendees page listens to Firestore in real time, so the
// organizer sees the status change immediately.
//
// Needs the Firestore rule for public check-in links (see the PR description):
// anyone with the exact link may read that one attendee and change
// checkedIn from false to true — nothing else.
import { useEffect, useState } from "react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { CalendarDays, CheckCircle2, Clock3, Music2, TicketCheck, XCircle } from "lucide-react";

import { db } from "../../firebase/config";
import type { Attendee } from "../components/AttendeeForm";
import Footer from "../components/Footer";
import { formatDate, formatTime } from "../../types/concert";
import logo from "../images/vibetrack-logo.png";
import concertBanner from "../images/concert-banner.png";

type Status =
  | { kind: "loading" }
  | { kind: "invalid"; message: string }
  | { kind: "ready"; attendee: Attendee }
  | { kind: "checkingIn"; attendee: Attendee }
  | { kind: "done"; attendee: Attendee; justNow: boolean };

const isId = (value: string | null): value is string => !!value && /^[\w-]{1,128}$/.test(value);

function readLink() {
  const params = new URLSearchParams(window.location.search);
  const attendeeId = params.get("checkin");
  const org = params.get("org");
  return isId(attendeeId) && isId(org) ? { attendeeId, org } : null;
}

function errorMessage(err: unknown) {
  const code = typeof err === "object" && err !== null && "code" in err ? String(err.code) : "";
  return code === "permission-denied"
    ? "This check-in link isn't active right now. Please ask the event organizer to check you in."
    : "We couldn't reach the check-in service. Check your connection and try again.";
}

export default function AttendeeCheckIn() {
  const [link] = useState(readLink);
  const [status, setStatus] = useState<Status>(() =>
    link
      ? { kind: "loading" }
      : { kind: "invalid", message: "This check-in link is incomplete or out of date." },
  );
  const [actionError, setActionError] = useState("");

  // Load the attendee once
  useEffect(() => {
    if (!link) return;
    let active = true;
    getDoc(doc(db, "users", link.org, "attendees", link.attendeeId))
      .then((snap) => {
        if (!active) return;
        if (!snap.exists()) {
          setStatus({
            kind: "invalid",
            message: "We couldn't find this registration. It may have been removed.",
          });
          return;
        }
        const attendee = { ...(snap.data() as Omit<Attendee, "id">), id: snap.id };
        setStatus(
          attendee.checkedIn
            ? { kind: "done", attendee, justNow: false }
            : { kind: "ready", attendee },
        );
      })
      .catch((err) => {
        console.error("Check-in lookup failed:", err);
        if (active) setStatus({ kind: "invalid", message: errorMessage(err) });
      });
    return () => {
      active = false;
    };
  }, [link]);

  const checkIn = async () => {
    if (!link || status.kind !== "ready") return;
    const { attendee } = status;
    setActionError("");
    setStatus({ kind: "checkingIn", attendee });
    try {
      await updateDoc(doc(db, "users", link.org, "attendees", link.attendeeId), {
        checkedIn: true,
      });
      setStatus({ kind: "done", attendee: { ...attendee, checkedIn: true }, justNow: true });
    } catch (err) {
      console.error("Check-in failed:", err);
      setActionError(errorMessage(err));
      setStatus({ kind: "ready", attendee });
    }
  };

  const attendee = "attendee" in status ? status.attendee : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
      <header className="border-b border-purple-100 bg-white px-4 py-4 md:px-8">
        <img src={logo} alt="VibeTrack" className="w-36 object-contain md:w-40" />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#EEE5FA] bg-white shadow-xl shadow-purple-100">
          {/* Banner */}
          <div
            className="bg-cover bg-center px-6 py-8 text-white"
            style={{
              backgroundImage: `linear-gradient(120deg, rgba(20, 10, 45, 0.92), rgba(121, 0, 249, 0.75)), url(${concertBanner})`,
            }}
          >
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-100">
              <TicketCheck size={16} aria-hidden="true" /> Event check-in
            </p>
            <h1 className="mt-2 text-2xl font-bold">
              {attendee ? attendee.concertName : "VibeTrack"}
            </h1>
          </div>

          <div className="p-6">
            {status.kind === "loading" && (
              <p className="py-8 text-center text-sm text-[#81768F]">Loading your registration…</p>
            )}

            {status.kind === "invalid" && (
              <div className="py-6 text-center">
                <XCircle size={40} className="mx-auto text-[#E33266]" aria-hidden="true" />
                <p role="alert" className="mt-3 text-[#43365A]">
                  {status.message}
                </p>
              </div>
            )}

            {attendee && (
              <>
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#81768F]">Name</dt>
                    <dd className="font-medium text-[#26153B]">{attendee.name}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#81768F]">Registration ID</dt>
                    <dd>
                      <span className="rounded-lg bg-[#EEDCFF] px-2.5 py-1 text-xs font-semibold text-[#7020DA]">
                        {attendee.registrationId}
                      </span>
                    </dd>
                  </div>
                  {attendee.concertDate && (
                    <div className="flex justify-between gap-4">
                      <dt className="flex items-center gap-1.5 text-[#81768F]">
                        <CalendarDays size={15} aria-hidden="true" /> Date
                      </dt>
                      <dd className="font-medium text-[#26153B]">
                        {formatDate(attendee.concertDate)}
                      </dd>
                    </div>
                  )}
                  {attendee.concertTime && (
                    <div className="flex justify-between gap-4">
                      <dt className="flex items-center gap-1.5 text-[#81768F]">
                        <Clock3 size={15} aria-hidden="true" /> Time
                      </dt>
                      <dd className="font-medium text-[#26153B]">
                        {formatTime(attendee.concertTime)}
                      </dd>
                    </div>
                  )}
                  {attendee.concertType && (
                    <div className="flex justify-between gap-4">
                      <dt className="flex items-center gap-1.5 text-[#81768F]">
                        <Music2 size={15} aria-hidden="true" /> Genre
                      </dt>
                      <dd className="font-medium text-[#26153B]">{attendee.concertType}</dd>
                    </div>
                  )}
                </dl>

                <div className="mt-6">
                  {status.kind === "done" ? (
                    <div
                      role="status"
                      className="rounded-2xl bg-[#E2F7EB] px-4 py-5 text-center text-[#15934E]"
                    >
                      <CheckCircle2 size={36} className="mx-auto" aria-hidden="true" />
                      <p className="mt-2 font-semibold">
                        {status.justNow ? "You're checked in!" : "You're already checked in."}
                      </p>
                      <p className="mt-1 text-sm text-[#2F7A50]">
                        {status.justNow
                          ? "See you at the show."
                          : "You don't have to do anything. See you at the show."}
                      </p>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={checkIn}
                        disabled={status.kind === "checkingIn"}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7900F9] to-[#B046FF] px-6 py-3.5 font-semibold text-white shadow-lg shadow-purple-300/50 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <TicketCheck size={20} aria-hidden="true" />
                        {status.kind === "checkingIn" ? "Checking you in…" : "Check in"}
                      </button>
                      {actionError && (
                        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                          {actionError}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
