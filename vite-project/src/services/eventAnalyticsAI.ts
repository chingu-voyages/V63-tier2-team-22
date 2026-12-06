//import { analyticsModel } from "../firebase/config";
import type { Attendee } from "../assets/components/AttendeeForm";
import type { Concert } from "../types/concert";

export interface EventAnalyticsPayload {
  event: {
    name: string;
    artist?: string;
    genre?: string;
    date: string;
    location: string;
    ticketPrice: number;
  };
  metrics: {
    expectedAttendance: number;
    actualAttendance: number;
    turnoutRate: number | null;
    registeredAttendees: number;
    projectedRevenue: number;
    grossRevenue: number;
    ageBreakdown: Record<string, number>;
    originBreakdown: Record<string, number>;
  };
}

export async function generatePostEventAnalysis(
  concert: Concert,
  attendees: Attendee[],
): Promise<string> {
  const matchingAttendees = attendees.filter((a) =>
    a.concertId
      ? String(a.concertId) === String(concert.id)
      : a.concertName === concert.name && a.concertDate === concert.date,
  );

  const checkedInCount = matchingAttendees.filter((a) => a.checkedIn).length;
  const actualAttendance =
    checkedInCount > 0 ? checkedInCount : (concert.actualAttendance ?? 0);
  const expectedAttendance = concert.expectedAttendance ?? 0;
  const turnoutRate =
    expectedAttendance > 0
      ? Math.round((actualAttendance / expectedAttendance) * 100)
      : null;

  const grossRevenue = actualAttendance * (concert.ticketPrice ?? 0);
  const projectedRevenue = expectedAttendance * (concert.ticketPrice ?? 0);

  const ageBreakdown = matchingAttendees.reduce<Record<string, number>>(
    (acc, a) => {
      const key = a.ageGroup || "unknown";
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    },
    {},
  );

  const originBreakdown = matchingAttendees.reduce<Record<string, number>>(
    (acc, a) => {
      const key = a.fanOrigin || "Unknown";
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    },
    {},
  );

  const payload: EventAnalyticsPayload = {
    event: {
      name: concert.name,
      artist: concert.artist,
      genre: concert.genre,
      date: concert.date,
      location: concert.location,
      ticketPrice: concert.ticketPrice ?? 0,
    },
    metrics: {
      expectedAttendance,
      actualAttendance,
      turnoutRate,
      registeredAttendees: matchingAttendees.length,
      projectedRevenue,
      grossRevenue,
      ageBreakdown,
      originBreakdown,
    },
  };

  const prompt = [
    "You are an event analytics assistant helping concert planners evaluate post-event success:",
    "- (Size & Revenue): Expected vs. actual attendance, turnout percentage, projected vs. gross revenue.",
    "- (Demographics & Reach): Age group distribution and Local vs. Traveling split.",
    "Provide a clear Quantitative Analysis based on this data:",
    JSON.stringify(payload, null, 2),
  ].join("\n");

  //const result = await analyticsModel.generateContent(prompt);
  //return result.response.text();
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing VITE_GEMINI_API_KEY in environment variables.");
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    },
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const rawText =
    data.candidates?.[0]?.content?.parts?.[0]?.text ?? "No analysis generated.";

  return rawText
    .replace(
      /\n*#{1,6}\s*\*?\*?(?:Section\s*2[:\s-]*)?(?:Qualitative Analysis|Tier\s*3).*$/is,
      "",
    )
    .trim();
}
