import { test as base, expect, type Page, type Request } from "@playwright/test";

/**
 * The `test` every spec imports. Each page a test opens is watched: an error
 * in the browser console or an uncaught exception fails the test, so a
 * hydration mismatch (React #418) or a crash behind a page that still looks
 * fine is caught. `consoleAllow` lists what a spec expects to see (a 404 on
 * the not-found page). `otherDevice` opens a second browser with the same
 * device settings, for flows between two players.
 */
export const test = base.extend<{
  consoleAllow: RegExp[];
  consoleProblems: string[];
  otherDevice: () => Promise<Page>;
}>({
  consoleAllow: [[], { option: true }],
  consoleProblems: [
    async ({ page, consoleAllow }, provide) => {
      const problems: string[] = [];
      watchConsole(page, problems, consoleAllow);
      await provide(problems);
      expect(problems, "the browser console must stay free of errors").toEqual([]);
    },
    { auto: true },
  ],
  otherDevice: async ({ browser, baseURL, viewport, userAgent, isMobile, hasTouch, deviceScaleFactor, timezoneId, consoleProblems, consoleAllow }, provide) => {
    const contexts: Awaited<ReturnType<typeof browser.newContext>>[] = [];
    await provide(async () => {
      const context = await browser.newContext({ baseURL, viewport, userAgent, isMobile, hasTouch, deviceScaleFactor, timezoneId });
      contexts.push(context);
      const page = await context.newPage();
      watchConsole(page, consoleProblems, consoleAllow);
      return page;
    });
    await Promise.all(contexts.map((context) => context.close()));
  },
});

/**
 * Noise that isn't the site's: WebKit reports a request to the page's own site
 * that a navigation cancelled (a link prefetch `?_rsc=`, a Rally Sync room's
 * refresh) as an access-control failure, which Playwright passes on as an
 * uncaught error ("/localhost:3100/api/rally-sync/E2GABD due to access control
 * checks."). A request to its own site can't fail that check, the site catches
 * it and the next page loads fine. One to another site still counts.
 */
function cancelledOwnRequest(page: Page, text: string): boolean {
  if (!text.includes("due to access control checks") || !URL.canParse(page.url())) return false;
  return text.includes(`/${new URL(page.url()).host}/`);
}

/**
 * WebKit's other words for the same thing: when a test loads a new document
 * (`page.goto`, a reload), the fetches the old page still has open (the
 * router's `?_rsc=` requests) fail with
 * "TypeError: Load failed" while that page is being unloaded, and the router
 * reports it as an uncaught error or through the error page ("[page] render
 * error Load failed"; SITE-05 and JS-08 on the iPhone job, Dec 2026). The
 * message names no address, so it is excused only between the start of the
 * main frame's navigation and the new page's commit: a "Load failed" on a page
 * that stays still counts.
 */
const CANCELLED_LOAD = /\bLoad failed$/;

function watchConsole(page: Page, problems: string[], allow: RegExp[]) {
  let leaving = false;
  const mainNavigation = (request: Request) => {
    try {
      return request.isNavigationRequest() && request.frame() === page.mainFrame();
    } catch {
      return false; // a service worker's request has no frame
    }
  };
  page.on("request", (request) => {
    if (mainNavigation(request)) leaving = true;
  });
  page.on("requestfailed", (request) => {
    if (mainNavigation(request)) leaving = false;
  });
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) leaving = false;
  });
  const expected = (text: string) =>
    cancelledOwnRequest(page, text) || (leaving && CANCELLED_LOAD.test(text)) || allow.some((pattern) => pattern.test(text));
  page.on("console", (message) => {
    if (message.type() === "error" && !expected(message.text())) problems.push(`${page.url()}: ${message.text()}`);
  });
  page.on("pageerror", (error) => {
    if (!expected(error.message)) problems.push(`${page.url()}: uncaught ${error.message}`);
  });
}

export { expect };
