# Results

Everything here was measured on 30 December 2026, except the automated tests, which were counted again on 1 January 2027.

## Automated tests

| Kind | Tests | What they check |
|---|---|---|
| Unit (`tests/unit`) | 100 | One set of colours for every page, the next action and the priorities on the Overview, suggested questions, emails that show HTML as text, the idea from the home page, long texts, chart axis, finance calculations, the simulator, net cash flow and cash balance, the debate view, money, source checks, refused placeholder figures, settings, safe return addresses after login |
| Database (`tests/integration`) | 116 | Access to every business route, saved scenarios, outdated simulations, preferences, conversations, memory, notifications, library, two-step login, worker crashes and retries, spending limits, approvals, all agent workflows |
| Browser (`tests/e2e`) | 88 | 44 journeys, including every page through the menu, each at desktop and phone sizes, on the production build |

They use a temporary real MongoDB and stand-ins for OpenAI, Tavily, Google and Resend (the Google login test replaces only Google's own two answers, the rest is the real login), so they cost nothing and give the same answer every time. GitHub runs all of them on every push.

## Live test with real services

The complete journey was run twice on https://aasaas.org, each time with a new account. No step failed. An attempt before them stopped at the first step, because the disposable test inbox did not show the confirmation email within two minutes.

| Step | Run 1 | Run 2 | AI and search cost |
|---|---|---|---|
| Confirmation email | 9 s | 16 s | |
| Project Manager's questions | 6 s | 6 s | included in the plan |
| Plan by seven agents, with web search | 116 s | 106 s | $0.22 |
| Boardroom, with web search | 76 s | 58 s | $0.19 to $0.20 |
| Reading a PDF quotation | 7 s | 4 s | $0.002 |
| Updating the affected reports | 51 s | 41 s | $0.11 |
| Password reset email | 17 s | 10 s | |

- A complete journey cost **$0.52** in run 2. In run 1, OpenAI did not answer one request in time. The step was repeated without help, but the lost request was counted at its highest possible cost, so that run shows $0.82.
- In both runs the agents cited real local businesses with links.
- The break-even point, profit and cash of run 2 were calculated again by a separate script. All results were the same as on the page.
- The quotation price (187.50) and the Boardroom decision appeared in later reports, so the business memory works.
- A second user could not open or delete the first user's business.
- All nine business pages fit a phone screen and loaded in 1.2 to 1.5 seconds.
- A final click-through of every page passed 31 of 31 checks on desktop and on a phone: menus, links, forms, loading states, and messages for wrong input, a wrong file and a lost connection.
- "Continue with Google" opens Google's login page for aasaas.org.

## Quality check of the agents, 31 December 2026

The same laundry pickup and delivery business in Mogadishu with USD 1,000 was planned twice with the real AI, before and after the instructions of the agents were improved. Each time was one plan and one Boardroom session, so small differences can be chance. The Boardroom questions were different.

| | Before | After |
|---|---|---|
| Plan by seven agents (after the questions) | 96 s, $0.163 | 98 s, $0.161 |
| Boardroom with three advisers and web search | 68 s, $0.192 | 72 s, $0.177 |
| Statements by kind: source, founder, calculated, recommendation, assumption | 18, 12, no such kind, no such kind, 83 | 10, 5, 2, 62, 16 |
| Pairs of similar statements in different reports (half of the words are the same) | 134 | 23 |
| Tasks with high priority | 8 of 8 | 3 of 7 |
| Replies in the debate | 6 agree | 6 partly agree |

- No step failed or was repeated. An independent calculation gave the same figures as the application both times.
- The agents named real local businesses with links. The quoted prices were compared with the text the search returned, and matched.
- In the second debate each reply named the weakest point of the other position. The advisers disagreed about when a test may end and what must be proved before expanding. The Critic proposed an option nobody had compared: charge only for delivery and let the laundry charge for washing.
- **Still weak:** all three advisers again chose the same main option, and nobody changed position. The evidence did favour that option, so this may be right, but a sharper conflict has not been seen with the real AI.
- **Corrected afterwards, not measured with the real AI again:** an assumed price was labelled as a calculated result (now refused in code, with a test), local payment methods appeared only as an open question, and the list of disagreements was too long to read quickly.
- Some Somali search terms returned pages that have nothing to do with the question. The agents did not cite them.

## Test of personal advice, 31 December 2026

Two invented founders asked for a plan for the same idea with the real AI. The complete test, with six conversation answers, cost $0.19.

| | Founder A | Founder B |
|---|---|---|
| Preferences | Beginner, $500, motorcycle, 21 hours a week | Experienced, car, team, 50 hours a week |
| Plan | A small pilot by motorcycle on two or three days a week | A daily pilot led by the founder with the car and the team |

- An answer in a conversation took 4 to 12 seconds and cost about half a cent. When the plan did not contain a fact, the agent said that it does not know.
- The debate of founder A stopped before the conclusion, because the spending limit set for this test was reached. This shows that the limit works, but that debate was not completed.
- Two plans are too few to prove that preferences always change the advice in the right way.

## Colours

The contrast of the visible text was measured again on 1 January 2027 after the new design, on 34 pages: desktop and phone in the light and the dark theme, and a tablet in the light theme. No page scrolled sideways, and each had one main heading. All of it met 4.5 to 1, or 3 to 1 for large text (WCAG AA). Text that appears only after a click was mostly not measured.

## Deployment tests

- A push to `main` was tested and released without help. A push with a failing browser test was not released.
- Releases with a wrong image, a changed `compose.yml` and a crashing worker were tried on the server. All were refused or replaced by the previous version.
- Stopped web and worker processes started again by themselves. A database backup was restored successfully.
- The deployment key could not open a shell, copy files or read the secrets.

## Known limitations

- **One server.** If it fails, the site is offline. The backups are on the same server.
- **Sources.** The code checks that a source was really found. It cannot check that the source supports every word, so the founder should open the link.
- **Estimates.** Prices from the Financial Analyst are assumptions until the founder replaces them. Two plans for the same idea can propose different figures.
- **Similar tasks.** A plan and a Boardroom decision can propose tasks that look alike. The founder can delete one.
- **Shared AI budget.** All users together can spend $3 a day and $25 a month. After that, everything works except new AI jobs.
- **Faulty release.** The site can be offline for up to two minutes before the previous version is back.
- **Email.** The domain is new, so some mail providers may put messages in spam.
- **Documents.** Only text is read. Scans and photos must be typed in.
- **Language.** The interface is in English only. A Somali version needs a review by a Somali speaker before it can be offered.
- **Two-step login.** It protects the password. A login with Google relies on the protection of the Google account.
- **Support.** There is a help page, but no published contact address yet.
