//import { LogIn } from "lucide-react";
import {
  ArrowRight,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  CheckCircle2,
  History,
  MapPin,
  Megaphone,
  Music2,
  ClipboardMinus,
  Sparkles,
  Ticket,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import concertBanner from "../images/concert-banner.png";

type HomeProps = {
  onGuestLogin: () => void;
  onLogin: () => void;
};

type Feature = {
  icon: LucideIcon;
  title: string;
  description: string;
  gradient: string; // icon tile colors
};

// What the app does — display only, no actions
const features: Feature[] = [
  {
    icon: CalendarDays,
    title: "Concerts",
    description:
      "Create your own events and browse live concerts, with genre, ticket price per person and audience demographics.",
    gradient: "from-[#7900F9] to-[#B46CFF]",
  },
  {
    icon: UsersRound,
    title: "Attendees",
    description:
      "Keep every registration in one list and filter by concert or check-in status.",
    gradient: "from-[#E33266] to-[#FF8BA7]",
  },
  {
    icon: ClipboardMinus,
    title: "Check-In Summary",
    description:
      "View expected attendance, check-in progress, and recent check-ins for each concert.",
    gradient: "from-[#15934E] to-[#4ADE80]",
  },
  {
    icon: Megaphone,
    title: "AI Promotions",
    description:
      "Generate an email subject, body and social caption for any concert in seconds.",
    gradient: "from-[#F59E0B] to-[#FCD34D]",
  },
  {
    icon: ChartNoAxesColumnIncreasing,
    title: "Analytics",
    description:
      "Compare expected and actual attendance, revenue and the crowd you drew.",
    gradient: "from-[#2563EB] to-[#60A5FA]",
  },
  {
    icon: History,
    title: "Event History",
    description:
      "Look back at past shows and log the real turnout once the lights go down.",
    gradient: "from-[#7C3AED] to-[#E879F9]",
  },
];

const steps = [
  {
    title: "Create your concert",
    description:
      "Add the date, venue, genre, ticket price and who you expect to show up.",
  },
  {
    title: "Fill the room",
    description:
      "Register attendees and send them AI-written promotional copy.",
  },
  {
    title: "Check in and learn",
    description:
      "Check fans in on the night, then see how the show really did.",
  },
];

const genres = [
  "Pop",
  "Rock",
  "Hip-Hop",
  "R&B",
  "Country",
  "EDM",
  "Jazz",
  "Indie",
  "Latin",
  "Metal",
  "Folk",
  "Classical",
];

function GuestButton({
  onClick,
  variant = "solid",
}: {
  onClick: () => void;
  variant?: "solid" | "light";
}) {
  const styles =
    variant === "solid"
      ? "bg-gradient-to-r from-[#7900F9] to-[#B046FF] text-white shadow-lg shadow-purple-900/40 hover:brightness-110"
      : "bg-white text-[#5B00C2] shadow-lg hover:bg-purple-50";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex cursor-pointer items-center gap-2 rounded-xl px-6 py-3 font-semibold transition ${styles}`}
    >
      Login as a Guest
      <ArrowRight
        size={18}
        aria-hidden="true"
        className="transition-transform group-hover:translate-x-1"
      />
    </button>
  );
}

// Animated equalizer bars (decorative)
function Equalizer({ className = "" }: { className?: string }) {
  const delays = ["0s", "0.2s", "0.45s", "0.1s", "0.35s"];
  return (
    <div className={`flex h-6 items-end gap-1 ${className}`} aria-hidden="true">
      {delays.map((delay, i) => (
        <span
          key={i}
          className="h-full w-1.5 origin-bottom scale-y-50 rounded-full bg-gradient-to-t from-[#7900F9] to-[#E879F9] motion-safe:animate-equalizer"
          style={{ animationDelay: delay }}
        />
      ))}
    </div>
  );
}

// A small, illustrative mock of the app (not real data) for the hero
function PreviewCard() {
  return (
    <div className="relative motion-safe:animate-float">
      <div className="w-[320px] rounded-2xl border border-white/15 bg-white/10 p-5 text-left shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-[#7900F9] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
            Your event
          </span>
          <Equalizer />
        </div>
        <h3 className="mt-3 text-lg font-bold">Midnight Echoes Live</h3>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-purple-100">
          <CalendarDays size={13} aria-hidden="true" /> Sat · 8:00 PM
          <MapPin size={13} className="ml-2" aria-hidden="true" /> Riverside
          Arena
        </p>

        <div className="mt-4">
          <div className="flex justify-between text-xs text-purple-100">
            <span>Checked in</span>
            <span className="font-semibold text-white">72%</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-[#7900F9] to-[#E879F9]" />
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-black/25 p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#E9D5FF]">
            <Sparkles size={12} aria-hidden="true" /> AI caption
          </p>
          <p className="mt-1 text-xs leading-5 text-purple-50">
            The night is almost here. Grab your crew, find your spot up front
            and get loud. #LiveMusic #MidnightEchoes
          </p>
        </div>
      </div>

      {/* Floating check-in toast */}
      <div className="absolute -bottom-5 -left-10 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-medium text-[#26153B] shadow-xl">
        <CheckCircle2 size={16} className="text-[#15934E]" aria-hidden="true" />
        253 checked in
      </div>
    </div>
  );
}

//function Home({ onGuestLogin, onLogin }: HomeProps) {
// onLogin is kept for the Log In button below once real login is added
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function Home({ onGuestLogin, onLogin: _onLogin }: HomeProps) {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-16 pb-6 md:gap-20">
      {/* Hero */}
      <section
        className="relative isolate overflow-hidden rounded-3xl bg-cover bg-center px-6 py-16 text-white md:px-14 md:py-20"
        style={{
          backgroundImage: `linear-gradient(100deg, rgba(16, 7, 38, 0.97) 0%, rgba(26, 10, 58, 0.85) 45%, rgba(40, 12, 80, 0.55) 100%), url(${concertBanner})`,
        }}
      >
        {/* Glow blobs */}
        <div
          className="absolute -left-24 -top-24 -z-10 h-72 w-72 rounded-full bg-[#7900F9]/40 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-32 right-10 -z-10 h-80 w-80 rounded-full bg-[#E879F9]/30 blur-3xl"
          aria-hidden="true"
        />

        <div className="flex flex-col items-center gap-14 lg:flex-row lg:justify-between">
          <div className="max-w-[580px] text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-purple-100 backdrop-blur">
              <Equalizer className="h-3.5 gap-0.5 [&>span]:w-1" />
              Concert management, start to encore
            </span>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] md:text-6xl">
              Run every show from{" "}
              <span className="bg-gradient-to-r from-[#C084FC] via-[#E879F9] to-[#F9A8D4] bg-clip-text text-transparent">
                one place.
              </span>
            </h1>

            <p className="mt-5 text-base leading-7 text-purple-100 md:text-lg">
              VibeTrack helps promoters create concerts, fill the room, check
              fans in and learn what worked, all without juggling spreadsheets.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4 lg:justify-start">
              <GuestButton onClick={onGuestLogin} />

              {/* Login */}
              {/* <button
                type="button"
                onClick={onLogin}
                className="flex shrink-0 items-center gap-2 rounded-xl bg-purple-700 px-4 py-2.5 font-semibold text-white transition-colors hover:bg-purple-800 md:px-6 cursor-pointer"
              >
                <LogIn size={19} />
                <span>Log In</span>
              </button> */}

              <a
                href="#features"
                className="rounded-xl border border-white/50 px-6 py-3 font-semibold text-white backdrop-blur transition-colors hover:bg-white/10"
              >
                See what it does
              </a>
            </div>

            <p className="mt-4 text-sm text-purple-200">
              No sign-up needed. Explore with a guest account.
            </p>
          </div>

          <div className="hidden pb-6 sm:block">
            <PreviewCard />
          </div>
        </div>
      </section>

      {/* Scrolling genre strip */}
      <div
        className="-my-6 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]"
        aria-hidden="true"
      >
        <div className="flex w-max gap-3 motion-safe:animate-marquee">
          {[...genres, ...genres].map((genre, i) => (
            <span
              key={i}
              className="flex items-center gap-2 rounded-full border border-[#E5DDF2] bg-white px-4 py-2 text-sm font-medium text-[#5B4A75]"
            >
              <Music2 size={14} className="text-[#7900F9]" />
              {genre}
            </span>
          ))}
        </div>
      </div>

      {/* Features */}
      <section id="features" className="scroll-mt-6">
        <div className="mx-auto max-w-[640px] text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#7900F9]">
            Everything in one dashboard
          </p>
          <h2 className="mt-2 text-3xl font-bold text-[#26153B] md:text-4xl">
            Built for the whole life of a concert
          </h2>
          <p className="mt-3 text-[#81768F]">
            From the first ticket to the final count, each part of the show has
            a home.
          </p>
        </div>

        <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, description, gradient }) => (
            <li
              key={title}
              className="group relative overflow-hidden rounded-2xl border border-[#EEE5FA] bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#D9C2FF] hover:shadow-xl hover:shadow-purple-200/60"
            >
              {/* Soft color wash on hover */}
              <div
                className={`absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br ${gradient} opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-25`}
                aria-hidden="true"
              />
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} text-white shadow-md`}
              >
                <Icon size={24} aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[#392A55]">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#81768F]">
                {description}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works — dark "stage" section */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-[#140A2D] px-6 py-14 text-white md:px-12">
        <div
          className="absolute left-1/2 top-0 -z-10 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-[#7900F9]/35 blur-3xl"
          aria-hidden="true"
        />
        <h2 className="text-center text-3xl font-bold md:text-4xl">
          How it works
        </h2>
        <p className="mt-3 text-center text-purple-200">
          Three steps from idea to encore.
        </p>

        <ol className="relative mt-12 grid grid-cols-1 gap-10 md:grid-cols-3">
          {/* Line connecting the steps (desktop) */}
          <div
            className="absolute left-[16%] right-[16%] top-7 hidden h-px bg-gradient-to-r from-transparent via-[#B46CFF] to-transparent md:block"
            aria-hidden="true"
          />
          {steps.map((step, i) => (
            <li
              key={step.title}
              className="relative flex flex-col items-center text-center"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#7900F9] to-[#E879F9] text-xl font-bold shadow-lg shadow-purple-900/50 ring-4 ring-[#140A2D]">
                {i + 1}
              </span>
              <h3 className="mt-5 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 max-w-[280px] text-sm leading-6 text-purple-200">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Closing call to action */}
      <section
        className="relative isolate overflow-hidden rounded-3xl bg-cover bg-center px-6 py-14 text-center text-white md:px-12"
        style={{
          backgroundImage: `linear-gradient(120deg, rgba(91, 0, 194, 0.95), rgba(176, 70, 255, 0.85)), url(${concertBanner})`,
        }}
      >
        <Ticket size={36} className="mx-auto opacity-90" aria-hidden="true" />
        <h2 className="mt-3 text-3xl font-bold md:text-4xl">
          Ready for your next show?
        </h2>
        <p className="mx-auto mt-3 max-w-[480px] text-purple-100">
          Jump in with a guest account and try every feature. No sign-up, no
          setup.
        </p>
        <div className="mt-7 flex justify-center">
          <GuestButton onClick={onGuestLogin} variant="light" />
        </div>
      </section>
    </div>
  );
}

export default Home;
