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
          <p className="mt-1 text-sm text-[#6F627D]">
            Find check-in summaries for your concerts.
          </p>
        </div>

        {concerts.length === 0 ? (
          <p className="p-2">No concerts created yet.</p>
        ) : (
          <ul className="flex flex-col gap-3 rounded-xl border border-purple-100 bg-white p-4 sm:p-6">
            {concerts.map((concert) => (
              <li
                key={concert.id}
                className="flex flex-col gap-4 rounded-lg border border-purple-100 p-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className="rounded-lg bg-purple-100 p-3">
                    <Music2
                      size={24}
                      className="text-purple-700"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="text-[#43365A]">
                    <h2 className="font-semibold">{concert.name}</h2>
                    <p className="mt-1 text-sm text-gray-600">
                      {concert.date} · {concert.location}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-5">
                  <div className="lg:text-right">
                    <p className="font-semibold text-purple-700">
                      {concert.expectedAttendance}
                    </p>
                    <p className="text-xs text-gray-500">Expected attendees</p>
                  </div>

                  <button
                    type="button"
                    className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-medium text-white hover:bg-purple-800 cursor-pointer"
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
