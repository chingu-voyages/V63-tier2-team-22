import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import listPlugin from "@fullcalendar/react/list";
import classicThemePlugin from "@fullcalendar/react/themes/classic";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "@fullcalendar/react/themes/classic/palette.css";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
  X,
} from "lucide-react";
import ConcertImage from "../components/ConcertImage";
import { useState, useRef, useEffect } from "react";
import { formatDate, formatTime, type Concert } from "../../types/concert";

type CalendarProps = {
  concerts: Concert[];
};

export default function Calendar({ concerts }: CalendarProps) {
  // Filter upcoming concerts based on the current calendar date
  const [calendarDate, setCalendarDate] = useState(() => new Date());
  const [selectedConcert, setSelectedConcert] = useState<Concert | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const nextMonth = new Date(
    calendarDate.getFullYear(),
    calendarDate.getMonth() + 1,
    1,
  );

  const year = nextMonth.getFullYear();
  const month = String(nextMonth.getMonth() + 1).padStart(2, "0");
  const nextMonthStart = `${year}-${month}-01`;

  const upcoming = concerts
    .filter(
      (concert) => concert.source === "user" && concert.date >= nextMonthStart,
    )
    .sort(
      (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time),
    );

  // Display concerts on calendar
  const calendarEvents = concerts.map((concert) => ({
    id: String(concert.id),
    title: concert.name,
    start: concert.date,
    allDay: true,
  }));

  useEffect(() => {
    const dialog = dialogRef.current;

    if (selectedConcert && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [selectedConcert]);

  return (
    <div
      className="
      grid gap-6 lg:grid-cols-[minmax(0,1fr)_240px]
    [--fc-classic-button:#f0e7ff]
    [--fc-classic-button-border:#f0e7ff]
    [--fc-classic-button-foreground:#6d28d9]
    [--fc-classic-button-strong:#e5d5ff]
    [--fc-classic-button-strong-border:#e5d5ff]"
    >
      {/* Main calendar */}
      <div className="@container min-w-0 h-[480px] md:h-[620px] lg:h-[800px]">
        <FullCalendar
          plugins={[
            dayGridPlugin,
            timeGridPlugin,
            listPlugin,
            classicThemePlugin,
          ]}
          initialView="dayGridMonth"
          headerToolbar={{
            start: "",
            center: "prev calendarIcon title next",
            end: "dayGridMonth,timeGridWeek,listWeek",
          }}
          toolbarTitleClass="font-semibold text-violet-700"
          toolbarClass="
          grid! grid-cols-1 items-center gap-2
          [&>*]:justify-self-center!
          @min-[760px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]
          @min-[760px]:[&>*:last-child]:justify-self-end!"
          toolbarElements={{
            calendarIcon: () => (
              <CalendarDays
                className="size-6 text-violet-700 translate-y-px"
                aria-hidden="true"
              />
            ),
          }}
          buttons={{
            listWeek: {
              text: "Agenda",
            },
            prev: {
              iconContent: (
                <ChevronLeft className="size-3.5" aria-hidden="true" />
              ),
            },
            next: {
              iconContent: (
                <ChevronRight className="size-3.5" aria-hidden="true" />
              ),
            },
          }}
          fixedWeekCount={false}
          events={calendarEvents}
          eventClick={(event) => {
            // Find and store the concert clicked by the user for concert details modal
            const concert = concerts.find(
              (concert) => String(concert.id) === event.event.id,
            );
            if (concert) {
              setSelectedConcert(concert);
            }
          }}
          eventColor="#7008e7"
          eventClass="cursor-pointer"
          eventContrastColor="#ffffff"
          height="100%"
          buttonClass={({ isSelected }) =>
            isSelected ? "bg-violet-700! text-white!" : ""
          }
          datesSet={({ view }) => setCalendarDate(view.calendar.getDate())}
        />
      </div>
      <aside className="flex flex-col gap-10">
        <div>
          <h1 className="font-semibold">Upcoming Events</h1>
          {upcoming.length === 0 ? (
            <p>No upcoming events</p>
          ) : (
            <ul className="space-y-3">
              {upcoming.map((concert) => (
                <li key={concert.id} className="flex gap-2 items-center">
                  <ConcertImage
                    concert={concert}
                    className="size-10 shrink-0 rounded-md"
                    alt=""
                  />
                  <div>
                    <h2>{concert.name}</h2>
                    <time
                      dateTime={`${concert.date}T${concert.time}`}
                      className="block"
                    >
                      {formatDate(concert.date)} • {formatTime(concert.time)}
                    </time>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
      {/* Concert details modal */}
      <dialog
        ref={dialogRef}
        aria-labelledby="concert-details-title"
        onClose={() => setSelectedConcert(null)}
        className="m-auto w-11/12 max-w-md rounded-xl bg-white p-6 shadow-lg backdrop:bg-black/50"
      >
        {selectedConcert && (
          <div className="flex items-center gap-4">
            <div className="min-w-0">
              <ConcertImage
                concert={selectedConcert}
                className="size-30 shrink-0 rounded-md"
                alt=""
              ></ConcertImage>
              <h2
                className="mt-3 text-xl font-semibold text-[#392A55]"
                id="concert-details-title"
              >
                {selectedConcert.name}
              </h2>
              <div className="flex items-center text-sm text-[#6F627D] gap-2 mt-3">
                <CalendarDays size={18} className="shrink-0 text-[#7900F9]" />
                <p>
                  {formatDate(selectedConcert.date)} ·{" "}
                  {formatTime(selectedConcert.time)}
                </p>
              </div>
              <div className="flex items-center text-sm text-[#6F627D] gap-2">
                <MapPin size={18} className="shrink-0 text-[#7900F9]" />
                <p>{selectedConcert.location}</p>
              </div>
              <div className="mt-3 text-[#6F627D]">
                <p>{selectedConcert.description}</p>
              </div>
            </div>

            <form method="dialog" className="ml-auto self-start shrink-0">
              <button
                type="submit"
                aria-label="Close concert details"
                className="cursor-pointer"
              >
                <X aria-hidden="true" />
              </button>
            </form>
          </div>
        )}
      </dialog>
    </div>
  );
}
