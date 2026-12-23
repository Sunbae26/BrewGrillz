// Visitor tracking: Google Analytics 4 (with Consent Mode), Microsoft Clarity and the Meta Pixel (ad measurement).
// Nothing that stores cookies runs until the visitor clicks "Accept" (PDPA).
// The IDs are public (they show in the page code anyway). They only switch on for the real site
// (brewgrillz.sg), so local testing and previews don't send data. Vercel settings
// VITE_GA_ID / VITE_CLARITY_ID / VITE_META_PIXEL_ID can override them. Staff pages (/admin) are never tracked.

const isBrowser = () => typeof window !== "undefined";
const LIVE = isBrowser() && /(^|\.)brewgrillz\.sg$/.test(window.location.hostname);
const GA_ID = LIVE ? import.meta.env.VITE_GA_ID || "G-N71XBDPVR5" : import.meta.env.VITE_GA_ID || "";
const CLARITY_ID = LIVE ? import.meta.env.VITE_CLARITY_ID || "zq6pprqiql" : import.meta.env.VITE_CLARITY_ID || "";
const META_PIXEL_ID = LIVE ? import.meta.env.VITE_META_PIXEL_ID || "1349293339696674" : import.meta.env.VITE_META_PIXEL_ID || "";
const KEY = "bgz-consent"; // "granted" | "denied"

export const trackingEnabled = Boolean(GA_ID || CLARITY_ID || META_PIXEL_ID);
const isStaffPage = () => isBrowser() && window.location.pathname.startsWith("/admin");

export function getConsent() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function loadScript(src) {
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

let gaLoaded = false;
let clarityLoaded = false;
let pixelLoaded = false;

// Google tag in Consent Mode: starts with everything denied (no cookies, anonymous pings only).
function startGa() {
  if (!GA_ID || gaLoaded) return;
  gaLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    wait_for_update: 500,
  });
  window.gtag("js", new Date());
  // page views are sent by hand on every route change (the site is a single-page app)
  window.gtag("config", GA_ID, { send_page_view: false });
  loadScript(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`);
}

function startClarity() {
  if (!CLARITY_ID || clarityLoaded) return;
  clarityLoaded = true;
  window.clarity =
    window.clarity ||
    function clarity() {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };
  loadScript(`https://www.clarity.ms/tag/${CLARITY_ID}`);
  window.clarity("consent");
}

// Meta Pixel: only after "Accept". Lets us see which Facebook/Instagram ads bring visits and orders.
function startPixel() {
  if (!META_PIXEL_ID || pixelLoaded) return;
  pixelLoaded = true;
  if (!window.fbq) {
    const fbq = function fbq() {
      fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments);
    };
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.queue = [];
    window.fbq = fbq;
    window._fbq = fbq;
    loadScript("https://connect.facebook.net/en_US/fbevents.js");
  }
  window.fbq("consent", "grant");
  window.fbq("init", META_PIXEL_ID);
}

let lastPixelPath = "";
function pixelPageView() {
  if (!pixelLoaded || isStaffPage()) return;
  const path = window.location.pathname + window.location.search;
  if (path === lastPixelPath) return;
  lastPixelPath = path;
  window.fbq("track", "PageView");
}

// Our event names → Meta's standard events.
const PIXEL_EVENTS = { add_to_cart: "AddToCart", begin_checkout: "InitiateCheckout", purchase: "Purchase", generate_lead: "Lead", table_booking: "Schedule" };
function pixelEvent(name, params) {
  const metaName = PIXEL_EVENTS[name];
  if (!pixelLoaded || !metaName) return;
  const data = {};
  if (params.value != null) data.value = params.value;
  if (params.currency) data.currency = params.currency;
  if (Array.isArray(params.items)) {
    data.content_type = "product";
    data.contents = params.items.map((i) => ({ id: i.item_id || i.item_name, quantity: i.quantity || 1 }));
    data.num_items = params.items.reduce((n, i) => n + (i.quantity || 1), 0);
  }
  const opts = params.transaction_id ? { eventID: String(params.transaction_id) } : undefined;
  window.fbq("track", metaName, data, opts);
}

/** Called once when the app starts. */
export function initAnalytics() {
  if (!isBrowser() || !trackingEnabled || isStaffPage()) return;
  startGa();
  if (getConsent() === "granted") grant(false);
}

function grant(save = true) {
  if (save) {
    try {
      localStorage.setItem(KEY, "granted");
    } catch {
      /* private mode */
    }
  }
  startGa();
  // Analytics cookies only. We don't run ads from the site, so ad storage stays off.
  window.gtag?.("consent", "update", { analytics_storage: "granted" });
  startClarity();
  startPixel();
}

export function acceptTracking() {
  grant(true);
  pageView(); // count the page they accepted on
}

export function declineTracking() {
  try {
    localStorage.setItem(KEY, "denied");
  } catch {
    /* private mode */
  }
  window.gtag?.("consent", "update", { analytics_storage: "denied" });
  if (pixelLoaded) window.fbq?.("consent", "revoke");
}

/** Re-open the banner ("Cookie settings" in the footer). */
export function resetConsent() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event("bgz-consent-reset"));
}

let lastPath = "";
export function pageView() {
  if (!isBrowser() || isStaffPage()) return;
  pixelPageView();
  if (!GA_ID) return;
  const path = window.location.pathname + window.location.search;
  if (path === lastPath) return;
  lastPath = path;
  window.gtag?.("event", "page_view", { page_location: window.location.href, page_path: path, page_title: document.title });
}

/** A key action: order, booking, delivery click, call, directions… */
export function track(name, params = {}) {
  if (!isBrowser() || isStaffPage()) return;
  window.gtag?.("event", name, params);
  if (getConsent() === "granted") window.clarity?.("event", name);
  pixelEvent(name, params);
}

/** Tracks taps on links that leave the site or start a call (delivery apps, phone, WhatsApp, maps, socials). */
export function trackOutboundClicks() {
  if (!isBrowser()) return () => {};
  const onClick = (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a) return;
    const href = a.getAttribute("href") || "";
    const where = a.closest("header") ? "navbar" : a.closest("footer") ? "footer" : window.location.pathname;
    if (/grab\.com/i.test(href)) track("delivery_click", { platform: "grab", location: where });
    else if (/foodpanda/i.test(href)) track("delivery_click", { platform: "foodpanda", location: where });
    else if (href.startsWith("tel:")) track("phone_call", { location: where });
    else if (/wa\.me|whatsapp/i.test(href)) track("whatsapp_click", { location: where });
    else if (/google\.[a-z.]+\/maps|maps\.app\.goo|maps\.google|goo\.gl\/maps/i.test(href)) track("get_directions", { location: where });
    else if (/instagram\.com|tiktok\.com|facebook\.com/i.test(href)) track("social_click", { platform: href.match(/(instagram|tiktok|facebook)/i)[1].toLowerCase(), location: where });
  };
  document.addEventListener("click", onClick, true);
  return () => document.removeEventListener("click", onClick, true);
}
