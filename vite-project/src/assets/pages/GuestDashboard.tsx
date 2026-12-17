import type { Concert } from "../../types/concert";

import {
  CalendarDays,
  Users,
  CheckCircle,
  BarChart3,
  Plus,
  Music2,
  Info,
  ClipboardMinus,
} from "lucide-react";

type GuestDashboardProps = {
  onNavigate: (page: string) => void;
  onBackHome: () => void;
  concerts: Concert[];
  totalAttendees: number;
  checkedInAttendees: number;
};

const quickActions = [
  { label: "Manage Attendees", icon: Users, page: "attendees" },
  {
    label: "Concert Check-In Summary",
    icon: ClipboardMinus,
    page: "check-in-summary",
  },
];

function GuestDashboard({
  onNavigate,
  concerts,
  totalAttendees,
  checkedInAttendees,
}: GuestDashboardProps) {
  const today = new Date();
  const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const activeConcerts = concerts.filter((concert) => concert.date >= todayISO);

  const attendanceRate =
    totalAttendees > 0
      ? Math.round((checkedInAttendees / totalAttendees) * 100)
      : 0;

  const stats = [
    {
      label: "Total Concerts",
      icon: CalendarDays,
      value: activeConcerts.length,
    },
    {
      label: "Total Attendees",
      icon: Users,
      value: totalAttendees,
    },
    {
      label: "Checked In",
      icon: CheckCircle,
      value: checkedInAttendees,
    },
    {
      label: "Attendance Rate",
      icon: BarChart3,
      value: `${attendanceRate}%`,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-8">
      {/* Welcome Section */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">Guest Dashboard</h1>
          <p className="mt-3 text-lg text-gray-600">
            Your concert management workspace.
          </p>
        </div>
      </div>
      <section className="flex min-h-[180px] flex-col justify-center rounded-xl bg-gradient-to-r from-[#291544] to-[#54278A] p-6 text-white">
        <p className="text-xs font-medium tracking-wider text-purple-200">
          WELCOME TO VIBETRACK
        </p>

        <h2 className="mt-2 text-2xl font-bold">
          Let's create something unforgettable.
        </h2>

        <p className="mt-1.5 text-sm text-purple-100">
          Start organizing your first concert and explore VibeTrack's management
          tools.
        </p>

        <button
          type="button"
          onClick={() => onNavigate("concerts")}
          className="mt-4 flex w-fit items-center gap-2 rounded-lg bg-purple-600 px-5 py-2.5 text-sm font-medium hover:bg-purple-700 cursor-pointer"
        >
          Concerts
        </button>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="relative overflow-hidden rounded-xl border border-purple-100 bg-white px-5 py-5"
            >
              <div className="relative z-10 flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-purple-100/80 text-purple-600">
                  <Icon size={24} />
                </div>

                <div>
                  <p className="text-3xl font-bold leading-tight text-gray-900">
                    {stat.value}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">{stat.label}</p>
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
          );
        })}
      </section>

      <section className="rounded-xl border border-purple-100 bg-white p-6">
        <div className="mb-6 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-xl font-bold">Your Concerts</h2>

          <button
            type="button"
            onClick={() => onNavigate("concerts")}
            className="text-sm text-purple-700 hover:underline cursor-pointer"
          >
            View All Current and Upcoming Concerts
          </button>
        </div>

        {activeConcerts.length === 0 ? (
          <div className="flex flex-col items-center rounded-lg border-2 border-dashed border-purple-200 px-6 py-12 text-center">
            <Music2 size={36} className="mb-4 text-purple-700" />

            <h3 className="text-lg font-semibold">No concerts yet</h3>

            <p className="mt-2 max-w-md text-sm text-gray-600">
              Create your first concert to start managing attendees, check-ins,
              and concert performance.
            </p>

            <button
              type="button"
              onClick={() => onNavigate("concerts")}
              className="mt-5 flex items-center gap-2 rounded-lg bg-purple-700 px-5 py-3 text-white hover:bg-purple-800 cursor-pointer"
            >
              <Plus size={18} />
              Create Concert
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {activeConcerts.slice(0, 6).map((concert) => (
              <div
                key={concert.id}
                className="flex items-center justify-between rounded-lg border border-purple-100 p-4"
              >
                <div className="flex items-center gap-4">
                  <div className="rounded-lg bg-purple-100 p-3">
                    <Music2 size={24} className="text-purple-700" />
                  </div>

                  <div>
                    <h3 className="font-semibold">{concert.name}</h3>

                    <p className="mt-1 text-sm text-gray-600">
                      {concert.date} · {concert.location}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="font-semibold text-purple-700">
                    {concert.expectedAttendance}
                  </p>

                  <p className="text-xs text-gray-500">Expected attendees</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">Explore VibeTrack</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <button
                key={action.label}
                type="button"
                onClick={() => onNavigate(action.page)}
                className="group relative flex items-center gap-4 overflow-hidden rounded-xl border border-purple-100 bg-white px-5 py-5 text-left transition hover:border-purple-200 hover:bg-purple-50/40 cursor-pointer"
              >
                <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-purple-100/80 text-purple-600 transition group-hover:bg-purple-100">
                  <Icon size={24} />
                </div>

                <span className="relative z-10 font-medium text-gray-900">
                  {action.label}
                </span>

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
              </button>
            );
          })}
        </div>
      </section>

      <div className="flex items-start gap-3 rounded-xl bg-purple-50 p-5">
        <Info size={22} className="shrink-0 text-purple-700" />

        <div>
          <h3 className="font-semibold">You're using Guest Mode</h3>

          <p className="mt-1 text-sm text-gray-600">
            Explore VibeTrack without creating an account. Create concerts,
            manage attendees, and track attendance.
          </p>
        </div>
      </div>
    </div>
  );
}

export default GuestDashboard;
