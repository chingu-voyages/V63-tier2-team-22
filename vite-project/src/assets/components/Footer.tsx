// The same footer on every page (the app and the attendee check-in screen)
function Footer() {
  return (
    <footer className="mt-auto flex w-full items-center justify-center px-4 py-5 text-center">
      <a
        href="https://github.com/chingu-voyages/v63-tier2-team-22"
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm font-semibold text-[#5B3F86] hover:text-[#7900F9] hover:underline"
      >
        Team 22 GitHub Repository
      </a>
    </footer>
  );
}

export default Footer;
