# Play Time (kids' learning games, web app)

Small games for a 3-year-old and a 5-year-old, all in English, with sounds and a spoken voice.
Runs in Safari on iPhone and can be added to the Home Screen so it looks like a normal app.
No accounts, no ads, no tracking. Everything stays on the phone.

## What is inside

| Game | Ages | What the child does |
|---|---|---|
| Garage | 3 and 5 | Drags wheels, headlight, engine... onto a motorbike. Age 5 also picks the right tool, then turns the key and paints the bike. |
| Find it! | 3 and 5 | Hears "Find the horse!" / "Tap the color red!" and taps the answer. Age 5 also gets counting, numbers, shapes and "truck on the blue square". |
| Build | 3 and 5 | Builds a city with trucks, a crane, houses and a dinosaur. Voice missions like "Build 3 houses and 2 trees!". Drag to the trash can to remove. |
| Draw | 3 and 5 | Free drawing, colors, stamps, eraser, undo, and a dice that says "Draw a big truck!". |
| Puzzles | 5 only | Continue the pattern, and tell a truck which way to drive with arrows (first steps of coding). |

## Timer

- A grown-up enters a 4-digit PIN and picks 10, 15, 20 or 30 minutes before play starts.
- A little car drives along the road at the top of the screen. When it reaches the flag, time is up.
- One minute before the end the voice says "One more minute!".
- At zero the screen locks: "Time to rest! Let's go play outside!". Only the PIN can add more time.
- The timer saves the END time, so closing and reopening the app does not reset it.
- The Grown-ups link on the first screen lets you add time, lock now ("done for today") or change the PIN.

## Put it on GitHub Pages (no command line needed)

1. Unzip the file on your laptop. You should see `index.html`, `sw.js`, and the folders `css`, `js`, `icons`.
2. On github.com click **New repository**. Name it, for example, `playtime`. Choose **Public** (free GitHub Pages needs public) and click **Create repository**.
3. On the new repository page click **uploading an existing file**. Drag in **everything inside the unzipped folder** (not the folder itself), so `index.html` is at the top level. Click **Commit changes**.
4. Open **Settings → Pages**. Under **Build and deployment**, set **Source: Deploy from a branch**, **Branch: main**, folder **/ (root)**, and Save.
5. Wait 1-2 minutes. The page address will be `https://YOUR-NAME.github.io/playtime/`.

The site is public, but it holds nothing personal: the PIN and timer live only inside each phone.

## Install on the iPhone

1. Open the address above in **Safari** (it must be Safari, not Chrome).
2. Tap **Share → Add to Home Screen → Add**.
3. Open it from the new Home Screen icon. Tap **Let's play!** once and wait for the home screen, so the app saves itself for offline use.
4. **Grown-up first:** tap "Grown-ups", then create your PIN inside this installed app. (The Safari tab and the Home Screen icon do not share settings, so set the PIN in the icon version.)

## If something does not work

- **No sound:** raise the volume. The sounds still play when the ringer switch is on silent in recent iOS, but if you hear nothing, flip the switch to ring once.
- **No voice or a strange voice:** go to Settings → Accessibility → Spoken Content → Voices → English and download a voice such as "Samantha" or "Ava". The app picks a normal English voice automatically.
- **The vehicles in Build face the wrong way:** the emoji are drawn by iPhone, so they should drive left. On other brands they may differ.
- **A web app cannot switch the phone off.** When time is up it covers the screen. The child can still press the Home button and leave the app, so this works best together with iPhone Screen Time limits.
- **Update the app later:** change any file on GitHub, and also change `CACHE_VERSION` in `sw.js` (for example `playtime-v2`). Then close and reopen the app twice.
- **Reset everything** (forgot PIN): delete the app from the Home Screen and add it again. This also clears the timer.

## Files

- `index.html`, `css/style.css`: the page and look
- `js/audio.js`: sound effects (made in code, no sound files) and the spoken voice
- `js/core.js`: PIN, timer, lock screen
- `js/main.js`: screens (welcome, age, menu)
- `js/games/*.js`: the five games
- `manifest.webmanifest`, `sw.js`, `icons/`: make it installable and work offline
