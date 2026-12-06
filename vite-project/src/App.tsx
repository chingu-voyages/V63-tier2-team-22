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

  const [currentPage, setCurrentPage] = useState(
    () => sessionStorage.getItem("vibetrack_current_page") || "dashboard",
  );

  // Persist session information
  useEffect(() => {
    sessionStorage.setItem("vibetrack_is_guest", String(isGuest));
    sessionStorage.setItem("vibetrack_is_login", String(isLogin));
    sessionStorage.setItem("vibetrack_current_page", currentPage);
  }, [isGuest, isLogin, currentPage]);

  // Firestore data
  const stored = useStoredConcerts();
  const attendeeStore = useStoredAttendees();

  // Persist guest-created concerts
  const [guestConcerts, setGuestConcerts] = useState<Concert[]>(() =>
    getSessionData<Concert[]>("vibetrack_guest_concerts", []),
  );

  useEffect(() => {
    sessionStorage.setItem(
      "vibetrack_guest_concerts",
      JSON.stringify(guestConcerts),
    );
  }, [guestConcerts]);

  // Merge stored concerts and guest concerts
  const guestIds = new Set(guestConcerts.map((c) => c.id));

  const concerts = [
    ...stored.concerts.filter((c) => !guestIds.has(c.id)),
    ...guestConcerts,
  ];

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
        : sampleUpcoming;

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

  const recent = useRecentConcerts(
    live.status === "loading" ? null : upcomingArtists,
  );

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

  // Save concert
  const handleSaveConcert = async (values: ConcertFormValues) => {
    if (isGuest) {
      if (editingConcert) {
        const edited = {
          ...editingConcert,
          ...values,
        };

        setGuestConcerts((prev) =>
          prev.some((c) => c.id === edited.id)
            ? prev.map((c) => (c.id === edited.id ? edited : c))
            : [...prev, edited],
        );
      } else {
        const now = Date.now();

        setGuestConcerts((prev) => [
          ...prev,
          {
            id: `guest-${now}`,
            source: "user",
            createdAt: now,
            ...values,
          },
        ]);
      }
    } else {
      if (editingConcert) {
        await stored.saveConcert({
          ...editingConcert,
          ...values,
        });
      } else {
        await stored.saveConcert({
          source: "user",
          createdAt: Date.now(),
          ...values,
        });
      }
    }

    // Close modal only after successful save
    setIsFormOpen(false);
    setEditingConcert(null);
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
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      {(isGuest || isLogin) && (
        <Sidebar
          onGuestLogin={handleGuestLogin}
          isGuest={isGuest}
          onNavigate={(page) => {
            if (page === "home") {
              handleBackHome();
            } else {
              setCurrentPage(page);
            }
          }}
          currentPage={currentPage}
        />
      )}

      {/* Main Layout */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />

        <main className="flex w-full flex-1 flex-col gap-4 px-5 pt-4 pb-6">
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
          ) : currentPage === "event-history" ? (
            <EventHistory
              recent={recent.concerts}
              owned={myConcerts}
              upcomingArtists={upcomingArtists}
              status={recent.status}
              error={recent.error}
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

        {/* Footer */}
        <footer className="mt-auto flex w-full items-center justify-center py-6 text-center">
          <Footer />
        </footer>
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
