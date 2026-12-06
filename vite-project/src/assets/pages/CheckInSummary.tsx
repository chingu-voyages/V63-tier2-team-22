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
    <div>
      {/* Check-in summary for one specific concert */}
      <section className="flex m-4 gap-10 md:m-10">
        {/* Concert info */}
        <div className="flex w-full max-[980px]:flex-col max-[980px]:items-center bg-white p-10 rounded-2xl gap-5 shadow-md">
          <ConcertImage
            concert={selectedConcert}
            className="h-40 w-full sm:w-64 max-w-full shrink-0 rounded-md object-cover"
            alt=""
          />
          <div className="flex flex-col gap-3">
            <h2 className="font-extrabold text-4xl">{selectedConcert.name}</h2>
            <p className="flex gap-2 items-center">
              <CalendarDays size={18} className="shrink-0 text-[#7900F9]" />
              {formatDate(selectedConcert.date)} •{" "}
              {formatTime(selectedConcert.time)}
            </p>
            <p className="flex gap-2 items-center">
              <MapPin size={18} className="shrink-0 text-[#7900F9]" />
              <span>{selectedConcert.location}</span>
            </p>
          </div>
        </div>
      </section>
      <section className="m-4 md:m-10">
        {/* Total # of attendees, check-in attendees, and pending attendees */}
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="flex items-center justify-center bg-white p-10 rounded-2xl gap-5 shadow-md max-[1303px]:flex-col">
            <span
              className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-violet-700/10 shrink-0"
              aria-hidden="true"
            >
              <UsersRound size={40} className="text-violet-700" />
            </span>
            <div className="flex flex-col items-center">
              <h2 className="font-semibold text-lg text-gray-500 text-center">
                Total Attendees
              </h2>
              <p className="font-semibold text-5xl">
                {selectedConcert.expectedAttendance}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-center bg-white p-10 rounded-2xl gap-5 shadow-md max-[1303px]:flex-col">
            <span
              className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-green-500/30 shrink-0"
              aria-hidden="true"
            >
              <CircleCheck size={40} className="text-green-700" />
            </span>
            <div className="flex flex-col items-center">
              <h2 className="font-semibold text-lg text-gray-500 text-center">
                Checked In
              </h2>
              <p className="font-semibold text-5xl">{actualAttendance}</p>
            </div>
          </div>
          <div className="flex items-center justify-center bg-white p-10 rounded-2xl gap-5 shadow-md max-[1303px]:flex-col">
            <span
              className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-amber-500/30 shrink-0"
              aria-hidden="true"
            >
              <Clock4 size={40} className="text-amber-700" />
            </span>
            <div className="flex flex-col items-center">
              <h2 className="font-semibold text-lg text-gray-500 text-center">
                Pending
              </h2>
              <p className="font-semibold text-5xl">
                {Math.max(expectedAttendance - actualAttendance, 0)}
              </p>
            </div>
          </div>
        </div>
      </section>
      <section className="bg-white p-5 m-4 md:m-10 md:p-10 rounded-2xl ">
        {/* Check-in progress bar */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-10">
          <div className="flex flex-col gap-1">
            <h2 className="font-semibold text-2xl md:text-3xl">
              Check-In Progress
            </h2>
            <p className="text-gray-500">
              {actualAttendance} / {expectedAttendance} attendees
            </p>
          </div>

          <div className="flex min-w-0 items-center gap-3 lg:flex-1">
            <div
              aria-hidden="true"
              className="h-9 flex-1 overflow-hidden rounded-full bg-violet-100"
            >
              <div
                className="h-full rounded-full bg-linear-to-r from-violet-500 to-violet-700"
                style={{ width: `${Math.min(checkInProgress, 100)}%` }}
              />
            </div>
            <span className="bg-violet-100 rounded-full px-4 py-1.5 font-semibold">
              {checkInProgress}%
            </span>
          </div>
        </div>
      </section>
      <section className="flex flex-col bg-white m-4 gap-4 p-5 md:m-10 md:gap-5 md:p-10 rounded-2xl ">
        {/* List of checked-in attendees */}
        <div className="flex gap-3 items-center">
          <span
            className="inline-flex h-15 w-15 items-center justify-center rounded-full bg-violet-700/10 shrink-0"
            aria-hidden="true"
          >
            <Clock size={40} className="text-violet-700" />
          </span>
          <div className="flex flex-col">
            <h2 className="font-semibold text-2xl">Recent Check Ins</h2>
            <p className="text-gray-500">
              Attendees who have recently checked in
            </p>
          </div>
        </div>
        {actualAttendance === 0 ? (
          <p className="p-2">No attendees have checked in yet.</p>
        ) : (
          <div className="border-t border-violet-100">
            <ul className="divide-y divide-violet-100">
              {checkedInAttendees.map((attendee) => (
                <li
                  key={attendee.registrationId}
                  className="grid grid-cols-1 items-center gap-y-3 gap-x-4 py-3 lg:grid-cols-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-violet-100"
                      aria-hidden="true"
                    >
                      <UserRound size={25} className="text-violet-700" />
                    </span>
                    <span className="font-medium">{attendee.name}</span>
                  </div>

                  <span className="justify-self-start lg:justify-self-center">
                    {attendee.registrationId}
                  </span>

                  <span className="inline-flex items-center gap-1 justify-self-start lg:justify-self-end whitespace-nowrap rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-700">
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
  );
}
