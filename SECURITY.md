# Security

This repository holds the code of a community website. The code is public; the data it guards (battle plans, the council's accounts, players' sign-ups) is not. If you find a way around that, please tell the owner privately before telling anyone else.

## Reporting a problem

Use GitHub's private reporting: the **Security** tab of this repository → **Report a vulnerability**. Only the owner sees the report. Please don't open a public issue, pull request or discussion for a security problem.

Say what you found, how to reproduce it, and what it lets someone read or change. You'll get an answer in the report's thread. This is a hobby project run by one person, so allow a few days.

## What counts

- Reading or changing data without the password, role or cookie the site asks for (locked battle pages, Rally Sync rooms, the admin area).
- A secret that reached the repository, a build or a browser.
- Stored or reflected script injection, or anything that makes a visitor's browser act for someone else.
- A way to exhaust the site's quotas or lock players out with little effort.

Only the version on `main` is supported; that is the one that is live.

## Please don't

- Guess passwords or flood forms on the live site. Wrong guesses alert the council and can lock real players out, and the site runs on free plans.
- Read, keep or share data you reach. Stop at the proof and report it.
- Run automated scanners against the live site. The whole site runs locally with no keys at all (README.md), which is the place to test.

The code is not open source (LICENSE). A report doesn't change that, and there is no bounty.
