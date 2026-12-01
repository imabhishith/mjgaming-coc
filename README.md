# MJ GAMING · CoC Anniversary Tournament Website

A live tournament website with registration, a knockout bracket, match status and an admin panel.
Everything is **free**: the pages are hosted on Netlify or GitHub Pages, and all data is saved in **your own Google Sheet**.

---

## What's in this folder

| File | What it is |
|---|---|
| `website/index.html` | The public website that players see |
| `website/admin.html` | The admin panel. It is **not linked** on the public site. Admins open it by typing `/admin.html` after the site address |
| `website/config.js` | Settings: the only file you edit (backend link, start time, refresh speed) |
| `website/logo.png` | The logo shown in the emails (upload it with the other website files) |
| `website/overlay.html` | Stream overlay for OBS / Streamlabs (live match lower-third and full bracket) |
| `website/MJ_Gaming_Tournament_Rules.pdf` | The rulebook. The website's Download rules button opens this file |
| `backend/Code.gs` | The backend. It runs in your Google Sheet and saves registrations and results |
| `README.md` | This guide |

**Addresses after hosting (example):**
- Public site: `https://mjgaming-coc.netlify.app`
- Admin panel: `https://mjgaming-coc.netlify.app/admin.html`

---

## Setup (about 15 minutes, one time)

> Doing this on a phone? Open Google Sheets and Apps Script in your phone browser and turn on **"Desktop site"** in the browser menu. A laptop is easier if you have one.

### Step 1: Create the Google Sheet
1. Go to **sheets.new** while signed in to the Google account that should own the data.
2. Name it, for example, **MJ Tournament Data**.

### Step 2: Add the backend
1. In the sheet, open **Extensions → Apps Script**.
2. Delete everything in the editor and paste the full contents of `backend/Code.gs`.
3. **Set your admins.** At the top of the code, change the names and PINs:
   ```js
   const ADMINS = {
     '559679': 'MARIYA',
     '487803': 'ABHISHITH',
     '447482': 'ADHIL',
     '132317': 'NEWIN',
   };
   ```
   Each line is `'PIN': 'Admin name'`. Use any 6-digit PINs and give each admin their own.
   Also near the top:
   - `REG_CLOSE`: registration closes for all Town Halls at this time (set to Dec 6, 8 PM IST). Registrations after it are refused and the website shows "Registration is closed".
   - `DEFAULT_CLAN`: the tournament clan (Aniyathipravu 3, #2CG2CRC82), pre-filled for every Town Hall in the admin Emails tab. Admins can change it per Town Hall. It is only sent by email, never shown on the public site.
   - Every registration automatically gets a "Registration successful" email. Clan details are sent separately by the admins from the Emails tab.
4. **Email settings** (just below the admins):
   ```js
   const SITE_URL = '';   // fill this in after Step 5, e.g. 'https://mjgaming-coc.netlify.app'
   ```
   You can leave it empty for now and fill it in after hosting. It adds the logo and buttons to the emails.
   Emails are sent from the Google account that owns the sheet, with the sender name **MJ GAMING**.
5. Click **Save** (the disk icon).

### Step 3: Publish the backend
1. Click **Deploy → New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**.
4. Click **Deploy**, then **Authorize access**, and choose your Google account. It asks to manage your spreadsheets, **send email as you**, and **run when you're not present**. All three are needed: the site saves data to the sheet, sends the emails, and runs the automatic match reminders.
   If you see "Google hasn't verified this app", click **Advanced → Go to (project name)** and then **Allow**. This is normal for your own script.
5. Copy the **Web app URL**. It looks like `https://script.google.com/macros/s/AKfy..../exec`.

### Step 4: Connect the website
1. Open `website/config.js` in any text editor (on a phone, use an editor app or edit it on GitHub).
2. Paste your URL between the quotes:
   ```js
   SCRIPT_URL: "https://script.google.com/macros/s/AKfy..../exec",
   ```
3. Save the file.

### Step 5: Host it free (choose one)

**Option A: Netlify (easiest on a laptop)**
1. Go to **app.netlify.com/drop**.
2. Drag the whole **`website`** folder (6 files) onto the page. You get a live link right away.
3. Create a free account to keep the site permanently.
4. To get a nicer address, go to **Site configuration → Change site name**, for example `mjgaming-coc`.

**Option B: GitHub Pages (works from a phone browser)**
1. Create a free account at **github.com** and tap **New repository**, for example `mjgaming-coc`. Set it to **Public**.
2. Tap **Add file → Upload files** and upload all six files from the `website` folder: `index.html`, `admin.html`, `overlay.html`, `config.js`, `logo.png` and `MJ_Gaming_Tournament_Rules.pdf`.
3. Go to **Settings → Pages**, set Source to **Deploy from a branch**, choose `main` and `/ (root)`, then tap **Save**.
4. After about a minute the site is live at `https://YOUR-USERNAME.github.io/mjgaming-coc/`.

### Step 6: Add your site address to the emails
1. Copy your live site address, for example `https://mjgaming-coc.netlify.app`.
2. In Apps Script, set `const SITE_URL = 'https://mjgaming-coc.netlify.app';` and click **Save**.
3. Go to **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. The URL stays the same.

### Step 7: Test before sharing
1. Open the public site and register yourself as a test player **with your own email**.
2. Check that a **Registrations** tab appears in your Google Sheet, and that the **confirmation email** arrives (check spam too).
3. Raise a test ticket in **Need help?** and check that you get the ticket email.
4. Open `/admin.html` and log in with a PIN. Make sure you see the test player and the test ticket.
5. In the admin **Players** tab, tap **Delete** on the test player. In **Support**, delete the test ticket.

---

## How the tournament runs (for admins)

**Before match day**
1. **Players & final 16** tab: everyone who registered for that Town Hall is listed, with a WhatsApp button.
2. Run your pre-knockout stage, then **tick the final 16**. The counter shows x / 16, and the public site shows the final 16 list.
3. Tap **Draw bracket** to place the 16 randomly into the Round of 16. If fewer than 16 are ticked, the remaining players get byes.
4. Optional: in **Bracket & results**, use the slot dropdowns in the Round of 16 to set pairings by hand.

**Clan details & invitations (Emails tab)**
Pick the Town Hall at the top, then open **Emails**. There are two sections:
- **Pre-knockout:** save the pre-knockout clan (name, tag, date & time, note). Then **tick only the players you want to invite**, using *Select all*, *Select not invited*, *Select first N* or individual ticks. Tap **Preview invite**, then **Send invite to selected**. Only the ticked players get the **Pre-knockout invitation** email. Invited players show **INVITED** in the list and can see the clan on *My status*.
- **Main tournament (final 16):** save the main clan, choose **Final 16** or **Everyone registered**, tap **Preview email**, then **Send to players**. The Players list then shows **CLAN SENT**.

Saved clan details stay filled in, so you can come back and send again later.

**Managing players (Players tab)**
- Each player shows **WELCOME SENT** or **MAIL FAILED**. Tap **Resend mail** to send the confirmation again.
- Tap **Delete** to remove a registration (for wrong details, spam or someone who withdrew). A player who is already in the bracket can't be deleted. Change their bracket slot first.

**Support tickets (Support tab)**
- Players raise tickets from **Need help?** on the website. They get a ticket number by email (for example **MJ-1004**).
- A red number on the Support tab shows open tickets.
- Each ticket shows the whole conversation like a chat: the player's message, then every admin reply with the admin's name and time.
- Type a reply and tap **Send reply** or **Send & resolve**. It's emailed to the player as a **reply to their ticket**, with the subject `Re: [Ticket MJ-1004] …`, so it sits under the ticket email in their inbox. Each reply email also quotes the earlier conversation.
- You can send as many replies as needed, and any admin can reply.
- If a player replies to the email directly, their reply arrives in the Gmail inbox of the account that owns the Google Sheet.
- You can also **Mark resolved**, **Reopen** or **Delete** a ticket.

**Match day controls (top of the Bracket tab)**
- **Check-in:** tap **Open check-in**. Finalists check in on the website under **My status** (tag + registered email). Or tap **Email check-in link** to send each finalist a personal one-tap check-in button (needs `SITE_URL`). The box shows **x / 16 checked in** and who is missing. Each match card shows **IN** or **NOT CHECKED IN**. Admins can also check a player in by hand in the Players tab.
- **Match times:** enter the start time and the gap between matches, then tap **Auto-fill all times**. It fills Round of 16 → Final, round by round. Edit any single match time on its card. Times show on the public bracket and on each player's status.
- **Reminders:** tap **Remind matches in next 90 min** to email both players of each upcoming match. To send reminders automatically about 30 minutes before each match, turn on **Automatic match reminders** in the **Site** tab.

**Site tab (admin)**
- **Announcement banner:** a message shown at the top of the website, in yellow, blue or green. Show or hide it any time.
- **Challenges:** challenges stack up every round. For each Town Hall fill in Challenge 1 (Round of 16), Challenge 2 (added in the quarter-finals) and Challenge 3 (added in the semi-finals). The Final is favourite army + esports mode. Locked challenges unlock automatically on the website and the stream overlay when their round's first match starts, or tap **Reveal on website** to show them all early.
- **Automatic match reminders:** on or off.
- **Stream overlay links:** copy and paste them into OBS / Streamlabs.

**Stream overlay (for Mariya's YouTube stream)**
In OBS or Streamlabs add **Source → Browser**, paste `https://YOUR-SITE/overlay.html`, set the size to **1920 × 1080**, and keep it **on top** of your game and camera sources. It updates every 5 seconds. Add `?th=19` to follow only one Town Hall, or `?guides=1` to show GAME / FACE CAM labels while you line things up (remove it when you go live).

**Where to put your sources (1920 × 1080 canvas):**
- **CoC game capture:** X **24**, Y **86**, size **1440 × 810** (16:9)
- **Face cam:** X **1488**, Y **86**, size **408 × 306**

**What it shows (all automatic, animated):**
- **Top ticker:** your announcement, Subscribe / Like / Share, the latest results ("BlizzardBro beat Zap_Master · 2★ 94%"), the winner rule and the website.
- **Header chip:** Town Hall, round and match, and status: STARTING SOON / LIVE / WAITING FOR RESULT / RESULT.
- **Scoreboard under the game:** both players. "Yet to attack" until each attack is saved, then stars, % and time pop in. Waiting for result, then the winner in gold with the reason and a confetti burst.
- **Match status:** a step tracker: Match started → Player 1 attack → Player 2 attack → Winner declared.
- **Up next** and **round progress**, with the live match highlighted and trophies for winners.
- The game and cam frames glow while a match is live.

**On match day**
1. Paste the **YouTube live link** at the top of *Bracket & results* and tap **Save**. A red **WATCH LIVE** button appears on the public site.
2. For each match:
   1. **Start match.** The site shows **LIVE · ONGOING** and the red LIVE NOW bar.
   2. The first player attacks. Enter their **stars, destruction % and time (m:ss)**, then tap **Save attack**. The site shows their score right away.
   3. The second player attacks. Enter their numbers and tap **Save attack**.
   4. **End match.** The site shows **WAITING FOR RESULT**.
   5. **Declare winner.** The winner is chosen by the rule below and **moves to the next round automatically**.
3. **Player didn't turn up:** pick **Walkover (no-show)…** on the match card, choose the absent player and confirm. The other player wins straight away and moves to the next round. This works before, during or after the match. The public site shows "Walkover (no-show)".
4. **Exact tie:** after **End match**, use **Decide manually…** to pick the winner, then tap **Declare winner**.
5. **Made a mistake?** Tap **Update attack** to fix a saved attack. **Clear result** removes a result and also removes the winner from later rounds.

**Winner rule (tie-break)**
1. More stars wins.
2. Both 3 stars: the faster attack time wins.
3. Same stars below 3: higher destruction % wins. If that is also equal, the faster time wins.
4. Everything equal: an admin decides manually.

Four admins can work at the same time from a phone or laptop. Every result shows who updated it and when.

---

## What players see on the website
- **Announcement banner** and a **LIVE NOW** bar while a match is live.
- **Live bracket** with match times, check-in ticks, LIVE and WAITING FOR RESULT badges, and the reason each winner won.
- **Champions:** the champion and runner-up of each Town Hall, shown as soon as the final ends.
- **Tournament stats:** matches played, 3-star attacks, fastest 3-star, highest % without 3 stars, and the closest match.
- **Challenges:** the stacking rounds (1, 1+2, 1+2+3, then favourite army + esports mode), unlocked round by round.
- **Rules & regulations:** the full rulebook, plus a **Download rules (PDF)** button.
- **My status:** a player enters their tag and registered email to see registration, final 16, pre-knockout invite, clan details, check-in and their matches. Finalists check in here.
- **Need help?** support tickets.

## Rules built into the website
- Registration is **unlimited**. Pre-knockout picks the final 16.
- **Email is required.** Every player gets a confirmation email right after registering and is told to wait for the clan-details email.
- **One player, one account:** each **WhatsApp number** and each **email** can register only once, for any Town Hall. Each **player tag** can register only once.
- Support tickets are limited to 5 per email per day, to stop spam.
- Player tags are checked for a valid CoC format.
- The public site never shows phone numbers, emails or player tags. Only admins see them.
- After 6 wrong PINs, admin login is locked for 10 minutes.

---

## Changing things later
- **Countdown time or refresh speed:** edit `website/config.js` and upload it again.
- **Admin names or PINs, or any change to `Code.gs`:** edit it in Apps Script, then go to **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. Your Web app URL stays the same, so `config.js` does not need to change.
  (Don't use "New deployment" for updates, because that creates a new URL.)
- **Editing data by hand:** you can edit the sheets directly (Registrations, Matches, Settings). Avoid renaming the tabs or the header row.

## Email limits
Google allows about **100 emails per day** from a free Gmail account (about 1,500 for Google Workspace). That covers confirmations, tickets and clan details together.
The Emails tab shows how many are left today. If you expect more than about 80 registrations a day, use the **Final 16** option for clan emails, or spread the sends across days.
To pause all emails, set `const SEND_EMAILS = false;` in Code.gs and deploy a new version.

## Troubleshooting
| Problem | Fix |
|---|---|
| Site says "Preview mode" | `SCRIPT_URL` in `config.js` is empty or the file wasn't uploaded again |
| "Could not reach the server" | Check the deployment has **Who has access: Anyone**, and that the URL ends in `/exec` |
| Admin "Wrong PIN" | The PIN must match a line in `ADMINS` in Code.gs, and you must deploy a **New version** after editing |
| Changes in Code.gs not working | Deploy → Manage deployments → Edit → **New version** |
| Bracket not showing for a TH | Tick the final 16 and tap **Draw bracket** for that Town Hall |
| No confirmation emails | Check the player's spam folder. Make sure you clicked **Allow** for "send email as you" when deploying, and that `SEND_EMAILS` is `true`. Use **Resend mail** in the Players tab |
| Email has no logo | Set `SITE_URL` in Code.gs, upload `logo.png`, then deploy a new version |
| Automatic reminders not sending | Set match times. Turn reminders on in the Site tab. When deploying, allow **run when you're not present** |
| Check-in link email says "Set SITE_URL" | Set `SITE_URL` in Code.gs (Step 6) and deploy a new version |
| "Open clan in game" button doesn't open the game | Players can copy the clan tag shown in the email and search for it in Clash of Clans |

---
Fan-run community tournament. Not affiliated with or endorsed by Supercell. Clash of Clans artwork © Supercell.
