# 🐦 X.com (Twitter) Posts, Replies & Reposts Auto-Cleaner

> **100% Free & Open-Source. Safe, zero-install browser automation to mass-delete your past Posts, Quote Tweets, Replies, and Reposts on X (Twitter) with 429 rate-limit auto-backoff, anti-ban delays, and smart virtual-scroll nudging.**

---

## 📌 Why This Tool?
- **Tri-Mode (Posts, Replies & Reposts)**: Works on your **Posts** (`x.com/username`), **Replies** (`x.com/username/with_replies`), and **Reposts** (`x.com/username/reposts`) tabs automatically.
- **New X Tailwind DOM Ready**: Targets `article`, `button[aria-label="More"]`, and `aria-pressed` / `Reposted` selectors without breaking on X's newer frontend without `data-testid`s.
- **100% Free Forever**: Runs completely in your own browser for free—no OAuth, API keys, or external services.
- **Solves Scroll Stalls**: Nudges scroll position to re-trigger X's IntersectionObserver when older posts/replies stall loading.

---

## 🛡️ Anti-Ban & Rate-Limit Protection

X has strict automated spam filters. To keep your account safe, this tool is built with:
* **Smart Author & Repost Filtering**: Targets only your own posts, quote tweets, and replies (or un-reposts on `/reposts` and `DELETE_REPOSTS = true`), while skipping third-party parent tweets in threads.
* **Human-like Jitter**: Adds randomized delays (4.0s – 6.5s) between each action to eliminate robotic patterns.
* **Automatic 429 Rate-Limit Backoff**: Hooks `window.fetch` to detect HTTP `429` on `deleteTweetMutation` / `DeleteRetweet`, skips marking failed items as done, and pauses automatically (2m → 5m → 15m or `x-rate-limit-reset`).
* **Safety Breathers**: Automatically takes a 30-second resting pause every 15 deletions.
* **Reliable Menu Dismissal**: Uses `Escape` key events to close popups without breaking page layout.

---

## 🚀 How to Use (Step-by-Step)

### Step 1: Open Target Tab in a Separate Browser Window
1. Open a **new browser window** and navigate to your target tab:
   - **To delete Posts & Quote Tweets**: `https://x.com/YOUR_USERNAME`
   - **To delete Replies**: `https://x.com/YOUR_USERNAME/with_replies`
   - **To remove Reposts**: `https://x.com/YOUR_USERNAME/reposts`

### Step 2: Open Developer Console
1. Press **`F12`** (or **`Ctrl + Shift + J`** on Windows / **`Cmd + Option + J`** on Mac).
   - Alternatively, right-click anywhere on the page $\rightarrow$ click **Inspect** $\rightarrow$ select the **Console** tab.
2. *(If your browser shows a safety warning about pasting, type `allow pasting` and press Enter).*

### Step 3: Copy & Run the Script
1. Open the [**Raw Script Link (Click Here)**](https://raw.githubusercontent.com/jediubuntu/x-twitter-cleaner/main/x-twitter-cleaner.js).
2. Select everything (**`Ctrl + A`** or **`Cmd + A`**) and copy it (**`Ctrl + C`** or **`Cmd + C`**).
3. Switch back to your X window, paste it into the **Console**, and press **Enter**.
4. The script will automatically detect your mode (`posts` or `replies`), delete tweets sequentially with human-like delays, and report live progress!

---

## 🖥️ Pro-Tip: Use a Separate Browser Window

Modern browsers (Chrome, Edge, Brave, Firefox) aggressively **throttle background tabs** to save battery and RAM.

> [!TIP]
> **How to run while doing other work:**
> 1. Pull the X.com tab out into its **own separate browser window**.
> 2. Keep that window open (you can resize it and place it side-by-side or on a second monitor).
> 3. As long as the window is visible and not minimized, the cleaner will run steadily without being throttled.

---

## ⚠️ Rate Limits: Do Not Abuse!

* **Do not reduce the sleep timers**: The delays (2.5s – 4.2s) are calibrated to mimic human clicking speed.
* **If you hit a rate limit**: If X displays a *"Rate limit exceeded"* notification, stop the script, wait 15–30 minutes for your quota to reset, and rerun.

---

## ⏸️ How to Pause or Stop
- **In Console:** Type `window.STOP_CLEANER = true;` and press Enter.
- **Immediate Stop:** Simply refresh the page (**`F5`**).

---

## 📄 License & Attribution
Licensed under the **Apache License 2.0**.
Free for personal and commercial use. If you use, fork, or adapt this code in your own project or product, you must retain the copyright notice and provide attribution credit to the author: **Janardan Singh ([@jediubuntu](https://github.com/jediubuntu))**.
