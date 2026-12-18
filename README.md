# VibeTrack - Concert Planning & Analytics

**VibeTrack** is an concert-planning website that helps organizers run concerts more smoothly and see how they perform. Its product direction combines concert setup, attendee management, check-in, and post-concert insights and concert email marketing to past attendees in one place.

Built by **Chingu Voyage 63 - Tier 2 - Team 22**.

**Website Link:** [https://vibetrack-events.netlify.app/](https://vibetrack-events.netlify.app/)


---

## Project Overview

Concert organizers need to coordinate various aspects of the concert to ensure its success. They also need to gauge concert success by reviewing data such as the number of people who attended the concert, their demographics, and how the concert performed against expectations among others. **VibeTrack** makes these details easier to track, review, and act on. Also, the app automatically sends emails to local past attendees that attended any concert at a geographic location if there are new concerts booked at the location.

## Core Functions

### Login Page

Login Page with a catchy text and quick explanation of what the app is about.  Also, a button "See what it does" to show the main features quickly before the user decides to log in.
<p align="center">
  <img src="docs/images/LoginPage.png" alt="VibeTrack Login Page" width="620" />
</p>

### How it works

Short Explanation of each of the features available in the App
<p align="center">
  <img src="docs/images/SeeWhatItDoesScreen.png" alt="VibeTrack Features at a glance" width="620" />
</p>

### Guest Dashboard 
A Centralized location to quickly see concerts created, attendee information and some analytics metrics

<p align="center">
  <img src="docs/images/GuestDashboard.png" alt="VibeTrack Login Page" width="620" />
</p>

### Concerts Page
List of upcoming concerts created by the user with ability to update existings ones and create new concerts.  Also, ability to check  details for other concerts on the website 

<p align="center">
  <img src="docs/images/ConcertsScreen.png" alt="VibeTrack Login Page" width="620" />
</p>

### Calendar Page

Review list of upcoming concerts in a Calendar format for better scheduling and planning

<p align="center">
  <img src="docs/images/CalendarScreen.png" alt="VibeTrack Login Page" width="620" />
</p>

### Attendees Page
View, Edit and Add attendee information as well as up the "checked-in" status for attendees. The screen also gives a current snapshot of the number attendees and checked-in attendees. The page also allows for sending out AI-generated promotional email to attendees about the concert that they have registered for using the AI Sparkle icon marked on the screen. 

<p align="center">
  <img src="docs/images/AttendeesScreen.png" alt="VibeTrack Login Page" width="620" />
</p>

The Promotional Copy screen comes up with a pre-populated email and allows users to edit the generated text or ask for AI to regenerate a new version of it before sending it out.

<p align="center">
  <img src="docs/images/PromotionalCopyScreen.png" alt="VibeTrack Login Page" width="620" />
</p>

### Sample Promotional email

<p align="center">
  <img src="docs/images/PromotionalEmail.png" alt="VibeTrack Login Page" width="620" />
</p>

### Check-In Summary Page

This screen shows the list of concerts for the user and allows user to drill into the actual check-in information by clicking on the "View Check-in Summary" buttons.
<p align="center">
  <img src="docs/images/CheckInSummaryScreen.png" alt="VibeTrack Login Page" width="620" />
</p>

<p align="center">
  <img src="docs/images/CheckInSummaryScreen2.png" alt="VibeTrack Login Page" width="620" />
</p>

### Analytics Page

Shows concert statistics and also generates post-concert analytics when the "AI Post-Concert Report" button is clicked

<p align="center">
  <img src="docs/images/AnalyticsScreen.png" alt="VibeTrack Login Page" width="620" />
</p>

### Concert History Page

Shows history information for concerts in the past 30 days

<p align="center">
  <img src="docs/images/EventHistoryScreen.png" alt="VibeTrack Login Page" width="620" />
</p>


### Product Goals

1. **Simplify concert organizing:** Allow management and review of concert and attendee information.
2. **Make check-in easier:** Track attendee check-ins and demographic information.
3. **Turn concert data into insights:** Summarize attendance, demographic, and revenue information in a way that is easy to understand.
4. **Promote concerts for loyalty:** Send notifications about future concerts to attendees based locally in a given geographic location.

## Tech Stack

| Area                                  | Technology                                                      |
| :------------------------------------ | :-------------------------------------------------------------- |
| **Frontend**                          | React 19, TypeScript 6, Vite 8, Tailwind CSS 4                  |
| **Backend**                           | Firebase 13, Netlify functions                                  |
| **AI**                                | Anthropic - Promotions, Gemini - Analytics                      |
| **Calendar Management**               | FullCalendar                                                    |
| **Data visualization and analytics**  | Recharts                                                        |
| **Icons**                             | Lucide React                                                    |
| **Email Delivery**                    | Nodemailer                                                      |
| **Data Validation**                   | Zod                                                             |
| **Date and time handling**            | Temporal Polyfill                                               |
| **CI**                                | GitHub Actions                                                  |
| **Workspace management**              | npm workspaces                                                  |

## Getting Started

### Prerequisites

- Node.js 20.19+ or 22.12+ (required by Vite 8)

### Install and run

1. Clone the repository and enter the project directory:

   ```bash
   git clone https://github.com/chingu-voyages/V63-tier2-team-22.git
   cd V63-tier2-team-22
   ```

2. Install the dependencies:

   ```bash
   npm ci
   ```

3. Start the client and server together:

   ```bash
   npm run dev
   ```

   - Client: http://localhost:5173



## Development Commands

| Command                                 | Description                                     |
| :-------------------------------------- | :---------------------------------------------- |
| `npm run dev`                           | Start the client and server in development mode |
| `npm run dev:client`                    | Start only the Vite client                      |
| `npm run dev:server`                    | Start only the Express server                   |
| `npm run build`                         | Build both workspaces                           |
| `npm run test:client`                   | Run the client test suite                       |
| `npm run test:server`                   | Run the server test suite                       |
| `npm run db:migrate --workspace=server` | Apply database migrations                       |

The GitHub Actions workflow runs the client and server test runners and builds both workspaces on pushes and pull requests.

## Architecture

```mermaid
flowchart LR
    Browser[Organizer] --> Client[React and Vite client]
    Client --> API1[Firebase]
    Client --> API2[Netlify Functions]
    Client --> API3[Concert performance analytics, promotional content]
    
```
## Repository Structure

```text
V63-tier2-team-22/
│
├── docs/
|   ├── images/  
│   └── Team and Sprint documentation
│
├── vite-project/
│   ├── public/
│   │
│   ├── netlify/
│   │   └── functions/
│   │
│   ├── src/
│   │   ├── api/
│   │   ├── assets/
│   │   │     └── components/
│   │   │     └── images/
│   │   │     └── pages/
│   │   ├── functions/
│   │   ├── firebase/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── services/
│   │   └── types/
│   │
│   ├── index.html
│   └── package.json
│
└── README.md
```

---
## Meet the Team

| Name                  | Role                    | Links                                                                                                                  |
| :--- | :---           | :--- |
| **Cameron Frazier**   | Developer               | [GitHub](https://github.com/CameronIFrazier) / [LinkedIn](https://www.linkedin.com/in/cameron-frazier-452b06383/)      |
| **Damaris Saavedra**  | Developer/Product Owner | [GitHub](https://github.com/damarisaavedra25) / [LinkedIn](https://www.linkedin.com/in/damaris-saavedra/)              |
| **Luna Dong**         | UX Designer             | [GitHub](https://github.com/Luna4423-arch) / [LinkedIn](https://www.linkedin.com/in/ling-dong-801b131aa/)                   |
| **Chloe Jo**          | Developer               | [GitHub](https://github.com/chloejo-dev) / [LinkedIn](https://www.linkedin.com/in/chloe-hyeyoon-jo/)                   |
| **Maneesh Vasani**    | Scrum Master            | [GitHub](https://github.com/mvasani) / [LinkedIn](https://www.linkedin.com/in/maneeshvasani/)   |

## What We Learned

VibeTrack helped us plan, design, implement and learn in an iterative way over the last few weeks. The experience highlighted the importance of having clear goals and communicating often to ensure that the team is working on a common outcome.

The Voyage allowed us to develop a working application from the guidelines and requirements given to us while allowing us to come up with the design and implementation details.


---

## Acknowledgements

We would like to thank Chingu for providing a platform and guidance that allows people from different locations of the world create a software product through collaboration.

And thank you to every member of Team 22 for the time, ideas, development work, design, discussions, challenges, decisions, and collaboration that made this a fun voyage.
