# Features

Everything Personalized Todo does today, followed by ideas for what could come next.

## Accounts

* **Register and sign in** with an email and password (8 to 72 characters). The sign-up screen has a live password-strength meter, a show/hide toggle and inline error messages.
* **Private data per account.** Todos, dailies, habits, health logs, meals, workouts, categories, goals and achievements all belong to one account; nobody else can see or change them.
* **Stays signed in** across refreshes for `JWT_EXPIRATION_HOURS` (default 7 days). If a session expires you are sent back to the sign-in page with a message.
* **Sign out** from the sidebar (or **Settings → Account**, which is also where it lives on a phone).
* **Moving from the single-user version?** The first account to register adopts everything that already exists, including your old categories.
* Set `REGISTRATION_ENABLED=false` to close sign-ups once everyone has an account.

## Today (dashboard)

* A greeting hero and four at-a-glance cards: open todos (with overdue count), dailies done, habits done (with best streak) and your level.
* Today's dailies (tick them off right here), today's habits (+1 buttons and progress bars), the next todos by due date and priority, health rings for steps / water / calories, and your latest achievements.
* Skeleton placeholders while it loads; confetti when you finish every daily.

## Todos

* Title, description, **priority** (low, medium, high, urgent), **status** (open, in progress, done), due date and a **checklist** of subtasks.
* Overdue todos are highlighted; due dates read as "Today", "Tomorrow" and so on.
* **Quick add** bar: type, pick a priority, category and due date, press Enter.
* **Search**, and filter by status (active / done / all), priority and category (including "Uncategorised"); sort by due date, priority or newest.
* Expand a todo to tick off subtasks without opening the editor.

### Categories

A category is a name, a colour and an optional emoji. Each todo has at most one.

* Open the manager with **🏷️ Categories** on the Todos page, or **+ Add or edit categories** inside the todo form.
* **Add** (name, emoji from a quick row or your own, colour from a palette or any custom colour, live preview), **rename / recolour** (✏️), **delete** (🗑️).
* Names are unique per account, ignoring case ("work" and "Work" are the same).
* Deleting a category never deletes todos. They simply become uncategorised, and the confirmation tells you how many are affected.
* Every category shows how many todos use it.
* New accounts start with Work 💼, Personal 🏠, Health 💪, Study 📚 and Errands 🛒. Change or remove them freely.

> **How categories used to work:** each todo had a plain text "category" field. The filter list and the suggestions were
> just the distinct texts already used on your todos, so there was nothing to manage, a typo created a new category, and
> renaming one meant editing every todo. Categories are now real records with a colour and emoji, and a todo points to one.
> The upgrade migration converts your existing texts into categories automatically.

## Checklists

A page of **cards**, each one a checklist you define yourself: packing for a trip, weekend groceries, moving-day tasks, a project's steps.

* **Create a card** with a title, an emoji and a category. Add as many items as you like; each item is just text you tick off.
* **Grouped by category.** Cards sit under their category's heading (with a done/total count). Filter pills along the top show one category, **All**, or **Uncategorised**.
* **Uses the same categories as todos**, so one manager (🏷️ Categories) covers both. Deleting a category keeps its checklists, which move to Uncategorised.
* **Fast entry:** type an item and press Enter. **Paste several lines at once** and each line becomes its own item.
* **Edit as you go:** double-click an item (or press ✏️) to rename it, ✕ to remove it.
* **Progress bar** per card; finishing every item turns the card green and fires confetti.
* **Reusable lists:** **Uncheck all** resets a card for next time (packing lists, weekly groceries); **Clear done** removes the ticked items.

## Goals

A progress bar from a **start** to an **end** value, moved in **steps** you choose. Built for things like "chapter 17 of 40".

* **Create a goal** with a title, an emoji, an optional unit (chapters, km, kg), a **start**, a **step** and an **end**. Example: a 40-chapter book is start 0, step 1, end 40, unit "chapters". Because the step is 1, you only ever move by whole chapters.
* **The bar is a percentage of the way from start to end** (0 to 100%), with what is **remaining** and how many **steps** are left.
* **+ step / − step buttons** move you one step at a time. **Set exactly…** jumps straight to a value ("I'm on chapter 17").
* **Counting down works too:** start 80 kg, end 70 kg, step 0.5 fills the bar as the number drops.
* **Pace estimate:** once you have made progress, the card shows when you would finish at your average pace since you created the goal.
* **Reaching the end** fires confetti and moves the goal to **Reached**. Stepping back moves it out again.
* Progress never goes outside the start..end range.

## Supplies

Track things you use up and buy again: soap, shampoo, rice, coffee, anything with a shelf life in your house.

* **Three buttons per item:** **Bought one** (adds a spare to the cupboard), **Start using** (uses the oldest spare, or just starts a new one) and **Finished** (it is used up). Each asks for a date that defaults to today, so you can backfill.
* **It learns how long things last.** The estimate is the average of your last five finished ones. Until you have finished one, it uses your own guess ("usually lasts 30 days"), if you gave one.
* **Status and progress bar** for the one in use: "Day 12 · about 18 days left · runs out Jan 20". It turns amber when it is within your warning window (default 3 days) and red when it is past the estimate.
* **Restock soon** list at the top shows items that are running low or used up **with no spare in stock**, most urgent first, with a **buy-by** date. Buying a spare removes the item from it.
* **History** per item shows every unit with its dates and how many days it lasted. Fix a wrong date with ✏️ or remove an entry with ✕.

## Calendar

A calendar in the style of the popular apps.

* **Month, Week and Day views.** Weeks start on Sunday. Use ‹ › and **Today** to move around; click a day number to open that day.
* **Add an event** with **+ Event**, by clicking a day in the month view, or by clicking an empty spot in the week or day view (the start time snaps to the nearest half hour).
* **Event details:** title, all-day or timed, start and end, location, notes and one of eight colours.
* **Repeat:** daily, weekly, monthly or yearly, optionally until a date.
* Overlapping events sit side by side; all-day events sit in a strip above the time grid; a red line marks the current time.
* **Todo due dates** appear as read-only ☑ entries on their day so you see everything in one place. Finished todos are hidden.
* **Editing a repeating event changes the whole series**, and deleting it deletes every occurrence.

## Dailies

* Tasks you want done **every day**. They reset at midnight (in `APP_TIMEZONE`).
* Current streak, best streak and total completions for each one; a progress bar for the day.
* **Go back in time** with the date arrows to backfill a day you forgot.
* **Pause** a daily without losing its history, and resume it later.

## Habits

* Measurable daily targets, such as 8 glasses of water or 20 pages, with an optional unit, emoji and colour.
* **+1 / -1 logging**. A day counts once the logged amount reaches the target.
* Current and best streak, 30-day completion rate, last-7-days dots and a 12-week heat-map.
* A streak stays alive until a full day is missed: if today is not done yet, yesterday's streak still counts.

## Health

* Manual daily entries (type in what your health app shows): **steps, water, sleep, weight, mood (1 to 5) and notes**.
* **Meals** with calories and optional protein / carbs / fat, tagged as breakfast, lunch, dinner or snack.
* **Workouts** with type, duration, calories burned and notes.
* Daily totals (calories in vs. out, macros, workout minutes) and **rings against your goals**.
* **Trend charts** for 7, 14, 30 or 90 days: steps, water, sleep, weight, calories and workout minutes.
* Goals live in **Settings**: steps, water, sleep hours, calories, protein and target weight.

## Achievements, XP and levels

* **31 achievements** across todos, dailies, habits and health, each with a progress bar and an XP bonus.
* A **toast and confetti** appear the moment one unlocks.
* **XP** comes from everyday activity (todo 10, +10 more for high/urgent, daily 5, habit day 5, health log 3, meal 1, workout 8) plus achievement bonuses.
* **Levels** grow with XP (level *n* starts at `100 × (n−1)²`). A level card in the sidebar shows progress to the next level.
* Add your own achievements by adding one line to `AchievementCatalog.java`; no database change is needed.

## Settings

* Display name and all health goals; account details and sign out.

## Look and feel

* **Light and dark mode** (follows your system; toggle in the sidebar).
* **Motion:** staggered page and list entrances, a pop on completed check-boxes, animated progress rings and bars, charts that grow and draw in, hover lift on cards, smooth modals and toasts, skeleton loaders, and confetti for celebrations.
* Honours the system **"reduce motion"** setting by switching the animations off.
* Responsive: on a phone the sidebar becomes a bottom tab bar.

## For developers

* **Swagger UI** at `http://localhost:8082/swagger-ui.html` (also via `http://localhost:4202/swagger-ui.html`). See [SWAGGER.md](SWAGGER.md).
* Spring Boot 3.5 / Java 21, PostgreSQL 16 with Flyway migrations, Angular 20 with signals and no UI library.
* Per-user isolation through Hibernate `@TenantId`, so no query can forget a `WHERE user_id = ?`.
* Stateless JWT authentication (HS256); passwords hashed with BCrypt.
* Everything runs with `docker compose up --build`.

---

# Roadmap: ideas that would improve it

Roughly in the order I would build them.

**Everyday usefulness**

1. **Recurring todos** (every Monday, monthly on the 1st) so the todo list can hold chores without turning them into dailies.
2. **Reminders and notifications**: browser push or email for due dates and for dailies you have not done by evening.
3. **Weekly review screen**: what you finished, streaks kept or broken, steps and weight trend, and a "plan next week" prompt.
4. **Calendar upgrades**: drag events (and todos) to reschedule, edit a single occurrence of a repeating event, reminders, and todos and dailies in the calendar's own entry form.
5. **Drag-and-drop ordering** for todos, dailies and subtasks.
6. **Tags** (several per todo) alongside the single category, plus saved filters like "Work, due this week".
7. **Focus timer (Pomodoro)** attached to a todo, with time spent per category.

**Health**

8. **Import** from Apple Health / Google Fit exports (steps, weight, sleep) instead of typing them in.
9. **Food library and favourites** so common meals are one tap, plus a calories-by-day goal bar.
10. **Body measurements and progress photos**, and a weight-goal projection.

**Account and data**

11. **Password reset and email verification**, and change password / change email in Settings.
12. **Export and import** of all your data (JSON / CSV) and an "export my data / delete my account" button.
13. **Profile merge**: the sidebar name (account) and the dashboard greeting (profile) are two fields today; unify them.
14. **Login rate-limiting** and optional two-factor sign-in before exposing the app to the internet.

**Polish and platform**

15. **Installable PWA** with offline support and quick-add from the home screen.
16. **Undo** snackbar after delete or complete.
17. **Shared lists** (invite a partner to a household list) and **per-habit reminders**.
18. **More achievements and seasonal challenges**, plus an XP history graph.
19. **Keyboard shortcuts** (`n` new todo, `/` search, `g t` go to todos).
20. **Automated tests**: backend integration tests with Testcontainers (including a "user A cannot see user B" test) and Angular component tests.

**Goals, Supplies and Calendar follow-ups**

21. **Dashboard widgets**: today's events, goals closest to done and the "Restock soon" list on the Today screen.
22. **XP and achievements** for finishing goals and keeping a calendar, like the other areas.
23. **Categories on goals and supplies**, and a shopping list built from "Restock soon".
24. **Goal history graph** (progress over time) instead of an average-pace estimate.
