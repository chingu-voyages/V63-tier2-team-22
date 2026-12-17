import type { Concert } from "../../types/concert";
import {
  CircleCheck,
  Check,
  Clock,
  Clock4,
  UserRound,
  UsersRound,
  CalendarDays,
  MapPin,
} from "lucide-react";
import { type Attendee } from "../components/AttendeeForm";
import { formatDate, formatTime } from "../../types/concert";
import ConcertImage from "../components/ConcertImage";

type CheckInSummaryProps = {
  selectedConcert: Concert;
  checkedInAttendees: Attendee[];
};

export default function CheckInSummary({
  selectedConcert,
  checkedInAttendees,
}: CheckInSummaryProps) {
  const expectedAttendance = selectedConcert.expectedAttendance;
  const actualAttendance = checkedInAttendees.length;
  const checkInProgress =
    expectedAttendance > 0
      ? Math.round((actualAttendance / expectedAttendance) * 100)
      : 0;
  return (
    <div className="min-h-full bg-[#FAF8FF] px-4 py-7 md:px-7">
      <div className="mx-auto max-w-[1450px] space-y-8">
        {/* Check-in summary for one specific concert */}
        <section>
          {/* Concert info */}
          <div className="flex w-full gap-5 rounded-xl border border-[#EDE5F8] bg-white p-6 shadow-sm max-[980px]:flex-col max-[980px]:items-center">
            <ConcertImage
              concert={selectedConcert}
              className="h-40 w-full sm:w-64 max-w-full shrink-0 rounded-md object-cover"
              alt=""
            />
            <div className="min-w-0">
              <h2 className="text-xl font-bold text-[#392A55]">
                {selectedConcert.name}
              </h2>
              <div className="mt-2">
                <p className="flex items-center gap-2 text-sm text-[#6F627D]">
                  <CalendarDays size={18} className="shrink-0 text-[#7900F9]" />
                  {formatDate(selectedConcert.date)} •{" "}
                  {formatTime(selectedConcert.time)}
                </p>
                <p className="mt-1 flex items-center gap-2 text-sm text-[#6F627D]">
                  <MapPin size={18} className="shrink-0 text-[#7900F9]" />
                  <span>{selectedConcert.location}</span>
                </p>
              </div>
            </div>
          </div>
        </section>
        <section>
          {/* Total # of attendees, check-in attendees, and pending attendees */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <div className="relative overflow-hidden rounded-xl border border-[#EDE5F8] bg-white px-4 py-5 shadow-sm">
              <div className="relative z-10 flex items-center gap-3">
                <span
                  className="shrink-0 rounded-full bg-[#F1E6FF] p-3"
                  aria-hidden="true"
                >
                  <UsersRound size={22} className="text-violet-700" />
                </span>
                <div>
                  <p className="text-xs text-[#6F627D]">Total Attendees</p>
                  <p className="mt-1 text-xl font-bold text-[#392A55]">
                    {selectedConcert.expectedAttendance}
                  </p>
                </div>
              </div>
              <svg
                viewBox="0 0 400 80"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-11 w-full text-purple-100"
              >
                <path
                  fill="currentColor"
                  d="M0,45 C110,75 260,10 400,40 L400,80 L0,80 Z"
                />
              </svg>
            </div>
            <div className="relative overflow-hidden rounded-xl border border-[#EDE5F8] bg-white px-4 py-5 shadow-sm">
              <div className="relative z-10 flex items-center gap-3">
                <span
                  className="shrink-0 rounded-full p-3 bg-green-500/30"
                  aria-hidden="true"
                >
                  <CircleCheck size={22} className="text-green-700" />
                </span>
                <div>
                  <p className="text-xs text-[#6F627D]">Checked In</p>
                  <p className="mt-1 text-xl font-bold text-[#392A55]">
                    {actualAttendance}
                  </p>
                </div>
              </div>
              <svg
                viewBox="0 0 400 80"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-11 w-full text-purple-100"
              >
                <path
                  fill="currentColor"
                  d="M0,45 C110,75 260,10 400,40 L400,80 L0,80 Z"
                />
              </svg>
            </div>
            <div className="relative overflow-hidden rounded-xl border border-[#EDE5F8] bg-white px-4 py-5 shadow-sm">
              <div className="relative z-10 flex items-center gap-3">
                <span
                  className="shrink-0 rounded-full p-3 bg-amber-500/30"
                  aria-hidden="true"
                >
                  <Clock4 size={22} className="text-amber-700" />
                </span>
                <div>
                  <p className="text-xs text-[#6F627D]">Pending</p>
                  <p className="mt-1 text-xl font-bold text-[#392A55]">
                    {Math.max(expectedAttendance - actualAttendance, 0)}
                  </p>
                </div>
              </div>
              <svg
                viewBox="0 0 400 80"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-11 w-full text-purple-100"
              >
                <path
                  fill="currentColor"
                  d="M0,45 C110,75 260,10 400,40 L400,80 L0,80 Z"
                />
              </svg>
            </div>
          </div>
        </section>
        <section className="rounded-xl border border-[#EDE5F8] bg-white p-5 shadow-sm md:p-10">
          {/* Check-in progress bar */}
          <div className="flex flex-col gap-4 min-[900px]:flex-row min-[900px]:items-center lg:gap-10">
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold text-[#392A55]">
                Check-In Progress
              </h2>
              <p className="text-sm text-[#6F627D]">
                {actualAttendance} / {expectedAttendance} attendees
              </p>
            </div>

            <div className="flex min-w-0 items-center gap-3 min-[900px]:flex-1">
              <div
                aria-hidden="true"
                className="h-5 flex-1 overflow-hidden rounded-full bg-violet-100"
              >
                <div
                  className="h-full rounded-full bg-linear-to-r from-violet-500 to-violet-700"
                  style={{ width: `${Math.min(checkInProgress, 100)}%` }}
                />
              </div>
              <span className="rounded-full bg-violet-100 px-3 py-1 text-sm font-semibold text-[#392A55]">
                {checkInProgress}%
              </span>
            </div>
          </div>
        </section>
        <section className="flex flex-col gap-4 rounded-xl border border-[#EDE5F8] bg-white p-5 shadow-sm md:gap-5 md:p-10">
          {/* List of recent checked-in attendees */}
          <div className="flex gap-3 items-center">
            <span
              className="inline-flex items-center justify-center rounded-full bg-violet-700/10 shrink-0 size-9"
              aria-hidden="true"
            >
              <Clock size={18} className="text-violet-700" />
            </span>
            <div className="flex flex-col">
              <h2 className="text-lg font-semibold text-[#392A55]">
                Recent Check-Ins
              </h2>
              <p className="text-sm text-[#6F627D]">
                Attendees who have recently checked in
              </p>
            </div>
          </div>
          {actualAttendance === 0 ? (
            <p className="p-2 text-[#6F627D]">
              No attendees have checked in yet.
            </p>
          ) : (
            <div className="border-t border-violet-100">
              <ul className="divide-y divide-violet-100">
                {checkedInAttendees.map((attendee) => (
                  <li
                    key={attendee.registrationId}
                    className="grid grid-cols-1 items-center gap-y-3 gap-x-4 py-3 min-[900px]:grid-cols-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-violet-100"
                        aria-hidden="true"
                      >
                        <UserRound size={18} className="text-violet-700" />
                      </span>
                      <span className="text-sm font-medium text-[#392A55]">
                        {attendee.name}
                      </span>
                    </div>

                    <span className="justify-self-start text-xs text-[#6F627D] min-[900px]:justify-self-center">
                      {attendee.registrationId}
                    </span>

                    <span className="inline-flex items-center gap-1 justify-self-start min-[900px]:justify-self-end whitespace-nowrap rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-700">
                      <Check size={15} aria-hidden="true" />
                      Checked In
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
