import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import AttendeeCheckIn from "./assets/pages/AttendeeCheckIn.tsx";

// Check-in links from promotional emails (/?checkin=...) open the attendee
// check-in screen instead of the organizer app.
const isCheckInLink = new URLSearchParams(window.location.search).has("checkin");

createRoot(document.getElementById("root")!).render(
  <StrictMode>{isCheckInLink ? <AttendeeCheckIn /> : <App />}</StrictMode>,
);
