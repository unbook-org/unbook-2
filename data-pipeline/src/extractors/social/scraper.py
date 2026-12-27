import json
from playwright.async_api import async_playwright
from src.extractors.social.volume import alertar_volume
from src.utils.paths import SOCIAL_COOKIES_FILE
from src.utils.logger import get_logger

logger = get_logger("squad.social.scraper")

async def scrape_facebook(scrolls: int = 50, headless: bool = True):
    """Devolve os posts em memória; nada bruto vai para o disco."""
    if not SOCIAL_COOKIES_FILE.exists():
        logger.error(f"❌ Arquivo de cookies não encontrado em: {SOCIAL_COOKIES_FILE}")
        return None

    with open(SOCIAL_COOKIES_FILE, "r", encoding="utf-8") as f:
        raw_cookies = json.load(f)

    playwright_cookies = [
        {
            "name": c.get("name", ""),
            "value": c.get("value", ""),
            "domain": c.get("domain", ""),
            "path": c.get("path", "/")
        }
        for c in raw_cookies
    ]

    logger.info(f"Iniciando Playwright ({scrolls} rolagens)...")

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=headless)
        context = await browser.new_context(
            viewport={"width": 1280, "height": 720},
            locale="pt-BR"
        )
        await context.add_cookies(playwright_cookies)
        page = await context.new_page()

        group_url = "https://www.facebook.com/groups/724026074439014"
        logger.info("Acessando grupo do UnBook no Facebook...")
        await page.goto(group_url, timeout=60000)

        try:
            await page.wait_for_selector('div[role="feed"]', timeout=25000)
            logger.info("Feed carregado com sucesso.")
        except Exception as e:
            logger.error(f"Feed não encontrado: {e}")
            await browser.close()
            return None

        extracted_posts = {}
        falhas = {}  # posição -> tipo do erro; a mensagem do erro pode citar texto do post

        for i in range(1, scrolls + 1):
            await page.keyboard.press("Escape")
            await page.wait_for_timeout(250)
            await page.evaluate("window.scrollBy(0, window.innerHeight * 0.8)")
            await page.wait_for_timeout(1500)

            posts_on_screen = await page.locator('div[aria-posinset]').all()
            for post in posts_on_screen:
                pos = None
                try:
                    pos = await post.get_attribute('aria-posinset')
                    if not pos or pos in extracted_posts:
                        continue

                    post_data = await post.evaluate("""(node) => {
                        const comentarios = 'div[role="article"][aria-label*="mentário"], div[role="article"][aria-label*="esposta"]';
                        // Data absoluta do próprio post (dono = null) ou do próprio comentário.
                        const dataDe = (raiz) => {
                            const dono = raiz === node ? null : raiz;
                            for (const e of raiz.querySelectorAll('abbr[data-utime], time[datetime]')) {
                                if (e.closest(comentarios) !== dono) continue;
                                return e.dataset.utime
                                    ? new Date(Number(e.dataset.utime) * 1000).toISOString()
                                    : e.getAttribute('datetime');
                            }
                            return null;
                        };
                        // Link sem parâmetros de rastreio.
                        const limpaLink = (href) => {
                            const u = new URL(href);
                            for (const k of [...u.searchParams.keys()]) {
                                if (k !== 'comment_id' && k !== 'reply_comment_id') u.searchParams.delete(k);
                            }
                            return u.toString();
                        };

                        const authorNode = node.querySelector('h2, h3, strong, [data-ad-rendering-role="profile_name"]');
                        const author = authorNode ? authorNode.innerText.split('\\n')[0].trim() : "Anônimo";

                        let mainMsg = "";
                        const msgNode = node.querySelector('[data-ad-rendering-role="story_message"]');
                        if (msgNode) {
                            mainMsg = msgNode.innerText.trim();
                        } else {
                            const textNodes = Array.from(node.querySelectorAll('div[dir="auto"]'));
                            for(let t of textNodes) {
                                if(t.innerText.length > 15 && !t.innerText.includes('Ver mais') && !t.innerText.includes(author)) {
                                    mainMsg = t.innerText.trim();
                                    break;
                                }
                            }
                        }

                        const commentNodes = node.querySelectorAll(comentarios);
                        let replies = [];
                        commentNodes.forEach(c => {
                            const link = c.querySelector('a[href*="comment_id="]');
                            const found = link ? link.href.match(/(?:reply_comment_id|comment_id)=(\\d+)/) : null;
                            replies.push({
                                id: found ? found[1] : null,
                                url: link ? limpaLink(link.href) : null,
                                published_at: dataDe(c),
                                meta: c.getAttribute('aria-label') || "",
                                raw_text: c.innerText.trim()
                            });
                        });

                        const postLink = node.querySelector('a[href*="/posts/"]');
                        const postFound = postLink ? postLink.href.match(/\\/posts\\/(\\d+)/) : null;

                        return {
                            id: postFound ? postFound[1] : null,
                            url: postFound ? postLink.href.split('?')[0] : null,
                            published_at: dataDe(node),
                            author: author,
                            question: mainMsg,
                            replies: replies
                        };
                    }""")

                    if len(post_data["question"]) > 5:
                        extracted_posts[pos] = post_data
                        falhas.pop(pos, None)
                except Exception as e:
                    falhas[pos] = type(e).__name__

        await browser.close()

        if falhas:
            logger.warning(
                f"ALERTA: falha de seletor em {len(falhas)} posts: {sorted(set(falhas.values()))}"
            )

        sorted_keys = sorted([int(k) for k in extracted_posts.keys()])
        final_json = [extracted_posts[str(k)] for k in sorted_keys]

        alertar_volume(len(final_json), scrolls)
        logger.info(f"✅ {len(final_json)} posts lidos")
        return final_json
