import { Music2 } from "lucide-react";
import type { Concert } from "../../types/concert";

type CheckInSummaryListProps = {
  concerts: Concert[];
  onViewCheckIn: (concert: Concert) => void;
};

export default function CheckInSummaryList({
  concerts,
  onViewCheckIn,
}: CheckInSummaryListProps) {
  return (
    <div className="min-h-full bg-[#FAF8FF] px-4 py-7 md:px-7">
      <div className="mx-auto max-w-[1450px]">
        {/* Page title */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-[#26153B]">
            Check-In Summary
          </h1>
          <p className="mt-1 text-sm text-[#81768F]">
            Find check-in summaries for your concerts.
          </p>
        </div>

        {concerts.length === 0 ? (
          <p className="p-2">No concerts created yet.</p>
        ) : (
          <ul className="flex flex-col gap-3 bg-[#FAF8FF]">
            {concerts.map((concert) => (
              <li
                key={concert.id}
                className="flex flex-col items-start gap-4 rounded-lg border border-purple-100 p-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className="rounded-lg bg-purple-100 p-3">
                    <Music2 size={24} className="text-purple-700" />
                  </div>

                  <div>
                    <h3 className="font-semibold text-xl">{concert.name}</h3>
                    <p className="mt-1 text-sm text-gray-600">
                      {concert.date} · {concert.location}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4 lg:gap-5 lg:flex-nowrap">
                  <div className="flex lg:flex-col items-center lg:text-right gap-x-1">
                    <p className="font-semibold text-purple-700">
                      {concert.expectedAttendance}
                    </p>
                    <p className="text-xs text-gray-500">Expected attendees</p>
                  </div>

                  <button
                    type="button"
                    className="shrink-0 cursor-pointer rounded-md bg-violet-700 px-4 py-2 text-base font-semibold text-white"
                    onClick={() => onViewCheckIn(concert)}
                  >
                    View Check-In Summary
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
