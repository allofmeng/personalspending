# personalspending

Bookkeeping for two people. Each person has private entries, and both share a common account.
A month-end report shows who paid what, what each person's share is, and who owes whom.
Bank screenshots can be scanned with Gemini.

Static `index.html` on GitHub Pages, with Supabase (free tier) for the database and sign-in.

## Setup (once)

1. Create a free project at [supabase.com](https://supabase.com).
2. **SQL Editor:** paste and run `schema.sql`, then add the two people who may use the app (lowercase emails):
   `insert into members (email) values ('you@example.com'), ('partner@example.com');`
   Only these emails can see or change any data, even if sign-ups were ever turned back on.
   Already set up before shared tabs existed? Run this once:
   `alter table entries add column book text check (book is null or (shared and char_length(book) between 1 and 40));`
3. **Authentication → Sign In / Providers:** turn **off** "Allow new users to sign up". Keep Email enabled.
   This matters: shared rows are visible to every signed-in user.
4. **Authentication → URL Configuration:** set Site URL to `https://allofmeng.github.io/personalspending/`
   and add `http://localhost:8000/` to Redirect URLs.
5. **Authentication → Users → Invite user:** invite both email addresses.
6. **Project Settings → API:** copy the Project URL and the anon/publishable key into `SUPABASE_URL` and
   `SUPABASE_KEY` at the top of the script in `index.html`. The key is meant to be public; RLS protects the data.
7. Set `CURRENCY` in `index.html` if it isn't HKD.
8. GitHub repo **Settings → Pages:** deploy from branch `main`, folder `/`.

**Email-only sign-in (on for now):** `EMAIL_ONLY_PASSWORD` in `index.html` is a fixed password both accounts share,
so typing an invited email signs you in with no email sent. Anyone who knows an invited email can sign in.
Give both accounts that password once in the SQL editor:
`update auth.users set encrypted_password = extensions.crypt('<EMAIL_ONLY_PASSWORD>', extensions.gen_salt('bf')), email_confirmed_at = coalesce(email_confirmed_at, now()) where email in ('you@example.com', 'partner@example.com');`
To go back to sign-in links only, set `EMAIL_ONLY_PASSWORD` to `''`.

Each person signs in once. Their name defaults to the part of the email before `@`; change it by tapping
your avatar.

## Use

- **You** (your avatar, top right): change your name, pick your colour, add a photo, sign out.
  The photo is cropped and shrunk in the browser (about 10 KB) and stored on your row in `people`.
- **Mine:** personal spending and income. Only you can see it.
- **Shared:** joint entries. Set who paid and the payer's share (50% = even split, 0% = paid entirely for the other person).
- **Shared tabs:** Everyday plus any you add with **＋ New tab** (e.g. "Trip to JPN"). A tab both of you see once it has
  an entry. Move an entry between tabs in its edit sheet. The Report and balance cover all tabs together.
- **Import a Splitwise CSV** (bottom of a shared tab): Splitwise → group → Export as spreadsheet. It asks which shared
  tab to put it in (a new name makes the tab; the group name in the file name is suggested), which name is you, shows the balance it will produce (checked against Splitwise's total), and skips rows already saved.
  Splitwise categories map to the app's (Dining out → Food & Drink, Payment → Settlement, …). A row where nobody owes
  anything is saved as paid by the first person at 100%, because the file doesn't say who paid.
- **Report:** per-item split for the month, who owes whom this month, and the running balance.
  **Settle up** records the repayment as a shared "Settlement" entry. **Download all (CSV)** is your backup.
  Tap a category bar to see its expenses. **Compare months** shows each category against last month, a six-month
  chart (all or one category; tap a month for its expenses), and a category-by-month table.
- **Report a problem** (in the You sheet, or offered when something fails): a description and up to 3 screenshots,
  plus the page, browser, screen size and recent app errors. Both people see the list; **Copy for GitHub** makes an issue body.
- **Scan:** upload a screenshot (needs your own free Gemini key from aistudio.google.com, kept in your browser)
  or paste a JSON array. Review the rows, then save them as personal or shared. Rows that look already saved are unticked.

## Free-tier notes

- Supabase pauses a project after 7 days with no activity. Restore it from the dashboard; no data is lost.
- The free tier has no backups. Download the CSV each month.
- Supabase's built-in email sends only a few emails per hour. You stay signed in, so this rarely matters.

## Develop

Add `?demo` to the URL to use a fake in-memory backend with sample data (`demo-supabase.js`). No Supabase is needed.

```sh
python3 -m http.server 8000   # then open http://localhost:8000
node split.test.mjs           # split-math self-check
node trend.test.mjs           # month-comparison self-check
```
