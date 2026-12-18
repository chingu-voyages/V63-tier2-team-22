import { useEffect, useState } from "react";

import Header from "./assets/components/Header";
import Footer from "./assets/components/Footer";
import Sidebar from "./assets/components/SideBar";
import Home from "./assets/pages/Home";
import GuestDashboard from "./assets/pages/GuestDashboard";
import Statbar from "./assets/components/Statbar";
import UpcomingConcerts from "./assets/components/UpcomingConcerts";
import PromoteWithAI from "./assets/components/PromoteWithAI";
import ConcertFormModal from "./assets/components/ConcertFormModal";
import type { Concert, ConcertFormValues } from "./types/concert";
import { sortUpcoming, todayISO } from "./types/concert";
import { useLiveConcerts } from "./hooks/useLiveConcerts";
import { useRecentConcerts } from "./hooks/useRecentConcerts";
import { useStoredConcerts } from "./hooks/useStoredConcerts";
import Attendees from "./assets/components/Attendees";
import Concerts from "./assets/pages/Concerts";
import EventHistory from "./assets/pages/EventHistory";
import Calendar from "./assets/pages/Calendar";
import { useStoredAttendees } from "./hooks/useStoredAttendees";
import CheckInSummary from "./assets/pages/CheckInSummary";
import HeroCard from "./assets/components/HeroCard";
import Analytics from "./assets/pages/Analytics";
import CheckInSummaryList from "./assets/pages/CheckInSummaryList";
import { Mail, X } from "lucide-react";
import { Menu } from "lucide-react";

import {
  describeConcertResult,
  notifyAboutConcert,
} from "./api/localFanNotifications";

// Concert details that appear in the local fan email: changing any of them
// re-sends it with the new details
const EMAILED_FIELDS = [
  "name",
  "date",
  "time",
  "location",
  "description",
  "genre",
  "ticketPrice",
] as const satisfies readonly (keyof Concert)[];

// Header title and subtitle for each page
const PAGE_HEADERS: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: "Dashboard", subtitle: "Manage your concerts" },
  concerts: { title: "Concerts", subtitle: "Browse and manage your shows" },
  calendar: { title: "Calendar", subtitle: "See your shows by date" },
  attendees: { title: "Attendees", subtitle: "Manage your attendee lists" },
  "check-in-summary": {
    title: "Check-In Summary",
    subtitle: "Track who's arrived at each show",
  },
  "check-in": {
    title: "Check-In Summary",
    subtitle: "Track who's arrived at each show",
  },
  analytics: { title: "Analytics", subtitle: "See how your shows performed" },
  "concert-history": {
    title: "Concert History",
    subtitle: "Look back at past concerts",
  },
};

function getPageHeader(page: string) {
  return (
    PAGE_HEADERS[page] ?? {
      title: page
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" "),
      subtitle: "",
    }
  );
}

// Retrieve data from sessionStorage
function getSessionData<T>(key: string, fallback: T): T {
  try {
    const saved = sessionStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

function App() {
  // Authentication and navigation
  const [isGuest, setIsGuest] = useState(
    () => sessionStorage.getItem("vibetrack_is_guest") === "true",
  );

  const [isLogin, setIsLogin] = useState(
    () => sessionStorage.getItem("vibetrack_is_login") === "true",
  );

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [currentPage, setCurrentPage] = useState(() => {
    const saved = sessionStorage.getItem("vibetrack_current_page");
    // "Event History" was renamed "Concert History"
    return (saved === "event-history" ? "concert-history" : saved) || "dashboard";
  });

  // Persist session information
  useEffect(() => {
    sessionStorage.setItem("vibetrack_is_guest", String(isGuest));
    sessionStorage.setItem("vibetrack_is_login", String(isLogin));
    sessionStorage.setItem("vibetrack_current_page", currentPage);
  }, [isGuest, isLogin, currentPage]);

  // Firestore data
  const stored = useStoredConcerts();
  const attendeeStore = useStoredAttendees();

  // Guest concerts used to live only in this tab's sessionStorage, so they
  // vanished with the tab while their attendees (in Firestore) stayed. Move
  // any left over into Firestore once, alongside everything else.
  const { saveConcert } = stored;
  useEffect(() => {
    if (stored.status !== "ready") return;
    const leftover = getSessionData<Concert[]>("vibetrack_guest_concerts", []);
    sessionStorage.removeItem("vibetrack_guest_concerts");
    for (const concert of leftover) {
      saveConcert({ ...concert, id: String(concert.id) }).catch((err) =>
        console.error("Couldn't save a guest concert to Firestore:", err),
      );
    }
  }, [stored.status, saveConcert]);

  const concerts = stored.concerts;

  // Only concerts created by the user, with live check-in counts
  const myConcerts = concerts
    .filter((concert) => concert.source === "user")
    .map((concert) => {
      const checkedInCount = attendeeStore.attendees.filter((a) => {
        if (!a.checkedIn) return false;
        if (a.concertId) {
          return String(a.concertId) === String(concert.id);
        }
        return (
          a.concertName === concert.name &&
          a.concertDate === concert.date &&
          a.concertTime === concert.time
        );
      }).length;

      return {
        ...concert,
        actualAttendance:
          checkedInCount > 0 ? checkedInCount : concert.actualAttendance,
      };
    });
  // Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingConcert, setEditingConcert] = useState<Concert | null>(null);

  // Persist selected concert for Check-In
  const [selectedConcert, setSelectedConcert] = useState<Concert | null>(() =>
    getSessionData<Concert | null>("vibetrack_selected_concert", null),
  );

  useEffect(() => {
    if (selectedConcert) {
      sessionStorage.setItem(
        "vibetrack_selected_concert",
        JSON.stringify(selectedConcert),
      );
    } else {
      sessionStorage.removeItem("vibetrack_selected_concert");
    }
  }, [selectedConcert]);

  // SeatGeek concerts
  const live = useLiveConcerts();

  const external =
    live.status === "ready"
      ? live.concerts
      : live.status === "loading"
        ? []
        : [];

  // Merge all concerts without duplicate IDs
  const ownedIds = new Set(concerts.map((c) => c.id));

  const allConcerts = [
    ...concerts,
    ...external.filter((c) => !ownedIds.has(c.id)),
  ];

  // Upcoming concerts
  const today = todayISO();

  const upcomingConcerts = sortUpcoming(
    allConcerts.filter((c) => c.date >= today),
  );

  // Recent concerts and artists
  const upcomingArtists = [
    ...new Set(
      (live.status === "ready" ? live.concerts : [])
        .map((c) => c.artist)
        .filter((a): a is string => !!a),
    ),
  ];

  const recent = useRecentConcerts();

  // Guest login
  const handleGuestLogin = () => {
    setIsGuest(true);
    setIsLogin(false);
    setCurrentPage("dashboard");
  };

  const handleBackHome = () => {
    setIsGuest(false);
    setIsLogin(false);
    setSelectedConcert(null);
    setCurrentPage("dashboard");

    sessionStorage.removeItem("vibetrack_selected_concert");
  };

  // Create concert
  const openCreateConcert = () => {
    setEditingConcert(null);
    setIsFormOpen(true);
  };

  // Edit concert
  const openEditConcert = (concert: Concert) => {
    setEditingConcert(concert);
    setIsFormOpen(true);
  };

  // Result of emailing local fans about a concert, shown as a banner
  const [fanNotice, setFanNotice] = useState<{
    tone: "info" | "success" | "error";
    text: string;
  } | null>(null);

  // An upcoming concert was created or changed: email local attendees nearby
  const announceToLocalFans = async (
    concert: Concert,
    trigger: "new" | "updated",
  ) => {
    if (concert.date < todayISO()) return;

    setFanNotice({
      tone: "info",
      text: `Looking for local attendees near ${concert.location}…`,
    });
    try {
      const result = await notifyAboutConcert(String(concert.id), trigger);
      setFanNotice({
        tone: result.error ? "error" : result.sent > 0 ? "success" : "info",
        text: describeConcertResult(concert.name, trigger, result),
      });
    } catch (err) {
      setFanNotice({
        tone: "error",
        text:
          err instanceof Error ? err.message : "Couldn't notify local fans.",
      });
    }
  };

  // Save concert
  const handleSaveConcert = async (values: ConcertFormValues) => {
    let saved: Concert;
    let trigger: "new" | "updated" | null = null;

    // Guests and logged-in users are the same anonymous Firebase user, so
    // both save to Firestore (where their attendees already live)
    if (editingConcert) {
      saved = { ...editingConcert, ...values };
      await stored.saveConcert(saved);
      // Re-announce only when something fans see in the email changed
      if (EMAILED_FIELDS.some((key) => editingConcert[key] !== saved[key])) {
        trigger = "updated";
      }
    } else {
      const concert: Omit<Concert, "id"> = {
        source: "user",
        createdAt: Date.now(),
        ...values,
      };
      const id = await stored.saveConcert(concert);
      saved = { ...concert, id };
      trigger = "new";
    }

    // Close modal only after successful save
    setIsFormOpen(false);
    setEditingConcert(null);

    // Runs in the background; the result shows in a banner
    if (trigger) void announceToLocalFans(saved, trigger);
  };

  // Open Check-In
  const handleViewCheckIn = (concert: Concert) => {
    setSelectedConcert(concert);
    setCurrentPage("check-in");
  };

  // Regular login
  const handleLogin = () => {
    setIsLogin(true);
    setIsGuest(false);
    setCurrentPage("dashboard");
  };

  // Filter out all attendees for a specific concert
  const allAttendees = attendeeStore.attendees;
  const checkedInAttendees = allAttendees.filter(
    (attendee) =>
      attendee.concertId === selectedConcert?.id && attendee.checkedIn === true,
  );

  return (
    <div className="flex min-h-screen flex-col bg-gray-100 md:flex-row">
      {/* Sidebar */}
      {(isGuest || isLogin) && (
        <Sidebar
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
          onGuestLogin={() => {
            handleGuestLogin();
            setIsMobileMenuOpen(false);
          }}
          isGuest={isGuest}
          onNavigate={(page) => {
            if (page === "home") {
              handleBackHome();
            } else {
              setCurrentPage(page);
            }
            setIsMobileMenuOpen(false);
          }}
          currentPage={currentPage}
        />
      )}
      {/* Main Layout */}
      <div className="flex min-w-0 flex-1 flex-col">
        {(isGuest || isLogin) && (
          <div className="flex w-full items-center justify-between bg-[#120B1C] px-4 py-3 text-white md:hidden">
            <span className="text-lg font-bold tracking-tight">VibeTrack</span>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMobileMenuOpen}
              className="rounded-lg p-2 hover:bg-white/10"
            >
              <Menu size={24} />
            </button>
          </div>
        )}

        {isGuest || isLogin ? (
          <Header {...getPageHeader(currentPage)} />
        ) : (
          <Header />
        )}

        <main className="flex w-full flex-1 flex-col gap-4 px-5 pt-4 pb-6">
          {fanNotice && (isGuest || isLogin) && (
            <div
              role={fanNotice.tone === "error" ? "alert" : "status"}
              className={`flex items-start justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${
                fanNotice.tone === "success"
                  ? "border-green-200 bg-green-50 text-green-800"
                  : fanNotice.tone === "error"
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-purple-200 bg-purple-50 text-purple-800"
              }`}
            >
              <span className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                {fanNotice.text}
              </span>
              <button
                type="button"
                onClick={() => setFanNotice(null)}
                aria-label="Dismiss"
                className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {!isGuest && !isLogin ? (
            <Home onGuestLogin={handleGuestLogin} onLogin={handleLogin} />
          ) : currentPage === "attendees" ? (
            <Attendees concerts={myConcerts} />
          ) : currentPage === "concerts" ? (
            <Concerts
              concerts={allConcerts}
              onCreate={openCreateConcert}
              onEdit={openEditConcert}
              apiStatus={live.status}
              apiError={live.error}
              storeError={stored.error}
            />
          ) : currentPage === "concert-history" ? (
            <EventHistory
              recent={recent}
              owned={myConcerts}
              upcomingArtists={upcomingArtists}
              onEdit={openEditConcert}
            />
          ) : currentPage === "calendar" ? (
            <Calendar concerts={concerts} />
          ) : currentPage === "analytics" ? (
            <Analytics
              concerts={myConcerts}
              attendees={attendeeStore.attendees}
            />
          ) : currentPage === "check-in-summary" ? (
            <CheckInSummaryList
              concerts={myConcerts}
              onViewCheckIn={handleViewCheckIn}
            />
          ) : currentPage === "check-in" && selectedConcert ? (
            <CheckInSummary
              selectedConcert={selectedConcert}
              checkedInAttendees={checkedInAttendees}
            />
          ) : (
            <>
              {/* DASHBOARD */}
              {currentPage === "dashboard" ? (
                <>
                  <HeroCard onViewCalendar={() => setCurrentPage("calendar")} />

                  {isLogin ? (
                    <>
                      <Statbar />

                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                        <div className="lg:col-span-2">
                          <UpcomingConcerts
                            concerts={upcomingConcerts.slice(0, 5)}
                            onEdit={openEditConcert}
                            onViewAll={() => setCurrentPage("concerts")}
                            apiStatus={live.status}
                            onViewCheckIn={handleViewCheckIn}
                          />
                        </div>

                        <PromoteWithAI />
                      </div>
                    </>
                  ) : (
                    <GuestDashboard
                      onNavigate={setCurrentPage}
                      onBackHome={handleBackHome}
                      concerts={concerts.filter((c) => c.source === "user")}
                      totalAttendees={attendeeStore.attendees.length}
                      checkedInAttendees={
                        attendeeStore.attendees.filter((a) => a.checkedIn)
                          .length
                      }
                    />
                  )}
                </>
              ) : (
                <div className="py-10">
                  <button
                    type="button"
                    onClick={() => setCurrentPage("dashboard")}
                    className="mb-4 text-purple-700 hover:underline"
                  >
                    ← Back to Guest Dashboard
                  </button>

                  <h1 className="text-2xl font-bold text-gray-900">
                    {currentPage
                      .split("-")
                      .map(
                        (word) => word.charAt(0).toUpperCase() + word.slice(1),
                      )
                      .join(" ")}
                  </h1>

                  <p className="mt-2 text-gray-600">
                    This page hasn't been implemented yet.
                  </p>
                </div>
              )}
            </>
          )}
        </main>

        <Footer />
      </div>

      {/* Create / Edit Concert Modal */}
      <ConcertFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingConcert(null);
        }}
        onSave={handleSaveConcert}
        concert={editingConcert}
      />
    </div>
  );
}

export default App;
