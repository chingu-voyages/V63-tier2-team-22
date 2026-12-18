import { useMemo, useState } from "react";
import { BarChart3, DollarSign, MapPin, Sparkles, Users } from "lucide-react";
import type { Attendee } from "../components/AttendeeForm";
import type { Concert } from "../../types/concert";
import { formatDate, formatPrice } from "../../types/concert";
import { generatePostEventAnalysis } from "../../services/eventAnalyticsAI";

type AnalyticsProps = {
  concerts: Concert[];
  attendees: Attendee[];
};

function formatReportText(raw: string): string {
  return raw
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .trim();
}

function Analytics({ concerts, attendees }: AnalyticsProps) {
  const userConcerts = useMemo(
    () => concerts.filter((c) => c.source === "user"),
    [concerts],
  );

  const [selectedId, setSelectedId] = useState<string>(() =>
    userConcerts[0] ? String(userConcerts[0].id) : "",
  );
  const [analysis, setAnalysis] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedConcert = useMemo(
    () => userConcerts.find((c) => String(c.id) === selectedId) ?? null,
    [userConcerts, selectedId],
  );

  const concertAttendees = useMemo(() => {
    if (!selectedConcert) return [];
    return attendees.filter((a) =>
      a.concertId
        ? String(a.concertId) === String(selectedConcert.id)
        : a.concertName === selectedConcert.name &&
          a.concertDate === selectedConcert.date,
    );
  }, [attendees, selectedConcert]);

  const stats = useMemo(() => {
    if (!selectedConcert) {
      return {
        actualAttendance: 0,
        expectedAttendance: 0,
        turnout: null as number | null,
        grossRevenue: 0,
        localCount: 0,
        travelingCount: 0,
        topAgeGroup: "N/A",
      };
    }

    const checkedInCount = concertAttendees.filter((a) => a.checkedIn).length;
    const actualAttendance =
      checkedInCount > 0
        ? checkedInCount
        : (selectedConcert.actualAttendance ?? 0);
    const expectedAttendance = selectedConcert.expectedAttendance ?? 0;
    const turnout =
      expectedAttendance > 0
        ? Math.round((actualAttendance / expectedAttendance) * 100)
        : null;
    const grossRevenue = actualAttendance * (selectedConcert.ticketPrice ?? 0);

    const localCount = concertAttendees.filter(
      (a) => a.fanOrigin === "Local",
    ).length;
    const travelingCount = concertAttendees.filter(
      (a) => a.fanOrigin === "Traveling",
    ).length;

    const ageCounts: Record<string, number> = {};
    for (const a of concertAttendees) {
      if (a.ageGroup) {
        ageCounts[a.ageGroup] = (ageCounts[a.ageGroup] ?? 0) + 1;
      }
    }

    const topAgeEntry = Object.entries(ageCounts).sort(
      (a, b) => b[1] - a[1],
    )[0];

    return {
      actualAttendance,
      expectedAttendance,
      turnout,
      grossRevenue,
      localCount,
      travelingCount,
      topAgeGroup: topAgeEntry
        ? `${topAgeEntry[0]} (${topAgeEntry[1]})`
        : "N/A",
    };
  }, [selectedConcert, concertAttendees]);

  const handleRunAnalysis = async () => {
    if (!selectedConcert) return;
    setLoading(true);
    setError("");

    try {
      const result = await generatePostEventAnalysis(
        selectedConcert,
        attendees,
      );
      setAnalysis(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not run analysis.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full bg-[#FAF8FF] px-4 py-7 md:px-7">
      <div className="mx-auto max-w-[1450px]">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#26153B]">
              Concert Analytics
            </h1>
            <p className="mt-1 text-sm text-[#81768F]">
              Check turnout, ticket revenue, and crowd breakdown by show.
            </p>
          </div>

          <select
            value={selectedId}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setAnalysis("");
              setError("");
            }}
            aria-label="Select concert for analytics"
            className="rounded-xl border border-[#CEC4DD] bg-white px-4 py-3 text-sm text-[#35254E] outline-none focus:border-[#7900F9]"
          >
            {userConcerts.length === 0 ? (
              <option value="">No concerts yet</option>
            ) : (
              userConcerts.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name} ({formatDate(c.date)})
                </option>
              ))
            )}
          </select>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="relative flex items-center gap-3 overflow-hidden rounded-xl border border-[#EDE5F8] bg-white px-4 py-5 shadow-sm">
            <div className="relative z-10 flex items-center gap-3">
              <div className="rounded-full bg-[#F1E6FF] p-3 text-[#7900F9]">
                <Users size={22} />
              </div>
              <div>
                <p className="text-xs text-[#9589A8]">Turnout</p>
                <p className="mt-1 text-xl font-bold text-[#392A55]">
                  {stats.actualAttendance} / {stats.expectedAttendance}
                  {stats.turnout != null ? ` (${stats.turnout}%)` : ""}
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
          <div className="relative flex items-center gap-3 overflow-hidden rounded-xl border border-[#EDE5F8] bg-white px-4 py-5 shadow-sm">
            <div className="relative z-10 flex items-center gap-3">
              <div className="rounded-full bg-[#F1E6FF] p-3 text-[#7900F9]">
                <DollarSign size={22} />
              </div>
              <div>
                <p className="text-xs text-[#9589A8]">Gross Revenue</p>
                <p className="mt-1 text-xl font-bold text-[#392A55]">
                  {formatPrice(stats.grossRevenue)}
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

          <div className="relative flex items-center gap-3 overflow-hidden rounded-xl border border-[#EDE5F8] bg-white px-4 py-5 shadow-sm">
            <div className="relative z-10 flex items-center gap-3">
              <div className="rounded-full bg-[#F1E6FF] p-3 text-[#7900F9]">
                <MapPin size={22} />
              </div>
              <div>
                <p className="text-xs text-[#9589A8]">Crowd Origin</p>
                <p className="mt-1 text-xl font-bold text-[#392A55]">
                  {stats.localCount} Local · {stats.travelingCount} Travel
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

          <div className="relative flex items-center gap-3 overflow-hidden rounded-xl border border-[#EDE5F8] bg-white px-4 py-5 shadow-sm">
            <div className="relative z-10 flex items-center gap-3">
              <div className="rounded-full bg-[#F1E6FF] p-3 text-[#7900F9]">
                <BarChart3 size={22} />
              </div>
              <div>
                <p className="text-xs text-[#9589A8]">Biggest Age Group</p>
                <p className="mt-1 text-xl font-bold text-[#392A55]">
                  {stats.topAgeGroup}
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

        <section className="rounded-xl border border-[#EDE5F8] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-[#392A55]">
                <Sparkles size={18} className="text-[#7900F9]" />
                Numbers Breakdown
              </h2>
              <p className="mt-1 text-xs text-[#81768F]">
                Quick summary of attendance, revenue, and attendee splits for
                this show.
              </p>
            </div>

            <button
              type="button"
              disabled={!selectedConcert || loading}
              onClick={handleRunAnalysis}
              className="rounded-xl bg-[#7900F9] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6500D1] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Running..." : "Generate Post-Concert AI Report"}
            </button>
          </div>

          {error && (
            <p role="alert" className="mt-4 text-sm text-red-600">
              {error}
            </p>
          )}

          {analysis ? (
            <div className="mt-5 whitespace-pre-wrap rounded-xl border border-[#ECE4F8] bg-[#FAF8FF] p-4 text-sm leading-relaxed text-[#2C2045]">
              {formatReportText(analysis)}
            </div>
          ) : (
            <p className="mt-5 text-sm text-[#81768F]">
              {userConcerts.length === 0
                ? "Create a concert first to see its analytics."
                : "Pick a concert and click Generate Post-Concert AI Report to see the breakdown."}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

export default Analytics;
