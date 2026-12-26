/**
 * X.com (Twitter) Posts, Replies & Reposts Auto-Cleaner
 * 
 * Works seamlessly on:
 * - Posts Tab:   https://x.com/YOUR_USERNAME
 * - Replies Tab: https://x.com/YOUR_USERNAME/with_replies
 * - Reposts Tab: https://x.com/YOUR_USERNAME/reposts
 * 
 * Author: Janardan Singh (@jediubuntu)
 * License: Apache License 2.0 (Free to use with author attribution)
 * 
 * Features:
 * - Tri-Mode: Automatically detects Posts, Replies (/with_replies), or Reposts (/reposts)
 *   and deletes your posts/replies or un-reposts accordingly.
 * - New X Tailwind DOM + Legacy Fallback: Targets article + button[aria-label="More"] /
 *   [aria-label*="Reposted"] / [data-testid="unretweet"] without relying on removed testids.
 * - 429 Auto-Backoff: Hooks window.fetch to pause (2m -> 5m -> 15m or x-rate-limit-reset)
 *   without marking rate-limited tweets as done.
 * - Smart Virtual-Scroll Nudge: Scrolls to bottom and nudges up when scrollHeight stalls.
 * - Anti-Flag Protection: Human jitter delays (4.0s - 6.5s) + 30s breather every 15 actions.
 * - Safe manual stop via: window.STOP_CLEANER = true;
 */

(async function deleteXContent() {
    const DELETE_REPOSTS = true;
    const myHandle = window.location.pathname.split('/')[1]?.toLowerCase().replace('@', '');
    if (!myHandle || ['home', 'explore', 'notifications', 'messages', 'i', 'search'].includes(myHandle)) {
        console.error('❌ [X.com Cleaner] Open your profile page (x.com/YOUR_USERNAME) first.');
        return;
    }

    const pathLower = window.location.pathname.toLowerCase();
    const isRepliesTab = pathLower.includes('/with_replies');
    const isRepostsTab = pathLower.includes('/reposts');
    const label = isRepostsTab ? 'reposts' : (isRepliesTab ? 'replies' : 'posts');
    const singular = isRepostsTab ? 'repost' : (isRepliesTab ? 'reply' : 'post');
    window.STOP_CLEANER = false;

    if (!window.__xCleanerFetchHooked) {
        window.__xCleanerFetchHooked = true;
        window.__xCleanerRateLimitUntil = 0;
        window.__xCleanerLastDeleteStatus = 200;
        const origFetch = window.fetch;
        window.fetch = async function (...args) {
            const res = await origFetch.apply(this, args);
            const url = typeof args[0] === 'string' ? args[0] : (args[0]?.url || '');
            if (
                url.includes('deleteTweetMutation') ||
                url.includes('DeleteTweet') ||
                url.includes('DeleteRetweet') ||
                url.includes('deleteRetweet') ||
                url.includes('Unretweet')
            ) {
                window.__xCleanerLastDeleteStatus = res.status;
                if (res.status === 429) {
                    const resetSec = Number(res.headers.get('x-rate-limit-reset'));
                    const waitMs = resetSec ? Math.max((resetSec * 1000) - Date.now() + 5000, 120000) : 0;
                    window.__xCleanerRateLimitUntil = waitMs ? Date.now() + waitMs : -1;
                }
            }
            return res;
        };
    }

    const sleep = (min, max) => {
        const ms = max ? Math.floor(Math.random() * (max - min + 1)) + min : min;
        return new Promise(r => setTimeout(r, ms));
    };

    const waitFor = async (fn, timeout = 3500) => {
        const start = Date.now();
        while (Date.now() - start < timeout) {
            const res = fn();
            if (res) return res;
            await sleep(100);
        }
        return null;
    };

    async function dismissOpenMenu() {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
        await sleep(250, 400);
    }

    let totalDeleted = 0;
    let emptyScans = 0;
    let consecutive429 = 0;
    let lastScrollHeight = 0;
    const MAX_EMPTY_SCANS = 20;

    const findUnrepostBtn = (article) =>
        article.querySelector(
            'button[aria-label*="Reposted" i], ' +
            'button[aria-label*="Undo repost" i], ' +
            'button[aria-pressed="true"][aria-label*="repost" i], ' +
            '[data-testid="unretweet"]'
        );

    console.log(`🛡️ [X.com Cleaner] Starting for @${myHandle} (${label})...`);

    while (!window.STOP_CLEANER) {
        const root = document.querySelector('main') || document;
        const articles = Array.from(root.querySelectorAll('article')).filter(
            a => a.dataset.cleanerDone !== 'true' && (a.querySelector('button[aria-label="More"]') || findUnrepostBtn(a))
        );

        let action = null;

        for (const article of articles) {
            if (isRepostsTab) {
                const unrepostBtn = findUnrepostBtn(article);
                if (unrepostBtn) {
                    action = { type: 'unrepost', el: unrepostBtn, article };
                    break;
                }
                article.dataset.cleanerDone = 'true';
                continue;
            }

            const profileLinks = Array.from(article.querySelectorAll('a[href^="/"]'))
                .map(a => (a.getAttribute('href') || '').toLowerCase())
                .filter(href => /^\/[a-z0-9_]+$/.test(href));

            const authorHref = profileLinks[0] || '';
            const isMine = authorHref === `/${myHandle}` || (article.innerText || '').toLowerCase().includes(`@${myHandle}`);

            if (isMine) {
                const moreBtn = article.querySelector('button[aria-label="More"]');
                if (moreBtn) {
                    action = { type: 'delete', el: moreBtn, article };
                    break;
                }
            } else if (DELETE_REPOSTS) {
                const unrepostBtn = findUnrepostBtn(article);
                if (unrepostBtn) {
                    action = { type: 'unrepost', el: unrepostBtn, article };
                    break;
                }
            }

            article.dataset.cleanerDone = 'true';
        }

        if (!action) {
            emptyScans++;
            console.log(`⏳ [X.com Cleaner] Loading older ${label}... (${emptyScans}/${MAX_EMPTY_SCANS})`);
            await dismissOpenMenu();

            const expandBtns = Array.from(root.querySelectorAll('button, [role="button"]')).filter(b => {
                const t = (b.innerText || '').trim().toLowerCase();
                return t === 'show more' || t.includes('show additional') || t.includes('show replies') || t === 'retry' || t.includes('load more');
            });
            for (const btn of expandBtns) {
                if (btn.offsetParent !== null) {
                    btn.click();
                    await sleep(1000, 1500);
                }
            }

            const prevH = document.documentElement.scrollHeight;
            // If stuck at same height, nudge up to re-trigger X's IntersectionObserver
            if (prevH === lastScrollHeight) {
                window.scrollBy({ top: -600, behavior: 'instant' });
                await sleep(350, 500);
            }
            lastScrollHeight = prevH;

            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
            window.dispatchEvent(new Event('scroll'));
            await sleep(2500, 3500);

            if (emptyScans >= MAX_EMPTY_SCANS) {
                console.log(`🎉 [X.com Cleaner] Done. Total removed: ${totalDeleted}`);
                break;
            }
            continue;
        }

        emptyScans = 0;
        window.__xCleanerLastDeleteStatus = 200;
        window.__xCleanerRateLimitUntil = 0;

        try {
            action.article.scrollIntoView({ behavior: 'instant', block: 'center' });
            await sleep(300, 500);
            action.el.click();

            if (action.type === 'unrepost') {
                const undoBtn = await waitFor(() =>
                    Array.from(document.querySelectorAll('[role="menuitem"], [role="menu"] button, [role="dialog"] button, [data-testid="unretweetConfirm"]')).find(el =>
                        (el.innerText || '').trim().toLowerCase().includes('undo repost') || el.getAttribute('data-testid') === 'unretweetConfirm'
                    )
                );
                if (undoBtn) undoBtn.click();
                await sleep(1000);
                if (window.__xCleanerLastDeleteStatus === 429) throw new Error('RATE_LIMITED');
                action.article.dataset.cleanerDone = 'true';
                totalDeleted++;
                consecutive429 = 0;
                console.log(`🔁 [X.com Cleaner] Un-reposted #${totalDeleted}`);
            } else {
                const deleteOption = await waitFor(() =>
                    Array.from(document.querySelectorAll('[role="menuitem"], [role="menu"] button, [role="menu"] [role="button"]')).find(el => {
                        const t = (el.innerText || '').trim().toLowerCase();
                        return t === 'delete' || t.includes('delete') || t.includes('eliminar') || t.includes('supprimer');
                    })
                );

                if (!deleteOption) {
                    action.article.dataset.cleanerDone = 'true';
                    await dismissOpenMenu();
                    continue;
                }

                deleteOption.click();
                const confirmBtn = await waitFor(() =>
                    Array.from(document.querySelectorAll('[role="dialog"] button, [role="alertdialog"] button, [data-testid="confirmationSheetConfirm"]')).find(
                        b => (b.innerText || '').trim().toLowerCase() === 'delete'
                    )
                );

                if (!confirmBtn) {
                    await dismissOpenMenu();
                    continue;
                }

                confirmBtn.click();
                await sleep(1200);

                if (window.__xCleanerLastDeleteStatus === 429) {
                    throw new Error('RATE_LIMITED');
                }

                action.article.dataset.cleanerDone = 'true';
                totalDeleted++;
                consecutive429 = 0;
                console.log(`🗑️ [X.com Cleaner] Deleted ${singular} #${totalDeleted}`);
            }

            await sleep(4000, 6500);
            if (totalDeleted > 0 && totalDeleted % 15 === 0) {
                console.log('☕ [X.com Cleaner] 30s breather...');
                await sleep(28000, 34000);
            }
        } catch (err) {
            await dismissOpenMenu();
            if (err.message === 'RATE_LIMITED') {
                consecutive429++;
                const backoffSteps = [120000, 300000, 900000];
                const headerWait = window.__xCleanerRateLimitUntil > Date.now()
                    ? window.__xCleanerRateLimitUntil - Date.now()
                    : 0;
                const waitMs = headerWait || backoffSteps[Math.min(consecutive429 - 1, backoffSteps.length - 1)];
                console.warn(`⏳ [X.com Cleaner] 429 Rate limit (#${consecutive429}). Pausing ${(waitMs / 60000).toFixed(1)} min...`);
                await sleep(waitMs);
            } else {
                console.warn('⚠️ [X.com Cleaner] Error:', err);
                await sleep(1500, 2500);
            }
        }
    }
})();
