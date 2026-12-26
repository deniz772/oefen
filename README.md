# Oefen — web app

Oefen practises **Dutch**, **Filipino (Tagalog)**, **German**, **Spanish**, **French**, **Italian**, **Portuguese (Brazil)**, **Japanese** or **Korean** from English; you switch in Settings › I'm Learning, or with the flag button on the Learn tab. It's a web app you add to your iPhone Home Screen. It opens full screen from its own icon, works offline, and keeps your progress on the phone.

It has the same lessons, exercises, sounds and design as the iOS app:
- two courses: Dutch (orange, the *oefen.* logo) and Filipino from Matuto (blue with a golden sun, the *matuto.* logo)
- each language keeps its own lessons, stars and review schedule; your streak, daily goal, XP total and profile count both
- 15 lessons per language across Beginner, Intermediate and Advanced
- each lesson first teaches its new words and sentences (audio, meaning, notes), then practises them
- each exercise type explains itself the first time you see it
- a profile with your name and an animated avatar you design yourself (colour, eyes, mouth, accessory)
- streak tracking: this week's days on the home screen, a calendar of days practised, longest streak and milestones
- daily streak reminders as iPhone notifications, only on days you haven't practised yet (needs the free reminder server below)
- after a lesson, you review your wrong answers (your answer, the right one, and audio), then try them again as often as you like (+2 XP for each one you fix)
- matching, multiple choice, word tiles, typing, listening and speaking exercises
- XP, a daily goal and streaks
- spaced repetition
- endless practice rounds with new sentences

## Files

| File | What it is |
|---|---|
| `index.html` | The page |
| `styles.css` | The look (light and dark mode) |
| `app.js` | Screens and buttons |
| `engine.js` | Exercises, answer checking, spaced repetition and progress, for any language |
| `lang/index.js` | The list of languages |
| `lang/dutch.js`, `lang/course-nl.js`, `lang/sentences-nl.js` | The Dutch course, its lessons and its sentence generator |
| `lang/filipino.js`, `lang/course-tl.js`, `lang/sentences-tl.js` | The Filipino course (from Matuto), its lessons and its sentence generator |
| `lang/german.js`, `lang/course-de.js`, `lang/sentences-de.js` | The German course (logo: *üben.*) |
| `lang/spanish.js`, `lang/course-es.js`, `lang/sentences-es.js` | The Spanish course (logo: *practica.*) |
| `lang/french.js`, `lang/course-fr.js`, `lang/sentences-fr.js` | The French course (logo: *pratique.*) |
| `lang/italian.js`, `lang/course-it.js`, `lang/sentences-it.js` | The Italian course (logo: *esercitati.*) |
| `lang/portuguese.js`, `lang/course-pt.js`, `lang/sentences-pt.js` | The Brazilian Portuguese course (logo: *treine.*) |
| `lang/japanese.js`, `lang/course-ja.js`, `lang/sentences-ja.js` | The Japanese course, in kana with romaji (logo: *renshu.*) |
| `lang/korean.js`, `lang/course-ko.js`, `lang/sentences-ko.js` | The Korean course, in Hangul with romanization (logo: *yeonseup.*) |
| `lang/sentences-romance.js`, `lang/latin-spelling.js` | Shared parts: the sentence patterns for French, Italian and Portuguese, and the romaji/romanization helper |
| `icons.js` | Icons |
| `profile.js` | Your name and the animated avatar |
| `reminders.js` | Streak reminders (push notifications) |
| `config.js` | The address of your reminder server; edit this after setting it up |
| `sw.js` | Offline support |
| `manifest.webmanifest` | Name and icon for the Home Screen |
| `fonts/` | Inter Bold, a backup for the logo (SIL Open Font License). The main font, Google Sans, loads from Google Fonts the first time and is then kept on the phone for offline use. |
| `icons/` | App icons |
| `sounds/` | Sound effects |

## Put it online for free (GitHub Pages, from a Windows PC)

1. Unzip the download: right-click `Oefen-web.zip` and choose **Extract All**.
2. Go to https://github.com and sign up, or sign in.
3. Make a repository:
   1. Click **+** (top right), then **New repository**.
   2. Name it `oefen` and choose **Public**. GitHub Pages is only free for public repositories.
   3. Click **Create repository**.
4. Upload the files:
   1. On the new repository's page, click the **uploading an existing file** link.
   2. Open the unzipped `Oefen web app` folder.
   3. Select everything inside it (Ctrl+A) and drag it into the browser window. Make sure the `fonts`, `icons` and `sounds` folders are included.
   4. Click **Commit changes**.
5. Turn on the website:
   1. Go to **Settings**, then **Pages**.
   2. Under *Build and deployment*, choose **Deploy from a branch**, then branch **main** and folder **/ (root)**.
   3. Click **Save**.
6. Wait a minute or two, then refresh the page. It shows your address: `https://YOUR-USERNAME.github.io/oefen/`

The code is public, but your progress never leaves your phone.

**Alternative: Cloudflare Pages.** Sign in at https://dash.cloudflare.com, then go to **Workers & Pages** › **Create** › **Pages** › **Upload assets**. Name the project `oefen`, drag in the unzipped folder and click **Deploy**. Your address is `https://oefen.pages.dev`.

## Add it to your iPhone

1. Open your address in **Safari** on the iPhone.
2. Tap the **Share** button, then **Add to Home Screen**.
3. Check that **Open as Web App** is on, then tap **Add**.
4. Open Oefen from its new icon once while you're online. It then saves itself for offline use.
5. Test offline: turn on Airplane Mode and open Oefen. Everything except speaking works.

## Reminder server (for streak notifications)

A web app on iPhone only gets a notification when a server sends one, and GitHub Pages only hosts files. So Oefen comes with a tiny server you run for free on Cloudflare. It's the file `oefen-reminders.js` in the **Reminder server** folder of the download. Don't upload it to GitHub.

Every 15 minutes it checks: is it past your reminder time, and haven't you practised today? Only then does it send one notification. The notification text comes from Oefen on your phone, for example "Keep your 5-day streak!". The server only stores your phone's push address, reminder time, time zone, streak and the last day you practised.

You set it up once, in about 15 minutes, in a browser on your PC. The free Cloudflare plan is plenty.

1. **Make an account:** sign up at https://dash.cloudflare.com (free).
2. **Make the storage:** go to **Storage & Databases** › **Workers KV** › **Create** (or **Create namespace**). Name it `oefen-reminders`.
3. **Make the Worker:** go to **Workers & Pages** › **Create** › **Create Worker**. Choose **Start with Hello World** if asked. Name it `oefen-reminders`, then click **Deploy**.
4. **Paste the code:**
   1. On the Worker's page, click **Edit code**.
   2. Select all the code there and delete it.
   3. Open `oefen-reminders.js` in Notepad, select all (Ctrl+A), copy (Ctrl+C) and paste it into the editor.
   4. Click **Deploy**.
5. **Connect the storage:** open the Worker's **Settings** › **Bindings** › **Add** › **KV namespace**. Set the variable name to `SUBS` (exactly like that) and choose the `oefen-reminders` namespace. Save, and deploy if asked.
6. **Run it every 15 minutes:** in the Worker's **Settings** › **Trigger Events** (or **Triggers**) › **Add** › **Cron Trigger**, enter `*/15 * * * *` and save.
7. **Check it:** copy the Worker's address, for example `https://oefen-reminders.yourname.workers.dev`, and open it in your browser. It should say *The Oefen reminder server is running.*
8. **Tell Oefen the address:**
   1. On GitHub, open `config.js` in your repository and click the pencil (**Edit this file**).
   2. Put the address between the quotes, like `export const REMINDER_SERVER = 'https://oefen-reminders.yourname.workers.dev';`.
   3. Click **Commit changes**.
9. **Turn it on:**
   1. On your iPhone, open Oefen from its Home Screen icon (online) and go to **Settings** › **Reminders** › **Daily Streak Reminder**.
   2. Allow notifications and pick a time.
   3. Tap **Send Test Notification**. A notification should arrive within a few seconds.

Good to know:
- Notifications only work in the Home Screen app, not in a Safari tab.
- If none arrive, check iPhone **Settings › Notifications › Oefen**, and whether a Focus mode is on.

## Back up your progress

Progress, your name and avatar are stored inside the Home Screen app on your phone. If you delete the icon, the progress is deleted too.

- **Back up:** Settings › **Back Up Progress** › **Save to Files** › choose iCloud Drive. You get one small file with both languages, for example `Oefen backup 2026-12-19.json`.
- **Restore:** Settings › **Restore from Backup** › pick the file › **Restore**. This replaces the progress on the phone with the backup.
- **Older backups** still work. A backup from before Filipino was added restores your Dutch and leaves Filipino alone.
- **Matuto backups** work too: restoring `Matuto backup ….json` brings that progress into the Filipino course and leaves your Dutch, settings and profile alone.

## Good to know

- **Dutch voice:** uses the voices built into the iPhone, so it works offline. For a nicer voice, go to Settings › Accessibility › Spoken Content › Voices › Dutch and download one.
- **Filipino voice:** iPhones have no Filipino voice, so Oefen borrows the Indonesian one, which sounds close. Word cards show the stressed syllable in CAPITALS; trust those where the voice is off.
- **Speaking exercises (Dutch):** these use Safari's speech recognition. They need internet and **Dictation** turned on (Settings › General › Keyboard). If speech recognition doesn't work, you record yourself instead and compare.
- **Speaking exercises (Filipino):** iPhone speech recognition has no Filipino, so you record yourself, play it next to the example and decide: *Sounds Good* or *Not Yet*. Recordings stay on the phone and are gone after the exercise.
- **Sound effects:** they play even when your iPhone is on silent, at media volume. Music from other apps may pause while you practise. To make them follow the silent switch, turn off Settings › **Play in Silent Mode**.
- **Haptics:** web apps on iPhone only get a light tick, not the full set of iOS haptic patterns.
- **iCloud sync:** not available in a web app. Use the backup file instead.

## Updating the app later

1. In `sw.js`, change `const VERSION = 'oefen-20';` to `'oefen-21'` (then `'oefen-22'` the next time, and so on).
2. Upload the changed files to GitHub again (**Add file** › **Upload files**).
3. Open Oefen on your iPhone while online, close it, and open it again. The new version is loaded.
