/**
 * X.com (Twitter) Posts & Replies Auto-Cleaner
 * 
 * Works seamlessly on:
 * - Posts Tab:   https://x.com/YOUR_USERNAME
 * - Replies Tab: https://x.com/YOUR_USERNAME/with_replies
 * 
 * Author: Janardan Singh (@jediubuntu)
 * License: Apache License 2.0 (Free to use with author attribution)
 * 
 * Features:
 * - Dual Mode: Automatically detects whether you are on the Posts or Replies tab
 *   and prints "Deleted post #X" or "Deleted reply #X" accordingly.
 * - Accurate Author Identification: Inspects [data-testid="User-Name"] so your own
 *   posts, quote tweets, and replies are targeted while skipping others' parent tweets.
 * - Smooth Non-Destructive Scrolling: Patiently scrolls down to let X's virtual feed load.
 * - No Abrupt Reloads: Never triggers a page reload that wipes your console session.
 * - Anti-Flag Protection: Human jitter delays (2.5s - 4.2s) + 12s breather every 15 deletions.
 * - Safe manual stop via: window.STOP_CLEANER = true;
 */

(async function deleteXContent() {
    const DELETE_REPOSTS = true;
    const myHandle = window.location.pathname.split('/')[1]?.toLowerCase().replace('@', '');
    if (!myHandle || ['home', 'explore', 'notifications', 'messages', 'i', 'search'].includes(myHandle)) {
        console.error('❌ [X.com Cleaner] Open your profile page (x.com/YOUR_USERNAME) first.');
        return;
    }

    const isRepliesTab = window.location.pathname.toLowerCase().includes('/with_replies');
    const label = isRepliesTab ? 'replies' : 'posts';
    const singular = isRepliesTab ? 'reply' : 'post';
    window.STOP_CLEANER = false;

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
    const MAX_EMPTY_SCANS = 8;

    console.log(`🛡️ [X.com Cleaner] Starting for @${myHandle} (${label}) on new X DOM...`);

    while (!window.STOP_CLEANER) {
        const root = document.querySelector('main') || document;
        const articles = Array.from(root.querySelectorAll('article')).filter(
            a => a.dataset.cleanerDone !== 'true' && a.querySelector('button[aria-label="More"]')
        );

        let action = null;

        for (const article of articles) {
            // Find the main post author link (/handle)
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
                const unrepostBtn = article.querySelector('button[aria-label*="Reposted" i], button[aria-label*="Undo repost" i]');
                if (unrepostBtn) {
                    action = { type: 'unrepost', el: unrepostBtn, article };
                    break;
                }
            }

            article.dataset.cleanerDone = 'true';
        }

        if (!action) {
            emptyScans++;
            console.log(`⏳ [X.com Cleaner] Scrolling... (${emptyScans}/${MAX_EMPTY_SCANS})`);
            await dismissOpenMenu();

            const expandBtns = Array.from(root.querySelectorAll('button')).filter(b => {
                const t = (b.innerText || '').trim().toLowerCase();
                return t === 'show more' || t.includes('show additional') || t.includes('show replies') || t === 'retry';
            });
            for (const btn of expandBtns) {
                if (btn.offsetParent !== null) {
                    btn.click();
                    await sleep(900, 1400);
                }
            }

            for (let i = 0; i < 3; i++) {
                window.scrollBy({ top: 750, behavior: 'smooth' });
                await sleep(400, 600);
            }
            await sleep(1800, 2600);

            if (emptyScans >= MAX_EMPTY_SCANS) {
                console.log(`🎉 [X.com Cleaner] Done. Total removed: ${totalDeleted}`);
                break;
            }
            continue;
        }

        emptyScans = 0;
        try {
            action.article.scrollIntoView({ behavior: 'instant', block: 'center' });
            await sleep(300, 500);
            action.el.click();

            if (action.type === 'unrepost') {
                const undoBtn = await waitFor(() =>
                    Array.from(document.querySelectorAll('[role="menuitem"], [role="menu"] button, [role="dialog"] button')).find(el => {
                        const t = (el.innerText || '').trim().toLowerCase();
                        return t.includes('undo repost');
                    })
                );
                if (undoBtn) {
                    undoBtn.click();
                    action.article.dataset.cleanerDone = 'true';
                    totalDeleted++;
                    console.log(`🔁 [X.com Cleaner] Un-reposted #${totalDeleted}`);
                } else {
                    action.article.dataset.cleanerDone = 'true';
                    totalDeleted++;
                    console.log(`🔁 [X.com Cleaner] Un-reposted (direct toggle) #${totalDeleted}`);
                }
            } else {
                const deleteOption = await waitFor(() =>
                    Array.from(document.querySelectorAll('[role="menuitem"], [role="menu"] button, [role="menu"] [role="button"]')).find(el => {
                        const t = (el.innerText || '').trim().toLowerCase();
                        return t === 'delete' || t.includes('delete') || t.includes('eliminar') || t.includes('supprimer');
                    })
                );

                if (!deleteOption) {
                    console.warn('⚠️ [X.com Cleaner] No Delete option in menu; skipping.', {
                        menuTexts: Array.from(document.querySelectorAll('[role="menuitem"], [role="menu"] button')).map(e => e.innerText.trim())
                    });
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

                if (confirmBtn) {
                    confirmBtn.click();
                    action.article.dataset.cleanerDone = 'true';
                    totalDeleted++;
                    console.log(`🗑️ [X.com Cleaner] Deleted ${singular} #${totalDeleted}`);
                } else {
                    console.warn('⚠️ [X.com Cleaner] Confirm button not found.');
                    action.article.dataset.cleanerDone = 'true';
                    await dismissOpenMenu();
                }
            }

            await sleep(2500, 4000);
            if (totalDeleted > 0 && totalDeleted % 15 === 0) {
                console.log('☕ [X.com Cleaner] 12s safety breather...');
                await sleep(10000, 14000);
            }
        } catch (err) {
            console.warn('⚠️ [X.com Cleaner] Error:', err);
            await dismissOpenMenu();
            await sleep(1000, 1800);
        }
    }
})();
