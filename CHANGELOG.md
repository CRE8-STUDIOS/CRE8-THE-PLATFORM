# Changelog

All notable changes to CRE8 are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Fixed

- Reset password: the link from the email now opens the page to choose a new password, an expired link goes back to forgot password
- Signup with an email that already has an account now says so and links to login and reset password, instead of waiting for an email that never comes
- Login errors are written in plain words
- New projects show up on the overview while they are still a draft: in active projects with a quiet Draft label, in deadlines, in the clock in choice and in the planning
- Meeting requests from clients can be answered at the top of Appointments, and the overview says when requests are waiting
- Project updates have their own Updates tab on client projects, in the calm line style of the other tabs

### Added

- Send the confirmation email again after signing up
- The docs tab lists the contract, quotes and facturen of a project under documents

## [1.0.0] (2026-11-24)

### Added

- SvelteKit 3 project with Supabase (database, auth and storage)
- Login and signup for freelancers and clients, with email confirmation
- Route protection by role (freelancer or client) in `hooks.server.js`
- Atomic design components: atoms, molecules and organisms
- Overview of the day and welcome screen with clock-in
- Clock-in: per project, one clock at a time, "Still working?" check and automatic stop when CRE8 is closed
- Clients and projects, with contracts, requests (extra work), files, updates and portal invites
- Agenda: week view, inbox, meetings, shoots, errands, rest, checklists and people
- Time overview with the 1,225-hour criterion
- Facturen with YYMMNN numbers, lines, sending, payments and credit facturen
- Expenses with receipts and btw guidance per quarter
- Moodboards and notes
- Settings: business details, clock and meetings, working hours, theme, app buttons, contract templates and tax rules
- Client portal: projects, signing contracts and requests, asking for extra work, booking meetings, facturen, files and moodboards
