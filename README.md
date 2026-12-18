# Oefen — web app

Oefen practises Dutch from English. It's a web app you add to your iPhone Home Screen. It opens full screen from its own icon, works offline, and keeps your progress on the phone.

It has the same lessons, exercises, sounds and design as the iOS app:
- 15 lessons across Beginner, Intermediate and Advanced
- each lesson first teaches its new words and sentences (audio, meaning, notes), then practises them
- each exercise type explains itself the first time you see it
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
| `engine.js` | Lessons, answer checking, the sentence generator and progress |
| `course.js` | All lesson content (made from the iOS app's CourseContent.swift) |
| `icons.js` | Icons |
| `sw.js` | Offline support |
| `manifest.webmanifest` | Name and icon for the Home Screen |
| `fonts/` | Inter Bold for the logo (SIL Open Font License) |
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

## Back up your progress

Progress is stored inside the Home Screen app on your phone. If you delete the icon, the progress is deleted too.

- **Back up:** Settings › **Back Up Progress** › **Save to Files** › choose iCloud Drive. You get one small file, for example `Oefen backup 2026-12-18.json`.
- **Restore:** Settings › **Restore from Backup** › pick the file › **Restore**. This replaces the progress on the phone with the backup.

## Good to know

- **Dutch voice:** uses the voices built into the iPhone, so it works offline. For a nicer voice, go to Settings › Accessibility › Spoken Content › Voices › Dutch and download one.
- **Speaking exercises:** these use Safari's speech recognition. They need internet and **Dictation** turned on (Settings › General › Keyboard). If speech recognition isn't available, the exercise says so. You can then tap *Can't speak now*, or turn speaking off in Oefen's Settings.
- **Sound effects:** they play even when your iPhone is on silent, at media volume. Music from other apps may pause while you practise. To make them follow the silent switch, turn off Settings › **Play in Silent Mode**.
- **Haptics:** web apps on iPhone only get a light tick, not the full set of iOS haptic patterns.
- **iCloud sync:** not available in a web app. Use the backup file instead.

## Updating the app later

1. In `sw.js`, change `const VERSION = 'oefen-1';` to `'oefen-2'` (then `'oefen-3'` the next time, and so on).
2. Upload the changed files to GitHub again (**Add file** › **Upload files**).
3. Open Oefen on your iPhone while online, close it, and open it again. The new version is loaded.
