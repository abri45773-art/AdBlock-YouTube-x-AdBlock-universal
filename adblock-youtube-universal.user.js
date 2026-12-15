// ==UserScript==
// @name         Blokir Iklan YouTube + AdBlock Universal
// @namespace    https://blokir-iklan-youtube.local
// @version      1.0.1
// @description  AdBlock YouTube ultra kuat + AdBlock UNIVERSAL untuk semua situs: blokir iklan judi/slot/popunder di jaringan, API, pemutar video, dan halaman. Tombol daya kapsul hanya muncul di YouTube.
// @author       Blokir Iklan YouTube
// @match        *://*/*
// @exclude      *://*.googlevideo.com/*
// @run-at       document-start
// @grant        none
// @license      MIT
// @usage        YOUTUBE (desktop): buka youtube.com — semua lapisan aktif + kapsul tombol daya.
// @usage        SEMUA SITUS: AdBlock universal (iklan judi/slot, popup, banner) aktif
// @usage        otomatis di situs mana pun TANPA kapsul — kapsul tidak pernah mengganggu.
// @usage        HP ANDROID: m.youtube.com lewat browser (Kiwi/Firefox + Tampermonkey).
// @usage        PENTING: TIDAK bekerja di APLIKASI YouTube native.
// ==/UserScript==

"use strict";
(() => {
  // src/shared/rules.ts
  var AD_QUERY_KEYS = [
    "oad",
    "ctier",
    "aitags",
    "adformat",
    "ad_type",
    "adformatid",
    "adtags",
    "ad_channels",
    "ad_slots",
    "ad_tag",
    "adtag"
  ];
  var AD_URL_PATTERNS = [
    /\/api\/stats\/ads/,
    /\/pagead\//,
    /\/ptracking/,
    /doubleclick\.net/i,
    /googlesyndication\.com/i,
    /googleadservices\.com/i,
    /adsystem\.com/i,
    /\/youtubei\/v\d+\/player\/ad_break/
  ];
  var BASE_URL = () => typeof location !== "undefined" && location.href ? location.href : "https://www.youtube.com/";
  var PRIVACY_URL_PATTERNS = [
    /\/youtubei\/v\d+\/log_event/
  ];
  function isPrivacyUrl(rawUrl) {
    try {
      const u = new URL(rawUrl, BASE_URL());
      return PRIVACY_URL_PATTERNS.some((re) => re.test(u.pathname + u.search));
    } catch {
      return false;
    }
  }
  function isAdUrl(rawUrl) {
    try {
      const u = new URL(rawUrl, BASE_URL());
      if (AD_URL_PATTERNS.some((re) => re.test(u.pathname + u.search))) return true;
      if (u.hostname.includes("googlevideo.com")) {
        for (const k of AD_QUERY_KEYS) {
          if (u.searchParams.has(k)) return true;
        }
      }
      return false;
    } catch {
      return false;
    }
  }
  function isPlayerEndpoint(rawUrl) {
    try {
      const u = new URL(rawUrl, BASE_URL());
      return /\/youtubei\/v\d+\/(player|reel\/reel_item_watch|next|guide)/.test(u.pathname) || u.pathname === "/watch" || u.searchParams.has("pbj");
    } catch {
      return false;
    }
  }
  var AD_SELECTORS = [
    // Slot & modul iklan
    "ytd-ad-slot-renderer",
    "ytd-in-feed-ad-layout-renderer",
    "ytd-banner-promo-renderer",
    "ytd-statement-banner-renderer",
    "ytd-brand-video-shelf-renderer",
    "ytd-brand-video-singleton-renderer",
    "ytd-display-ad-renderer",
    "ytd-promoted-sparkles-web-renderer",
    "ytd-promoted-video-renderer",
    "ytd-companion-slot-renderer",
    "ytd-action-companion-ad-renderer",
    "ytd-player-legacy-desktop-watch-ads-renderer",
    "ytd-primetime-promo-renderer",
    "ytd-merch-shelf-renderer",
    "ytd-rich-item-renderer:has(ytd-ad-slot-renderer)",
    "ytd-rich-item-renderer:has(ytd-in-feed-ad-layout-renderer)",
    "ytd-reel-video-renderer:has(ytd-ad-slot-renderer)",
    "ytmusic-mealbar-promo-renderer",
    "ytmusic-statement-banner-renderer",
    "#masthead-ad",
    "#player-ads",
    "#panels ytd-ads-engagement-panel-content-renderer",
    'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"]',
    'ytd-engagement-panel-section-list-renderer[target-id="PAproductCarouselAds"]',
    'ytd-engagement-panel-section-list-renderer[target-id="PAadsEngagementPanel"]',
    // Konfirmasi & dialog terkait iklan
    "yt-confirm-dialog-renderer:has(yt-formatted-string.yt-confirm-dialog-renderer)",
    "#mealbar-promo-renderer",
    // --- Mobile web (m.youtube.com) — elemen ytm-* ---
    "ytm-companion-slot-renderer",
    "ytm-companion-slot",
    "ytm-promoted-sparkles-web-renderer",
    "ytm-promoted-video-renderer",
    "ytm-compact-promoted-video-renderer",
    "ytm-display-ad-renderer",
    "ytm-ad-slot-renderer",
    "ytm-companion-ad-renderer",
    "ytm-statement-banner-renderer",
    "ytm-brand-video-shelf-renderer",
    "ytm-brand-video-singleton-renderer",
    "ytm-rich-item-renderer:has(ytm-companion-slot-renderer)",
    "ytm-rich-item-renderer:has(ytm-companion-slot)",
    "ytm-rich-item-renderer:has(ytm-promoted-video-renderer)",
    "ytm-rich-item-renderer:has(ytm-ad-slot-renderer)",
    "ytm-item-section-renderer:has(ytm-statement-banner-renderer)",
    // Overlay & kontrol iklan di pemutar
    ".ytp-ad-player-overlay",
    ".ytp-ad-player-overlay-layout",
    ".ytp-ad-image-overlay",
    ".ytp-ad-text-overlay",
    ".ytp-ad-overlay-container",
    ".ytp-ad-overlay-slot",
    ".ytp-ad-survey",
    ".ytp-ad-survey-questions",
    ".ytp-ad-progress-list",
    ".ytp-paid-content-overlay",
    ".ytp-ad-message-container",
    ".ytp-ad-info-dialog-container",
    ".ytp-ad-skip-button-modern-container",
    "#ad-preview"
  ];
  var PROTECTED_SELECTORS = [
    "ytd-watch-flexy",
    "ytd-app",
    "body",
    "html"
  ];

  // src/core/adblocker.ts
  var AD_ARRAY_KEYS = ["adPlacements", "playerAds", "adSlots"];
  var AD_DELETE_KEYS = [
    "adBreakHeartbeatParams",
    "adParams",
    "playerAdParams",
    "adSafetyReason",
    "importantForAds"
  ];
  function scrubJson(root) {
    let removed = 0;
    const stack = [root];
    let guard = 0;
    while (stack.length && guard++ < 5e5) {
      const node = stack.pop();
      if (!node || typeof node !== "object") continue;
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) stack.push(node[i]);
        continue;
      }
      const obj = node;
      for (const key of Object.keys(obj)) {
        if (AD_ARRAY_KEYS.includes(key)) {
          const value2 = obj[key];
          if (Array.isArray(value2)) {
            if (key !== "playerAds" && value2.length > 0) removed += value2.length;
            obj[key] = [];
          }
          continue;
        }
        if (AD_DELETE_KEYS.includes(key)) {
          delete obj[key];
          continue;
        }
        const value = obj[key];
        if (value && typeof value === "object") stack.push(value);
      }
    }
    return removed;
  }
  function looksLikeAdJson(text) {
    return text.includes("adPlacements") || text.includes("playerAds") || text.includes("adSlots") || text.includes("adBreakHeartbeatParams");
  }
  function createAdblockEngine(opts) {
    let installed = false;
    const origFetch = window.fetch;
    const origXhrOpen = XMLHttpRequest.prototype.open;
    const origXhrSend = XMLHttpRequest.prototype.send;
    const origJsonParse = JSON.parse;
    const origBeacon = typeof navigator.sendBeacon === "function" ? navigator.sendBeacon.bind(navigator) : void 0;
    const nativeToString = Function.prototype.toString;
    const xhrUrl = /* @__PURE__ */ new WeakMap();
    const xhrDone = /* @__PURE__ */ new WeakSet();
    function disguise(wrapper, original, name, length) {
      if (!opts.isStealth()) return wrapper;
      try {
        Object.defineProperty(wrapper, "name", { value: name, configurable: true });
        Object.defineProperty(wrapper, "length", { value: length, configurable: true });
        Object.defineProperty(wrapper, "toString", {
          value: function toString() {
            return Reflect.apply(nativeToString, original, []);
          },
          configurable: true,
          writable: true
        });
      } catch {
      }
      return wrapper;
    }
    function scrubObject(data, mandatory = false) {
      try {
        const n = scrubJson(data);
        if (n > 0 || mandatory) opts.onBlocked(n);
        return n;
      } catch {
        return 0;
      }
    }
    async function scrubFetchResponse(res) {
      try {
        if (!res || !res.body) return res;
        const ct = (res.headers.get("content-type") || "").toLowerCase();
        if (!ct.includes("json")) return res;
        const text = await res.clone().text();
        if (!looksLikeAdJson(text)) return res;
        const data = JSON.parse(text);
        const removed = scrubJson(data);
        if (removed <= 0 && !looksLikeAdJson(text)) return res;
        opts.onBlocked(removed);
        const headers = new Headers(res.headers);
        headers.delete("content-length");
        return new Response(JSON.stringify(data), {
          status: res.status,
          statusText: res.statusText,
          headers
        });
      } catch {
        return res;
      }
    }
    const wrappedFetch = function(input, init) {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input && input.url || "";
      if (opts.isActive() && isAdUrl(url)) {
        opts.onBlocked(1);
        return Promise.resolve(new Response(null, { status: 204, statusText: "No Content" }));
      }
      if (opts.isPrivacyActive?.() && isPrivacyUrl(url)) {
        return Promise.resolve(new Response(null, { status: 204, statusText: "No Content" }));
      }
      const result = origFetch.apply(window, [input, init]);
      if (!opts.isActive() || !isPlayerEndpoint(url)) return result;
      return result.then((res) => scrubFetchResponse(res));
    };
    function handleXhrDone(xhr) {
      if (xhr.readyState !== 4 || xhrDone.has(xhr) || !opts.isActive()) return;
      xhrDone.add(xhr);
      try {
        const rt = xhr.responseType;
        if (rt === "json") {
          const data = xhr.response;
          if (data && typeof data === "object") scrubObject(data, true);
          return;
        }
        if (rt === "" || rt === "text") {
          const text = xhr.responseText;
          if (!text) return;
          const first = text.trimStart().charAt(0);
          if (first !== "{" && first !== "[") return;
          if (!looksLikeAdJson(text)) return;
          const data = origJsonParse(text);
          const removed = scrubJson(data);
          if (removed <= 0) return;
          opts.onBlocked(removed);
          const patched = JSON.stringify(data);
          Object.defineProperty(xhr, "responseText", {
            get: () => patched,
            configurable: true
          });
          Object.defineProperty(xhr, "response", {
            get: () => patched,
            configurable: true
          });
        }
      } catch {
      }
    }
    const wrappedOpen = function(method, url, ...rest) {
      try {
        xhrUrl.set(this, typeof url === "string" ? url : String(url));
      } catch {
      }
      return origXhrOpen.apply(this, [method, url, ...rest]);
    };
    const wrappedSend = function(...args) {
      const url = xhrUrl.get(this) || "";
      if (opts.isActive() && isAdUrl(url)) {
        opts.onBlocked(1);
        try {
          this.abort();
        } catch {
        }
        setTimeout(() => {
          try {
            this.dispatchEvent(new ProgressEvent("error"));
            this.dispatchEvent(new ProgressEvent("loadend"));
          } catch {
          }
        }, 0);
        return;
      }
      if (opts.isPrivacyActive?.() && isPrivacyUrl(url)) {
        try {
          this.abort();
        } catch {
        }
        setTimeout(() => {
          try {
            this.dispatchEvent(new ProgressEvent("error"));
            this.dispatchEvent(new ProgressEvent("loadend"));
          } catch {
          }
        }, 0);
        return;
      }
      if (opts.isActive() && isPlayerEndpoint(url)) {
        try {
          this.addEventListener("readystatechange", () => handleXhrDone(this));
        } catch {
        }
      }
      return origXhrSend.apply(this, args);
    };
    const wrappedBeacon = origBeacon ? function(url, data) {
      const s = typeof url === "string" ? url : url.href;
      if (opts.isActive() && isAdUrl(s)) {
        opts.onBlocked(1);
        return true;
      }
      if (opts.isPrivacyActive?.() && isPrivacyUrl(s)) return true;
      return origBeacon(url, data);
    } : void 0;
    const wrappedJsonParse = function(text, reviver) {
      const result = origJsonParse(text, reviver);
      if (opts.isActive() && typeof text === "string" && looksLikeAdJson(text)) {
        if (result && typeof result === "object") scrubObject(result);
      }
      return result;
    };
    let disguised = null;
    function buildDisguised() {
      disguised = {
        fetch: disguise(wrappedFetch, origFetch, "fetch", 1),
        open: disguise(wrappedOpen, origXhrOpen, "open", 2),
        send: disguise(wrappedSend, origXhrSend, "send", 1),
        beacon: wrappedBeacon ? disguise(wrappedBeacon, origBeacon, "sendBeacon", 1) : void 0,
        jsonParse: disguise(wrappedJsonParse, origJsonParse, "parse", 2)
      };
    }
    function applyPatches() {
      if (installed) return;
      installed = true;
      try {
        window.fetch = disguised.fetch;
      } catch {
      }
      try {
        XMLHttpRequest.prototype.open = disguised.open;
        XMLHttpRequest.prototype.send = disguised.send;
      } catch {
      }
      if (disguised.beacon) {
        try {
          navigator.sendBeacon = disguised.beacon;
        } catch {
        }
      }
      try {
        JSON.parse = disguised.jsonParse;
      } catch {
      }
    }
    function uninstall() {
      if (!installed) return;
      installed = false;
      try {
        window.fetch = origFetch;
      } catch {
      }
      try {
        XMLHttpRequest.prototype.open = origXhrOpen;
        XMLHttpRequest.prototype.send = origXhrSend;
      } catch {
      }
      if (origBeacon) {
        try {
          navigator.sendBeacon = origBeacon;
        } catch {
        }
      }
      try {
        JSON.parse = origJsonParse;
      } catch {
      }
    }
    let lastStealth = null;
    function install() {
      const s = opts.isStealth();
      if (installed && lastStealth === s) return;
      if (installed) uninstall();
      lastStealth = s;
      buildDisguised();
      applyPatches();
    }
    return {
      install,
      uninstall,
      isInstalled: () => installed
    };
  }

  // src/core/globals.ts
  function guardGlobalAds(prop, isActive, onRemoved, transform) {
    const w = window;
    try {
      let value = w[prop];
      if (value && isActive() && typeof value === "object") {
        try {
          const r = scrubJson(value);
          if (r > 0) onRemoved(r);
        } catch {
        }
      }
      const desc = Object.getOwnPropertyDescriptor(window, prop);
      if (desc && !desc.configurable) return;
      Object.defineProperty(window, prop, {
        configurable: true,
        enumerable: true,
        get() {
          return value;
        },
        set(next) {
          if (isActive() && next && typeof next === "object") {
            try {
              const r = scrubJson(next);
              if (r > 0) onRemoved(r);
            } catch {
            }
            if (transform) {
              try {
                next = transform(next);
              } catch {
              }
            }
          }
          value = next;
        }
      });
    } catch {
    }
  }

  // src/core/age-unlock.ts
  function readYtConfig() {
    const out = { key: null, clientVersion: "2.20241201.00.00", visitorData: null, loggedIn: false };
    try {
      const ytcfg = window.ytcfg;
      if (ytcfg && typeof ytcfg.get === "function") {
        const key = ytcfg.get("INNERTUBE_API_KEY");
        out.key = typeof key === "string" && key ? key : null;
        const ver = ytcfg.get("INNERTUBE_CLIENT_VERSION");
        if (typeof ver === "string" && ver) out.clientVersion = ver;
        const vd = ytcfg.get("VISITOR_DATA");
        out.visitorData = typeof vd === "string" && vd ? vd : null;
        out.loggedIn = Boolean(ytcfg.get("LOGGED_IN")) || Boolean(ytcfg.get("DELEGATED_SESSION_ID"));
      }
    } catch {
    }
    return out;
  }
  function hasStreams(r) {
    if (!r || typeof r !== "object") return false;
    const sd = r.streamingData;
    if (!sd) return false;
    return (sd.formats || []).length + (sd.adaptiveFormats || []).length > 0;
  }
  function needsAgeGate(r) {
    if (!r || typeof r !== "object") return false;
    const ps = r.playabilityStatus;
    if (!ps) return false;
    const status = String(ps.status || "");
    const reason = String(ps.reason || "").toLowerCase();
    if (status === "AGE_CHECK_REQUIRED" || status === "AGE_VERIFICATION_REQUIRED") return true;
    if (status === "LOGIN_REQUIRED" && (reason.includes("age") || reason.includes("usia") || reason.includes("confirm your") || reason.includes("verif") || reason.includes("sign in to confirm"))) return true;
    const errText = ps.errorScreen?.playerErrorMessageRenderer;
    const text = `${errText?.reason?.simpleText || ""} ${errText?.subtitle?.simpleText || ""}`.toLowerCase();
    if (status === "UNPLAYABLE" && (text.includes("age") || text.includes("usia") || text.includes("inappropriate"))) return true;
    return false;
  }
  function videoIdFrom(r) {
    if (!r || typeof r !== "object") return null;
    const vd = r.videoDetails;
    if (vd && typeof vd.videoId === "string" && /^[\w-]{11}$/.test(vd.videoId)) return vd.videoId;
    try {
      const m = /[?&]v=([\w-]{11})/.exec(location.search);
      if (m) return m[1];
      const s = /\/shorts\/([\w-]{11})/.exec(location.pathname);
      if (s) return s[1];
      const e = /\/embed\/([\w-]{11})/.exec(location.pathname);
      if (e) return e[1];
    } catch {
    }
    return null;
  }
  function createAgeUnlockEngine(opts) {
    const nativeFetch = window.fetch.bind(window);
    const inflight = /* @__PURE__ */ new Set();
    const failed = /* @__PURE__ */ new Map();
    const FAIL_COOLDOWN_MS = 3e4;
    function baseClient(cfg, override) {
      const client = {
        hl: "en",
        gl: "US",
        clientVersion: override.clientVersion ?? cfg.clientVersion,
        ...override
      };
      if (cfg.visitorData && !("visitorData" in override)) client.visitorData = cfg.visitorData;
      return client;
    }
    const STRATEGIES = [
      {
        name: "WEB + contentCheckOk/racyCheckOk",
        useAuth: false,
        build: (videoId, cfg) => ({
          context: { client: baseClient(cfg, { clientName: "WEB" }) },
          videoId,
          contentCheckOk: true,
          racyCheckOk: true
        })
      },
      {
        name: "WEB_EMBEDDED_PLAYER",
        useAuth: false,
        build: (videoId, cfg) => ({
          context: {
            client: baseClient(cfg, { clientName: "WEB_EMBEDDED_PLAYER", clientVersion: "1.20241201.00.00", clientScreen: "EMBED" }),
            thirdParty: { embedUrl: "https://www.youtube.com/" }
          },
          videoId,
          contentCheckOk: true,
          racyCheckOk: true
        })
      },
      {
        name: "TVHTML5_SIMPLY_EMBEDDED_PLAYER",
        useAuth: false,
        build: (videoId, cfg) => ({
          context: {
            client: baseClient(cfg, { clientName: "TVHTML5_SIMPLY_EMBEDDED_PLAYER", clientVersion: "2.0" }),
            thirdParty: { embedUrl: "https://www.youtube.com/" }
          },
          videoId,
          contentCheckOk: true,
          racyCheckOk: true
        })
      },
      {
        name: "WEB_CREATOR (login)",
        useAuth: true,
        build: (videoId, cfg) => ({
          context: { client: baseClient(cfg, { clientName: "WEB_CREATOR", clientVersion: "1.20240925.00.00" }) },
          videoId,
          contentCheckOk: true,
          racyCheckOk: true
        })
      },
      {
        name: "WEB racyCheckOk",
        useAuth: false,
        build: (videoId, cfg) => ({
          context: { client: baseClient(cfg, { clientName: "WEB" }) },
          videoId,
          racyCheckOk: true
        })
      }
    ];
    async function tryStrategy(s, videoId, cfg) {
      try {
        const url = `/youtubei/v1/player?key=${encodeURIComponent(cfg.key || "")}&prettyPrint=false`;
        const res = await nativeFetch(url, {
          method: "POST",
          credentials: s.useAuth && cfg.loggedIn ? "include" : "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(s.build(videoId, cfg))
        });
        if (!res.ok) return null;
        const json = await res.json();
        if (hasStreams(json)) return json;
        return null;
      } catch {
        return null;
      }
    }
    async function unlock(videoId) {
      if (!opts.isActive() || !videoId) return null;
      if (inflight.has(videoId)) return null;
      const lastFail = failed.get(videoId);
      if (lastFail && Date.now() - lastFail < FAIL_COOLDOWN_MS) return null;
      inflight.add(videoId);
      try {
        const cfg = readYtConfig();
        if (!cfg.key) return null;
        for (const s of STRATEGIES) {
          if (!opts.isActive()) return null;
          if (s.useAuth && !cfg.loggedIn) continue;
          const unlocked = await tryStrategy(s, videoId, cfg);
          if (unlocked) {
            try {
              const vd = unlocked.videoDetails || {};
              unlocked.videoDetails = { ...vd, videoId };
            } catch {
            }
            opts.onSuccess?.(videoId);
            return unlocked;
          }
        }
        failed.set(videoId, Date.now());
        return null;
      } finally {
        inflight.delete(videoId);
      }
    }
    return {
      needsAgeGate,
      unlock,
      async unlockFromPlayerResponse(playerResponse) {
        if (!opts.isActive() || !needsAgeGate(playerResponse)) return null;
        const vid = videoIdFrom(playerResponse);
        if (!vid) return null;
        return unlock(vid);
      }
    };
  }

  // src/core/age-integration.ts
  var AGE_WRAP_FLAG = "__byiAgeFetch";
  var AGE_CACHE_PREFIX = "byi_age_unlocked:";
  function createAgeIntegration(opts) {
    const engine = createAgeUnlockEngine({
      isActive: opts.isAgeActive,
      onSuccess: (videoId) => opts.onUnlocked(videoId)
    });
    function installAgeFetch() {
      try {
        const current = window.fetch;
        if (current && current[AGE_WRAP_FLAG]) return;
        const inner = window.fetch.bind(window);
        const wrapped = async function ageGatedFetch(input, init) {
          const url = typeof input === "string" ? input : input instanceof URL ? input.href : input && input.url || "";
          const res = await inner(input, init);
          if (!opts.isAgeActive() || !isPlayerEndpoint(url)) return res;
          try {
            const text = await res.clone().text();
            if (!text.includes("playabilityStatus")) return res;
            const json = JSON.parse(text);
            if (!needsAgeGate(json)) return res;
            const unlocked = await engine.unlockFromPlayerResponse(json);
            if (!unlocked) return res;
            if (opts.shouldScrub?.()) {
              try {
                scrubJson(unlocked);
              } catch {
              }
            }
            const headers = new Headers(res.headers);
            headers.delete("content-length");
            return new Response(JSON.stringify(unlocked), { status: 200, statusText: "OK", headers });
          } catch {
            return res;
          }
        };
        wrapped[AGE_WRAP_FLAG] = true;
        if (opts.isStealth()) {
          try {
            Object.defineProperty(wrapped, "name", { value: "fetch", configurable: true });
            Object.defineProperty(wrapped, "length", { value: 1, configurable: true });
            Object.defineProperty(wrapped, "toString", {
              value: function toString() {
                return "function fetch() { [native code] }";
              },
              configurable: true
            });
          } catch {
          }
        }
        window.fetch = wrapped;
      } catch {
      }
    }
    function transformPlayerResponseFromCache(value) {
      try {
        if (!opts.isAgeActive()) return value;
        const vd = value?.videoDetails;
        const vid = vd && typeof vd.videoId === "string" ? vd.videoId : "";
        if (!vid) return value;
        const cached = sessionStorage.getItem(AGE_CACHE_PREFIX + vid);
        if (!cached) return value;
        sessionStorage.removeItem(AGE_CACHE_PREFIX + vid);
        const unlocked = JSON.parse(cached);
        if (opts.shouldScrub?.()) {
          try {
            scrubJson(unlocked);
          } catch {
          }
        }
        opts.onUnlocked(vid);
        return unlocked;
      } catch {
        return value;
      }
    }
    let inlineHandled = "";
    let inlineInFlight = false;
    async function handleInlineGate() {
      try {
        if (!opts.isAgeActive() || inlineInFlight) return;
        const pr = window.ytInitialPlayerResponse;
        if (!pr || !needsAgeGate(pr)) return;
        const vd = pr.videoDetails;
        const vid = vd && typeof vd.videoId === "string" ? vd.videoId : "";
        if (!vid || vid === inlineHandled) return;
        inlineHandled = vid;
        inlineInFlight = true;
        const unlocked = await engine.unlock(vid);
        inlineInFlight = false;
        if (!unlocked) return;
        try {
          sessionStorage.setItem(AGE_CACHE_PREFIX + vid, JSON.stringify(unlocked));
        } catch {
          return;
        }
        location.reload();
      } catch {
        inlineInFlight = false;
      }
    }
    function installInlineAgeGate() {
      const check = () => void handleInlineGate();
      const schedule = () => {
        window.setTimeout(check, 120);
        window.setTimeout(check, 900);
      };
      const desc = Object.getOwnPropertyDescriptor(window, "ytInitialPlayerResponse");
      if (desc && desc.set && desc.get) {
        try {
          const origSet = desc.set;
          const origGet = desc.get;
          Object.defineProperty(window, "ytInitialPlayerResponse", {
            configurable: true,
            enumerable: true,
            get: origGet,
            set(next) {
              origSet.call(window, next);
              schedule();
            }
          });
        } catch {
        }
      }
      document.addEventListener("yt-navigate-finish", schedule);
      document.addEventListener("yt-page-data-updated", schedule);
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", schedule);
      } else {
        schedule();
      }
    }
    return {
      engine,
      installAgeFetch,
      transformPlayerResponseFromCache,
      installInlineAgeGate
    };
  }

  // src/core/player.ts
  var FAST_RATE = 16;
  var SKIP_SELECTORS = [
    ".ytp-ad-skip-button-modern",
    ".ytp-ad-skip-button",
    ".ytp-skip-ad-button",
    "button.ytp-skip-ad-button",
    ".ytp-ad-skip-button-container button",
    ".ytp-ad-skip-button-slot button"
  ];
  var CLOSE_SELECTORS = [
    ".ytp-ad-overlay-close-button",
    ".ytp-ad-overlay-close-container",
    ".ytp-ad-overlay-slot .ytp-ad-overlay-close-button"
  ];
  function createPlayerEngine(opts) {
    const locked = /* @__PURE__ */ new WeakMap();
    const lockedEls = /* @__PURE__ */ new Set();
    const clickedOverlays = /* @__PURE__ */ new WeakSet();
    let timer;
    function findVideo() {
      const list = /* @__PURE__ */ new Set();
      document.querySelectorAll("video.html5-main-video, video.video-stream, .html5-video-player video").forEach((v) => list.add(v));
      return [...list];
    }
    function isAdShowing(v) {
      const player = v.closest(".html5-video-player");
      if (!player) return false;
      if (player.classList.contains("ad-showing") || player.classList.contains("ad-interrupting")) {
        return true;
      }
      const overlay = player.querySelector(".ytp-ad-player-overlay-layout, .ytp-ad-player-overlay");
      if (overlay) {
        const style = overlay.style;
        if (style.display !== "none") return true;
      }
      return false;
    }
    function firstVisible(selectors) {
      for (const sel of selectors) {
        let els;
        try {
          els = document.querySelectorAll(sel);
        } catch {
          continue;
        }
        for (const el of els) {
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 || rect.height > 0) return el;
        }
      }
      return null;
    }
    function lockVideo(v) {
      let lock = locked.get(v);
      if (!lock) {
        lock = {
          rate: v.playbackRate || 1,
          muted: v.muted,
          volume: v.volume,
          adDuration: Number.isFinite(v.duration) ? v.duration : 0,
          startedAt: Date.now()
        };
        locked.set(v, lock);
        lockedEls.add(v);
      }
      if (Number.isFinite(v.duration) && v.duration > 0) lock.adDuration = v.duration;
      try {
        if (v.playbackRate !== FAST_RATE) v.playbackRate = FAST_RATE;
      } catch {
      }
      try {
        if (!v.muted) v.muted = true;
      } catch {
      }
      try {
        if (v.volume !== 0) v.volume = 0;
      } catch {
      }
      if (v.paused && !v.ended) {
        try {
          void v.play().catch(() => void 0);
        } catch {
        }
      }
      const skip = firstVisible(SKIP_SELECTORS);
      if (skip) {
        try {
          skip.click();
        } catch {
        }
      }
    }
    function unlockVideo(v, report) {
      const lock = locked.get(v);
      if (!lock) return;
      locked.delete(v);
      lockedEls.delete(v);
      try {
        v.muted = lock.muted;
        v.volume = lock.volume;
        v.playbackRate = lock.rate || 1;
      } catch {
      }
      if (report) {
        const watched = Date.now() - lock.startedAt;
        const saved = lock.adDuration > 0 ? Math.max(1e3, lock.adDuration * 1e3 - watched) : Math.max(1e3, 15e3 - watched);
        opts.onAdSkipped(saved);
      }
    }
    function tick() {
      const active = opts.isActive();
      for (const v of findVideo()) {
        if (active && isAdShowing(v)) {
          lockVideo(v);
        } else if (locked.has(v)) {
          unlockVideo(v, active);
        }
      }
      if (active) {
        const closeBtn = firstVisible(CLOSE_SELECTORS);
        if (closeBtn && !clickedOverlays.has(closeBtn)) {
          clickedOverlays.add(closeBtn);
          try {
            closeBtn.click();
            opts.onOverlayClosed();
          } catch {
          }
        }
      }
    }
    function restoreAll() {
      for (const v of [...lockedEls]) unlockVideo(v, false);
    }
    let playerObserver = null;
    let observedPlayer = null;
    function observePlayer() {
      try {
        const player = document.querySelector(".html5-video-player");
        if (!player || player === observedPlayer) return;
        playerObserver?.disconnect();
        observedPlayer = player;
        playerObserver = new MutationObserver(() => tick());
        playerObserver.observe(player, { attributes: true, attributeFilter: ["class"] });
      } catch {
      }
    }
    function start() {
      if (timer !== void 0) return;
      timer = window.setInterval(tick, 150);
      document.addEventListener("yt-navigate-finish", tick);
      document.addEventListener("yt-page-data-updated", tick);
      observePlayer();
      const reObserve = window.setInterval(observePlayer, 3e3);
      timerExtra = reObserve;
    }
    let timerExtra;
    function stop() {
      if (timer !== void 0) {
        clearInterval(timer);
        timer = void 0;
      }
      if (timerExtra !== void 0) {
        clearInterval(timerExtra);
        timerExtra = void 0;
      }
      playerObserver?.disconnect();
      playerObserver = null;
      observedPlayer = null;
      document.removeEventListener("yt-navigate-finish", tick);
      document.removeEventListener("yt-page-data-updated", tick);
      restoreAll();
    }
    return { start, stop, tick, restoreAll };
  }

  // src/shared/utils.ts
  function classText(el) {
    const c = el.className;
    return typeof c === "string" ? c : c && c.baseVal || "";
  }
  function idClass(el) {
    return ((el.id || "") + " " + classText(el)).toLowerCase();
  }
  function isAdBadge(el) {
    const t = idClass(el);
    return t.includes("badge-renderer") && (t.includes("ad") || t.includes("sponsor") || t.includes("promo"));
  }
  function isSponsoredText(text) {
    const s = text.trim().toLowerCase();
    if (!s || s.length > 40) return false;
    return s === "iklan" || s === "bersponsor" || s === "dispnsori" || s === "sponsored" || s === "promoted" || s === "gesponsert" || s === "patrocinado" || s === "sponsoris\xE9" || s === "sponsorlu" || s === "\u043F\u0440\u043E\u043C\u043E" || s === "\u0440\u0435\u043A\u043B\u0430\u043C\u0430" || s === "\u8D5E\u52A9\u5546\u5E7F\u544A" || s === "\u5E7F\u544A" || s === "\u8D0A\u52A9\u5546\u5EE3\u544A";
  }
  function isYouTubeHost(hostname) {
    const raw = hostname ?? (typeof location !== "undefined" ? location.hostname : "");
    const h = (raw || "").toLowerCase();
    return h === "youtube.com" || h.endsWith(".youtube.com") || h === "youtube-nocookie.com" || h.endsWith(".youtube-nocookie.com") || h === "youtu.be";
  }

  // src/core/dom.ts
  function isProtected(el) {
    if (el === document.body || el === document.documentElement) return true;
    return PROTECTED_SELECTORS.some((sel) => {
      try {
        return el.matches(sel);
      } catch {
        return false;
      }
    });
  }
  function remove(el) {
    if (!el || !el.isConnected) return false;
    if (el === document.body || el === document.documentElement) return false;
    try {
      el.remove();
      return true;
    } catch {
      return false;
    }
  }
  var SPONSORED_CARD_SELECTOR = [
    // Desktop
    "ytd-rich-item-renderer",
    "ytd-video-renderer",
    "ytd-grid-video-renderer",
    "ytd-reel-item-renderer",
    "ytd-compact-video-renderer",
    "ytd-rich-section-renderer",
    // Mobile web (m.youtube.com)
    "ytm-video-with-context-renderer",
    "ytm-compact-video-renderer",
    "ytm-video-renderer",
    "ytm-rich-item-renderer",
    "ytm-rich-section-renderer",
    "ytm-item-section-renderer",
    "ytm-reel-item-renderer",
    "ytm-reel-video-renderer"
  ].join(", ");
  function sweepSponsoredCards() {
    let removed = 0;
    document.querySelectorAll("ytd-badge-supported-renderer, badge-shape, ytm-badge-supported-renderer, .badge").forEach((badge) => {
      const text = badge.textContent || "";
      if (!isAdBadge(badge) && !isSponsoredText(text)) return;
      const card = badge.closest(SPONSORED_CARD_SELECTOR);
      if (card && !isProtected(card)) {
        if (remove(card)) removed++;
      } else if (remove(badge)) {
        removed++;
      }
    });
    document.querySelectorAll("span.ytd-video-meta-block, #metadata-line span, .inline-metadata-item, ytm-video-description-header-renderer, .details .metadata").forEach((meta) => {
      if (isSponsoredText(meta.textContent || "")) {
        const card = meta.closest(SPONSORED_CARD_SELECTOR);
        if (card && !isProtected(card)) {
          if (remove(card)) removed++;
        }
      }
    });
    const isMobilePage = isMobileWeb();
    if (isMobilePage) {
      document.querySelectorAll("ytm-badge-and-byline-renderer, .ytm-badge-and-byline, span.yt-core-attributed-string, span, div").forEach((el) => {
        if (el.childElementCount > 2) return;
        const t = (el.textContent || "").trim();
        if (!isSponsoredText(t)) return;
        const card = el.closest(SPONSORED_CARD_SELECTOR) || el.closest("ytm-mealbar-promo-renderer, ytm-companion-slot-renderer");
        if (card && !isProtected(card)) {
          if (remove(card)) removed++;
        }
      });
      document.querySelectorAll("ytm-video-with-context-renderer, ytm-rich-item-renderer, ytm-item-section-renderer").forEach((card) => {
        const txt = (card.textContent || "").toLowerCase();
        const hasCta = /pelajari|learn more|install|pasang/.test(txt);
        const hasSponsor = /bersponsor|sponsored|dispnsori|iklan|dipromosikan|promoted/.test(txt);
        if (hasCta && hasSponsor && !card.querySelector("video")) {
          if (!isProtected(card) && remove(card)) removed++;
        }
      });
    }
    return removed;
  }
  function isMobileWeb() {
    try {
      if (location.hostname.startsWith("m.")) return true;
      return !!document.querySelector("ytm-app, ytm-mobile-topbar-renderer, ytm-header-bar");
    } catch {
      return false;
    }
  }
  function sweepAds() {
    let removed = 0;
    for (const sel of AD_SELECTORS) {
      let els;
      try {
        els = document.querySelectorAll(sel);
      } catch {
        continue;
      }
      for (const el of els) {
        if (sel === "#player-ads" && el.querySelector("video")) continue;
        if (remove(el)) removed++;
      }
    }
    removed += sweepSponsoredCards();
    document.querySelectorAll('[is-ad], [ad-type], [data-ad], [data-ad-slot], [class*="ad-slot"], [id^="ad-slot"]').forEach((el) => {
      if (isProtected(el)) return;
      const tag = el.tagName.toLowerCase();
      if (tag === "ytd-app" || tag === "ytd-watch-flexy" || tag === "ytd-page-manager") return;
      if (el.closest("#player, .html5-video-player") && tag === "video") return;
      if (remove(el)) removed++;
    });
    document.querySelectorAll("ytd-popup-container tp-yt-paper-dialog, yt-confirm-dialog-renderer, ytd-enforcement-message-view-model").forEach((dialog) => {
      const text = (dialog.textContent || "").toLowerCase();
      const isAdblockWarning = text.includes("ad blocker") || text.includes("adblock") || text.includes("pemblokir iklan") || text.includes("blokir iklan") || text.includes("tidak diizinkan memutar");
      if (!isAdblockWarning) return;
      const cancel = dialog.querySelector(
        '#cancel-button, .cancel-button, tp-yt-paper-button[dialog-dismiss], button[aria-label="Cancel"], button[aria-label="Batal"]'
      );
      if (cancel) {
        cancel.click();
      } else if (remove(dialog)) {
        removed++;
      }
    });
    return removed;
  }
  function createDomCleaner(opts) {
    let observer = null;
    let timer;
    let scheduled = false;
    let running = false;
    function safeSweep() {
      if (!opts.isActive()) return;
      try {
        const n = sweepAds();
        if (n > 0) opts.onRemoved(n);
      } catch {
      }
    }
    function schedule() {
      if (scheduled) return;
      scheduled = true;
      window.setTimeout(() => {
        scheduled = false;
        safeSweep();
      }, 60);
    }
    function onMutations(mutations) {
      if (!running || !opts.isActive()) return;
      for (const m of mutations) {
        if (m.addedNodes && m.addedNodes.length > 0) {
          schedule();
          return;
        }
      }
    }
    function start() {
      if (running) return;
      const root = document.documentElement || document.body;
      if (!root) {
        document.addEventListener("DOMContentLoaded", start, { once: true });
        return;
      }
      running = true;
      observer = new MutationObserver(onMutations);
      observer.observe(root, { childList: true, subtree: true });
      timer = window.setInterval(safeSweep, 2e3);
      document.addEventListener("yt-navigate-finish", schedule);
      document.addEventListener("yt-page-data-updated", schedule);
      safeSweep();
    }
    function stop() {
      running = false;
      observer?.disconnect();
      observer = null;
      if (timer !== void 0) {
        clearInterval(timer);
        timer = void 0;
      }
      document.removeEventListener("yt-navigate-finish", schedule);
      document.removeEventListener("yt-page-data-updated", schedule);
    }
    return {
      start,
      stop,
      sweep: () => {
        try {
          return sweepAds();
        } catch {
          return 0;
        }
      }
    };
  }

  // src/shared/types.ts
  var DEFAULT_SETTINGS = {
    enabled: true,
    network: true,
    api: true,
    autoSkip: true,
    dom: true,
    stealth: true,
    inlineButton: true,
    privacy: true,
    ageUnlock: true,
    universal: true
  };
  var KAPSUL_KEY = "byi_kapsul_hidden_v1";
  var EMPTY_STATS = { blocked: 0, savedMs: 0 };

  // src/core/ui-button.ts
  var HOST_ID = "byi-power-host";
  var FOLD_KEY = "byi_btn_folded";
  var POS_KEY = "byi_btn_pos";
  var LOCK_KEY = "byi_btn_locked";
  var EDGE_W = 28;
  var DRAG_THRESHOLD = 6;
  var CSS = `
:host { all: initial; }
.wrap {
  position: fixed;
  left: 0;
  bottom: 90px;
  z-index: 2147483646;
  display: flex;
  align-items: center;
  font-family: "Roboto", "Segoe UI", system-ui, sans-serif;
  user-select: none;
  -webkit-user-select: none;
  transform: translateX(0);
  transition: transform .28s cubic-bezier(.4, 0, .2, 1), left .28s cubic-bezier(.4, 0, .2, 1), top .28s cubic-bezier(.4, 0, .2, 1);
  will-change: transform;
}
/* Selip ke KIRI (default): bergeser ke kiri, 28 px terakhir (tab) tetap terlihat */
.wrap.collapsed { transform: translateX(calc(-100% + ${EDGE_W}px)); }
/* Selip ke KANAN (saat kapsul di paruh kanan layar): bergeser ke kanan, tab di tepi kanan */
.wrap.collapsed.right { transform: translateX(calc(100% - ${EDGE_W}px)); }
.wrap.collapsed .btn, .wrap.collapsed .fold, .wrap.collapsed .lock, .wrap.collapsed .reset { pointer-events: none; }
.wrap.dragging { transition: none; }

/* ---- Pil utama ---- */
.btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: 10px;
  padding: 9px 8px 9px 10px;
  border: none;
  border-radius: 999px;
  background: #0f0f0f;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: .2px;
  cursor: grab;
  touch-action: none;
  box-shadow: 0 6px 24px rgba(0,0,0,.45), 0 0 0 1px rgba(255,255,255,.08) inset;
  transition: transform .15s ease, box-shadow .2s ease, background .2s ease, opacity .2s ease;
}
.wrap.dragging .btn { cursor: grabbing; }
.wrap.locked .btn { cursor: pointer; touch-action: auto; }
.btn:hover { transform: translateY(-1px); }
.btn:active { transform: scale(.97); }
.ic {
  width: 30px; height: 30px;
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: 50%;
  background: #272727;
  transition: background .2s ease, color .2s ease;
  font-size: 16px;
  line-height: 1;
}
.txt { display: flex; flex-direction: column; line-height: 1.15; text-align: left; }
.txt small { font-weight: 500; font-size: 10.5px; color: #bbb; }
.dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: #777; margin-right: 4px;
  transition: background .2s ease, box-shadow .2s ease;
}
/* AKTIF */
.btn.on { background: linear-gradient(135deg, #0f0f0f 0%, #161616 100%); box-shadow: 0 6px 24px rgba(0,0,0,.5), 0 0 0 1px rgba(255,0,0,.55), 0 0 18px rgba(255,0,0,.25); }
.btn.on .ic { background: #ff0000; color: #fff; }
.btn.on .dot { background: #2ecc71; box-shadow: 0 0 8px #2ecc71; }
/* NONAKTIF */
.btn.off { opacity: .92; }
.btn.off .ic { background: #3a3a3a; color: #999; }
.btn.off .txt { color: #cfcfcf; }
.btn.off .dot { background: #777; box-shadow: 0 0 0 2px rgba(119,119,119,.25); }

/* ---- Tombol mini: lipat \u2039 / kunci \u{1F512} / reset \u27F2 ---- */
.fold, .lock, .reset {
  width: 24px; height: 24px;
  margin-left: 6px;
  border: none;
  border-radius: 50%;
  background: rgba(15, 15, 15, .85);
  color: #ddd;
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  display: inline-flex; align-items: center; justify-content: center;
  cursor: pointer;
  box-shadow: 0 2px 10px rgba(0,0,0,.4), 0 0 0 1px rgba(255,255,255,.10) inset;
  transition: background .2s ease, color .2s ease, transform .15s ease;
}
.fold { font-size: 15px; }
.fold:hover { background: #ff0000; color: #fff; transform: translateX(-2px); }
.fold:active, .lock:active, .reset:active { transform: scale(.92); }
.lock:hover, .reset:hover { background: #2b2b2b; color: #fff; }
.lock[aria-pressed="true"] {
  background: rgba(255, 176, 32, .20);
  color: #ffb020;
  box-shadow: 0 2px 10px rgba(0,0,0,.4), 0 0 0 1px rgba(255, 176, 32, .55) inset;
}

/* ---- Tab tipis di tepi (saat menyelip) ---- */
.edge {
  width: ${EDGE_W}px; height: 54px;
  margin-left: 0;
  border: none;
  border-radius: 0 14px 14px 0;
  background: linear-gradient(135deg, #171717, #0d0d0d);
  color: #ff4b4b;
  font-size: 15px;
  display: inline-flex; align-items: center; justify-content: center;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(0,0,0,.5), 0 0 0 1px rgba(255,60,60,.45) inset;
  opacity: 0;
  pointer-events: none;
  transition: opacity .2s ease, background .2s ease;
}
.wrap.off .edge { color: #8a9099; box-shadow: 0 4px 16px rgba(0,0,0,.5), 0 0 0 1px rgba(255,255,255,.10) inset; }
.wrap.collapsed .edge { opacity: 1; pointer-events: auto; }
/* Saat selip ke KANAN: tab dipindah ke ujung kiri kapsul (yang terlihat di tepi kanan layar) */
.wrap.collapsed.right .edge { order: -1; border-radius: 14px 0 0 14px; }
.edge:hover { background: linear-gradient(135deg, #2a0808, #170404); }

/* Animasi denyut saat aktif */
@keyframes byiPulse { 0%,100% { box-shadow: 0 0 0 0 rgba(255,0,0,.35); } 50% { box-shadow: 0 0 0 7px rgba(255,0,0,0); } }
.btn.on .ic { animation: byiPulse 2.2s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .btn.on .ic { animation: none; }
  .wrap { transition: none; }
}
`;
  function createPowerButton(opts) {
    let host = null;
    let wrapEl = null;
    let btn = null;
    let foldBtn = null;
    let lockBtn = null;
    let resetBtn = null;
    let edgeBtn = null;
    let icEl = null;
    let labelEl = null;
    let subEl = null;
    let dotEl = null;
    let forced = false;
    let mounted = false;
    let refreshTimer;
    let manualCollapsed = false;
    try {
      manualCollapsed = localStorage.getItem(FOLD_KEY) === "1";
    } catch {
    }
    let hovering = false;
    let hoverTimer;
    let collapseSide = "left";
    function computeSide() {
      try {
        if (!wrapEl) return "left";
        const vw = window.innerWidth || 1024;
        const r = wrapEl.getBoundingClientRect();
        return r.left + r.width / 2 > vw / 2 ? "right" : "left";
      } catch {
        return "left";
      }
    }
    let pos = null;
    try {
      const raw = localStorage.getItem(POS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (typeof p.left === "number" && typeof p.top === "number" && Number.isFinite(p.left) && Number.isFinite(p.top)) {
          pos = { left: p.left, top: p.top };
        }
      }
    } catch {
    }
    let locked = false;
    try {
      locked = localStorage.getItem(LOCK_KEY) === "1";
    } catch {
    }
    let kapsulHidden = false;
    try {
      kapsulHidden = localStorage.getItem(KAPSUL_KEY) === "1";
    } catch {
    }
    let dragState = null;
    let dragging = false;
    let suppressClick = false;
    let suppressTimer;
    let lastCollapsed = null;
    function saveFolded() {
      try {
        localStorage.setItem(FOLD_KEY, manualCollapsed ? "1" : "0");
      } catch {
      }
    }
    function savePos() {
      try {
        if (pos) localStorage.setItem(POS_KEY, JSON.stringify(pos));
        else localStorage.removeItem(POS_KEY);
      } catch {
      }
    }
    function saveLocked() {
      try {
        localStorage.setItem(LOCK_KEY, locked ? "1" : "0");
      } catch {
      }
    }
    function clampPos(p) {
      const vw = window.innerWidth || 1024;
      const vh = window.innerHeight || 768;
      const rect = wrapEl ? wrapEl.getBoundingClientRect() : null;
      const w = Math.min(rect?.width || 270, vw - 8);
      const h = Math.min(rect?.height || 48, vh - 8);
      return {
        left: Math.min(Math.max(p.left, 0), Math.max(0, vw - w - 4)),
        top: Math.min(Math.max(p.top, 0), Math.max(0, vh - h - 4))
      };
    }
    function applyPos() {
      if (!wrapEl) return;
      wrapEl.style.right = "";
      if (pos) {
        pos = clampPos(pos);
        wrapEl.style.left = `${pos.left}px`;
        wrapEl.style.top = `${pos.top}px`;
        wrapEl.style.bottom = "auto";
      } else {
        wrapEl.style.left = "";
        wrapEl.style.top = "";
        wrapEl.style.bottom = "";
      }
    }
    function syncCollapsedPos(collapsed) {
      if (!wrapEl) return;
      if (!collapsed) {
        applyPos();
        return;
      }
      const top = pos ? clampPos({ left: 0, top: pos.top }).top : null;
      if (collapseSide === "right") {
        wrapEl.style.left = "auto";
        wrapEl.style.right = "0px";
      } else {
        wrapEl.style.right = "";
        wrapEl.style.left = "0px";
      }
      if (top !== null) {
        wrapEl.style.top = `${top}px`;
        wrapEl.style.bottom = "auto";
      } else {
        wrapEl.style.top = "";
        wrapEl.style.bottom = "";
      }
    }
    function isPlayerPlaying() {
      try {
        const v = document.querySelector(".html5-video-player video");
        return !!v && !v.paused && !v.ended && v.readyState >= 2;
      } catch {
        return false;
      }
    }
    function computeCollapsed() {
      if (dragging) return false;
      if (manualCollapsed) return true;
      if (hovering) return false;
      return isPlayerPlaying();
    }
    function releaseFocus() {
      try {
        btn?.blur();
        foldBtn?.blur();
        lockBtn?.blur();
        resetBtn?.blur();
        edgeBtn?.blur();
      } catch {
      }
    }
    function build() {
      host = document.createElement("div");
      host.id = HOST_ID;
      const shadow = host.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = CSS;
      shadow.appendChild(style);
      wrapEl = document.createElement("div");
      wrapEl.className = "wrap";
      btn = document.createElement("button");
      btn.id = "byi-power-btn";
      btn.type = "button";
      btn.className = "btn";
      icEl = document.createElement("span");
      icEl.className = "ic";
      const txt = document.createElement("span");
      txt.className = "txt";
      labelEl = document.createElement("span");
      labelEl.className = "lbl";
      subEl = document.createElement("small");
      txt.appendChild(labelEl);
      txt.appendChild(subEl);
      dotEl = document.createElement("span");
      dotEl.className = "dot";
      btn.appendChild(icEl);
      btn.appendChild(txt);
      btn.appendChild(dotEl);
      foldBtn = document.createElement("button");
      foldBtn.id = "byi-fold-btn";
      foldBtn.type = "button";
      foldBtn.className = "fold";
      foldBtn.textContent = "\u2039";
      foldBtn.title = "Sembunyikan tombol ke kiri (tidak mengganggu menonton)";
      foldBtn.setAttribute("aria-label", "Sembunyikan tombol ke kiri");
      lockBtn = document.createElement("button");
      lockBtn.id = "byi-lock-btn";
      lockBtn.type = "button";
      lockBtn.className = "lock";
      lockBtn.textContent = "\u{1F512}";
      lockBtn.setAttribute("aria-pressed", "false");
      resetBtn = document.createElement("button");
      resetBtn.id = "byi-reset-btn";
      resetBtn.type = "button";
      resetBtn.className = "reset";
      resetBtn.textContent = "\u27F2";
      resetBtn.title = "Kembalikan posisi ke kiri-bawah (default)";
      resetBtn.setAttribute("aria-label", "Kembalikan posisi ke kiri-bawah");
      edgeBtn = document.createElement("button");
      edgeBtn.id = "byi-edge-btn";
      edgeBtn.type = "button";
      edgeBtn.className = "edge";
      edgeBtn.textContent = "\u23FB";
      edgeBtn.title = "Tampilkan tombol Blokir Iklan YouTube";
      edgeBtn.setAttribute("aria-label", "Tampilkan tombol Blokir Iklan YouTube");
      wrapEl.appendChild(btn);
      wrapEl.appendChild(foldBtn);
      wrapEl.appendChild(lockBtn);
      wrapEl.appendChild(resetBtn);
      wrapEl.appendChild(edgeBtn);
      shadow.appendChild(wrapEl);
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        opts.onToggle(!opts.getEnabled());
        releaseFocus();
      });
      foldBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        manualCollapsed = true;
        hovering = false;
        saveFolded();
        releaseFocus();
        render();
      });
      lockBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        locked = !locked;
        saveLocked();
        releaseFocus();
        render();
      });
      resetBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        pos = null;
        savePos();
        applyPos();
        releaseFocus();
        render();
      });
      edgeBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        manualCollapsed = false;
        hovering = true;
        saveFolded();
        releaseFocus();
        render();
      });
      btn.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        if (e.pointerType === "mouse" && e.button !== 0) return;
        if (locked || !wrapEl) return;
        e.preventDefault();
        const r = wrapEl.getBoundingClientRect();
        dragState = {
          id: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          baseLeft: r.left,
          baseTop: r.top,
          moved: false
        };
        try {
          btn.setPointerCapture(e.pointerId);
        } catch {
        }
      });
      btn.addEventListener("pointermove", (e) => {
        if (!dragState || e.pointerId !== dragState.id || !wrapEl) return;
        e.stopPropagation();
        const dx = e.clientX - dragState.startX;
        const dy = e.clientY - dragState.startY;
        if (!dragState.moved) {
          if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
          dragState.moved = true;
          dragging = true;
          wrapEl.classList.add("dragging");
          wrapEl.classList.remove("collapsed");
        }
        pos = clampPos({ left: dragState.baseLeft + dx, top: dragState.baseTop + dy });
        applyPos();
      });
      const finishDrag = () => {
        dragging = false;
        if (wrapEl) wrapEl.classList.remove("dragging");
        suppressClick = true;
        if (suppressTimer !== void 0) clearTimeout(suppressTimer);
        suppressTimer = window.setTimeout(() => {
          suppressClick = false;
          suppressTimer = void 0;
        }, 350);
        savePos();
        render();
      };
      const endDrag = (e) => {
        if (!dragState || e.pointerId !== dragState.id || !wrapEl) return;
        e.stopPropagation();
        const wasMoved = dragState.moved;
        dragState = null;
        try {
          btn.releasePointerCapture(e.pointerId);
        } catch {
        }
        if (wasMoved) finishDrag();
      };
      btn.addEventListener("pointerup", endDrag);
      btn.addEventListener("pointercancel", endDrag);
      btn.addEventListener("lostpointercapture", () => {
        if (dragState && dragState.moved) {
          dragState = null;
          finishDrag();
        } else {
          dragState = null;
        }
      });
      btn.addEventListener("dragstart", (e) => e.preventDefault());
      btn.addEventListener("contextmenu", (e) => e.preventDefault());
      wrapEl.addEventListener("pointerenter", () => {
        hovering = true;
        if (hoverTimer !== void 0) {
          clearTimeout(hoverTimer);
          hoverTimer = void 0;
        }
        render();
      });
      wrapEl.addEventListener("pointerleave", () => {
        hovering = false;
        if (hoverTimer !== void 0) clearTimeout(hoverTimer);
        hoverTimer = window.setTimeout(() => {
          hoverTimer = void 0;
          render();
        }, 350);
      });
    }
    function render() {
      if (!btn || !icEl || !labelEl || !subEl || !dotEl || !host || !wrapEl || !edgeBtn || !foldBtn || !lockBtn || !resetBtn) return;
      const enabled = opts.getEnabled();
      const stats = opts.getStats();
      const settings = opts.getSettings();
      wrapEl.classList.toggle("on", enabled);
      wrapEl.classList.toggle("off", !enabled);
      wrapEl.classList.toggle("locked", locked);
      btn.classList.toggle("on", enabled);
      btn.classList.toggle("off", !enabled);
      icEl.textContent = enabled ? "\u23FB" : "\u2B58";
      labelEl.textContent = "Blokir Iklan YouTube";
      subEl.textContent = enabled ? `AKTIF \xB7 ${stats.blocked} iklan diblokir` : "NONAKTIF \xB7 klik untuk aktifkan";
      btn.setAttribute("aria-pressed", String(enabled));
      btn.title = enabled ? `AdBlock AKTIF \u2014 klik untuk mematikan \xB7 ${locked ? "posisi terkunci" : "seret untuk memindahkan"}` : `AdBlock NONAKTIF \u2014 klik untuk mengaktifkan \xB7 ${locked ? "posisi terkunci" : "seret untuk memindahkan"}`;
      lockBtn.textContent = locked ? "\u{1F512}" : "\u{1F513}";
      lockBtn.setAttribute("aria-pressed", String(locked));
      lockBtn.title = locked ? "Posisi TERKUNCI \u2014 klik untuk membuka kunci (bisa digeser lagi)" : "Kunci posisi tombol (agar tidak sengaja terseret)";
      lockBtn.setAttribute("aria-label", locked ? "Buka kunci posisi" : "Kunci posisi tombol");
      resetBtn.style.display = pos ? "" : "none";
      edgeBtn.title = enabled ? "Blokir Iklan YouTube: AKTIF \u2014 klik untuk menampilkan tombol" : "Blokir Iklan YouTube: NONAKTIF \u2014 klik untuk menampilkan tombol";
      const collapsed = computeCollapsed();
      if (!collapsed || lastCollapsed !== true) {
        collapseSide = computeSide();
      }
      lastCollapsed = collapsed;
      wrapEl.classList.toggle("collapsed", collapsed);
      wrapEl.classList.toggle("right", collapseSide === "right");
      foldBtn.textContent = collapseSide === "right" ? "\u203A" : "\u2039";
      foldBtn.title = collapseSide === "right" ? "Sembunyikan tombol ke KANAN (tidak mengganggu menonton)" : "Sembunyikan tombol ke KIRI (tidak mengganggu menonton)";
      foldBtn.setAttribute("aria-label", collapseSide === "right" ? "Sembunyikan tombol ke kanan" : "Sembunyikan tombol ke kiri");
      syncCollapsedPos(collapsed);
      const visible = (settings.inlineButton || forced) && !kapsulHidden;
      host.style.display = visible ? "" : "none";
    }
    const onResize = () => {
      if (!mounted) return;
      render();
    };
    function mount() {
      if (mounted) return;
      build();
      (document.body || document.documentElement).appendChild(host);
      mounted = true;
      applyPos();
      render();
      refreshTimer = window.setInterval(render, 1500);
      window.addEventListener("resize", onResize);
    }
    function unmount() {
      if (!mounted) return;
      if (refreshTimer !== void 0) {
        clearInterval(refreshTimer);
        refreshTimer = void 0;
      }
      if (hoverTimer !== void 0) {
        clearTimeout(hoverTimer);
        hoverTimer = void 0;
      }
      if (suppressTimer !== void 0) {
        clearTimeout(suppressTimer);
        suppressTimer = void 0;
      }
      window.removeEventListener("resize", onResize);
      host?.remove();
      host = null;
      btn = null;
      wrapEl = null;
      foldBtn = null;
      lockBtn = null;
      resetBtn = null;
      edgeBtn = null;
      mounted = false;
    }
    return {
      mount,
      unmount,
      update: () => render(),
      setVisible: (force) => {
        forced = force;
        render();
      },
      setKapsulHidden: (hidden) => {
        kapsulHidden = hidden;
        try {
          if (hidden) localStorage.setItem(KAPSUL_KEY, "1");
          else localStorage.removeItem(KAPSUL_KEY);
        } catch {
        }
        render();
      },
      isKapsulHidden: () => kapsulHidden
    };
  }

  // src/core/ad-selectors.ts
  var CURATED_SELECTORS = [
    // --- Google Ad Manager (GPT) & AdSense -------------------------------------
    "ins.adsbygoogle",
    ".adsbygoogle",
    'div[id^="google_ads_iframe"]',
    'div[id*="_ad_content"]',
    'iframe[id^="google_ads_iframe"]',
    'iframe[name^="google_ads_iframe"]',
    'iframe[src*="doubleclick.net"]',
    'iframe[src*="googlesyndication.com"]',
    'iframe[src*="googleadservices.com"]',
    'iframe[src*="amazon-adsystem.com"]',
    'iframe[id^="aswift_"]',
    'div[id^="div-gpt-ad"]',
    '[id^="gpt-passback"]',
    // --- ChatGPT / OpenAI ads (iklan di jawaban) --------------------------------
    '[data-testid="ad-placement"]',
    '[data-testid="ad-placement-container"]',
    '[data-testid="chatgpt-ad"]',
    '[data-testid="conversation-turn-ad"]',
    "[data-ad-placement]",
    ".ad-placement",
    ".chatgpt-ad",
    'aside[data-testid="ad-placement"]',
    // --- Taboola / Outbrain (widget rekomendasi berbayar) -----------------------
    ".trc_rbox_container",
    ".trc_related_container",
    '[id^="taboola-"]',
    ".taboola-container",
    ".OUTBRAIN",
    '[class*="outbrain-widget"]',
    ".ob-widget",
    'div[data-type="ad"]',
    // --- Criteo / MGID / ZergNet / Dable ---------------------------------------
    '[id^="criteo-"]',
    'div[class*="criteo"]',
    ".mgid-container",
    '[id^="M"][id$="ScriptRootC"]',
    ".zergnet",
    "#zergnet-widget",
    '[id^="dablewidget"]',
    ".dable-widget",
    // --- Adsterra / PopAds / popunder (industri iklan judi online) --------------
    ".popads",
    'iframe[src*="popads.net"]',
    'iframe[src*="popcash.net"]',
    'iframe[src*="propellerads"]',
    'iframe[src*="adsterra"]',
    'iframe[src*="onclkds.com"]',
    'iframe[src*="highperformanceformat.com"]',
    'iframe[src*="profitablegate"]',
    'iframe[src*="revenuecpmgate"]',
    'iframe[src*="clickadu.com"]',
    'iframe[src*="hilltopads.net"]',
    'iframe[src*="adcash.com"]',
    'iframe[src*="ad-maven.com"]',
    // --- Generic modern ad containers (framework-agnostik) ----------------------
    "[data-ad-slot]",
    "[data-ad-unit]",
    "[data-adunit]",
    "[data-google-query-id]",
    ".ad-slot",
    ".ad-unit",
    ".ad-wrapper",
    ".ad-container",
    ".ad-banner",
    ".ad-box",
    ".ad-block",
    ".ad-placeholder",
    ".ad-zone",
    ".ads-container",
    ".ads-wrapper",
    ".ads-box",
    ".ads-banner",
    ".advertisement",
    ".advertising",
    ".sponsored-content",
    ".sponsored-box",
    ".sponsored-post",
    ".sponsored-article",
    ".promoted-content",
    "#ad-container",
    "#ad-wrapper",
    "#ad-banner",
    "#ad-slot",
    "#ad-unit",
    "#ads-wrapper",
    "#ads-container",
    "#advert",
    "#advertisement",
    "#sponsored",
    "#sponsored-content",
    "aside.ad",
    "div.ad",
    "ins.ad",
    "iframe.ad",
    // --- Penanda bahasa Indonesia (iklan judi/slot online) ----------------------
    '[class*="iklan"]',
    '[id*="iklan"]',
    '[class*="iklan"] iframe',
    ".banner-iklan",
    ".iklan-container",
    ".iklan-banner"
  ];
  var GENERIC_PATTERN = {
    wrappers: [
      "ads",
      "ad",
      "advert",
      "adverts",
      "advertise",
      "advertising",
      "advertisement",
      "advertisements",
      "googleads",
      "gpt",
      "gads",
      "adserver",
      "adserv"
    ],
    core: [
      "adsbygoogle",
      "adsense",
      "adslot",
      "adsbox",
      "adsbar",
      "adsblock",
      "adsbanner",
      "adbox",
      "adbanner",
      "adbanner",
      "adunit",
      "adunits",
      "addslot",
      "advertbox",
      "advertbox",
      "adwrapper",
      "adcontainer",
      "adholder",
      "adzone",
      "adlabel",
      "adlabel",
      "adlayer",
      "adoverlay",
      "adsticky",
      "adside",
      "adtop",
      "adbottom",
      "adbody",
      "adinpage",
      "adinfeed",
      "adfeed",
      "adinline",
      "adinterstitial",
      "adpopup",
      "admodal",
      "adfloat",
      "adfloating",
      "adsticky",
      "adsslot",
      "adsspace",
      "adspace",
      "adspaces",
      "adsterra",
      "adfly",
      "adlink",
      "adurl",
      "popads",
      "popcash",
      "popunder",
      "popunderad"
    ],
    linkCore: ["ad", "ads", "advert", "sponsor", "sponsored", "iklan", "banner", "promo"],
    numericSuffix: /(?:[-_]?(?:\d+|xx\d+|\d+x\d+)(?:[-_].*)?)$/i
  };
  var SITE_SPECIFIC = {
    // HANYA selektor yang aman (bukan substring "ads" — itu akan menghapus
    // "downloads-panel", "uploads-area", "threads", dst). Pola umum seperti
    // class "ads-..." / "iklan-..." sudah ditangani mesin generik + kurasi.
    "detik.com": ['div[id*="adw"]', '[class*="parallaxindetail"] .ads'],
    "kompas.com": ['div[class*="gorilla"]'],
    "tribunnews.com": ['div[id*="gpt-ad"]'],
    "merdeka.com": ['div[id*="gpt-ad"]'],
    "liputan6.com": ['div[class*="banner"] > ins'],
    "sripoku.com": ['div[id*="iklan"]'],
    "beritajatim.com": ['div[id*="iklan"]'],
    "cnbcindonesia.com": ['div[id*="gpt"]'],
    "okezone.com": ['div[id*="gpt"]'],
    "sindonews.com": ['div[id*="gpt"]']
  };
  function siteSelectorsFor(hostname) {
    const out = [];
    for (const key of Object.keys(SITE_SPECIFIC)) {
      if (hostname === key || hostname.endsWith("." + key)) {
        out.push(...SITE_SPECIFIC[key]);
      }
    }
    return out;
  }
  var hostCache = /* @__PURE__ */ new Map();
  function selectorsFor(hostname) {
    const host = hostname.toLowerCase();
    let cached = hostCache.get(host);
    if (!cached) {
      const extra = siteSelectorsFor(host);
      const seen = /* @__PURE__ */ new Set();
      cached = [];
      for (const s of [...CURATED_SELECTORS, ...extra]) {
        if (!seen.has(s)) {
          seen.add(s);
          cached.push(s);
        }
      }
      hostCache.set(host, cached);
    }
    return cached;
  }

  // src/shared/ad-networks.ts
  var AD_NETWORK_DOMAINS = [
    // --- Google ads -----------------------------------------------------------
    "doubleclick.net",
    "googlesyndication.com",
    "googleadservices.com",
    "googletagservices.com",
    "adservice.google.com",
    "adservice.google.co.id",
    "adservice.google.com.sg",
    "adservice.google.com.my",
    "2mdn.net",
    "admob.com",
    "app-measurement.com",
    // --- Amazon / Microsoft / Yahoo -------------------------------------------
    "amazon-adsystem.com",
    "assoc-amazon.com",
    "ads.microsoft.com",
    "bat.bing.com",
    "adnxs.com",
    "ads.yahoo.com",
    "advertising.com",
    // --- Pop-under / CPM / redirect (favorit situs judi & download) -----------
    "popads.net",
    "popcash.net",
    "propellerads.com",
    "propellerclick.com",
    "onclickalgo.com",
    "onclickmax.com",
    "adsterra.com",
    "onclkds.com",
    "highperformanceformat.com",
    "profitablegate.com",
    "profitablegatecpm.com",
    "revenuecpmgate.com",
    "clickadu.com",
    "hilltopads.net",
    "adcash.com",
    "ad-maven.com",
    "popmyads.com",
    "popunder.ru",
    "adf.ly",
    "adsco.re",
    "clksite.com",
    "trafficstars.com",
    "exoclick.com",
    "juicyads.com",
    "trafficjunky.com",
    "ero-advertising.com",
    "adxpansion.com",
    // --- Native ads / rekomendasi berbayar ------------------------------------
    "taboola.com",
    "outbrain.com",
    "criteo.com",
    "criteo.net",
    "mgid.com",
    "zergnet.com",
    "revcontent.com",
    "dable.io",
    "media.net",
    "outbrainimg.com",
    "taboola.com",
    // --- SSP / exchange / retargeting -----------------------------------------
    "pubmatic.com",
    "rubiconproject.com",
    "openx.net",
    "casalemedia.com",
    "smartadserver.com",
    "3lift.com",
    "sharethrough.com",
    "teads.tv",
    "spotxchange.com",
    "yieldmo.com",
    "adform.net",
    "adsrvr.org",
    "demdex.net",
    "bluekai.com",
    "krxd.net",
    "bidswitch.net",
    "liadm.com",
    "crwdcntrl.net",
    // --- Iklan responsif / banner pihak ketiga --------------------------------
    "adnxs-simple.com",
    "bidvertiser.com",
    "infolinks.com",
    "adroll.com",
    "sitescout.com",
    "gumgum.com",
    "districtm.io",
    "adcolony.com",
    "googlesyndication.com.cn",
    "adsafeprotected.com",
    "moatads.com"
  ];
  var UNIVERSAL_URL_PATTERNS = [
    /\/pagead\//i,
    /\/adsbygoogle(?:\.js)?/i,
    /\/gampad\/ads/i,
    /\/pagead\/js\//i,
    /\/ads\/asyncjs/i,
    /\/adserver\/[a-z0-9_\-]+\/ad/i,
    /\bpopunder\b/i,
    /\/ad_banner\.(js|gif|png|jpg)/i,
    /\/adframe\.(js|html)/i,
    /\/adbox\d*\.(js|html)/i,
    /\/ad_script\.js/i,
    /\/show_ads\.js/i,
    /\/ad\.doubleclick/i,
    /\/tag\/js\/gpt/i
  ];
  var DOMAIN_SET = new Set(AD_NETWORK_DOMAINS.map((d) => d.toLowerCase()));
  function isAdNetworkHost(hostname) {
    const h = (hostname || "").toLowerCase();
    if (!h) return false;
    if (DOMAIN_SET.has(h)) return true;
    for (const d of DOMAIN_SET) {
      if (h.endsWith("." + d)) return true;
    }
    return false;
  }
  function isUniversalAdUrl(rawUrl) {
    try {
      const base = typeof location !== "undefined" && location.href ? location.href : "https://example.com/";
      const u = new URL(rawUrl, base);
      if (u.protocol === "blob:" || u.protocol === "data:" || u.protocol === "about:") return false;
      if (isAdNetworkHost(u.hostname)) return true;
      return UNIVERSAL_URL_PATTERNS.some((re) => re.test(u.pathname + u.search));
    } catch {
      return false;
    }
  }

  // src/shared/dom-utils.ts
  var handled = /* @__PURE__ */ new WeakSet();
  function isHandled(el) {
    try {
      return handled.has(el);
    } catch {
      return false;
    }
  }
  function markAd(el) {
    try {
      handled.add(el);
    } catch {
    }
  }
  function removeElement(el) {
    if (!el) return false;
    try {
      if (el === document.body || el === document.documentElement) return false;
      el.remove();
      return true;
    } catch {
      return false;
    }
  }
  function hidePermanently(el) {
    if (!el) return false;
    if (isHandled(el)) return false;
    try {
      const s = el.style;
      if (!s || typeof s.setProperty !== "function") return false;
      s.setProperty("display", "none", "important");
      s.setProperty("visibility", "hidden", "important");
      markAd(el);
      return true;
    } catch {
      return false;
    }
  }

  // src/core/universal.ts
  var STRUCTURAL_TAGS = /* @__PURE__ */ new Set([
    "html",
    "head",
    "body",
    "main",
    "header",
    "footer",
    "nav",
    "article",
    "form",
    "video",
    "audio",
    "canvas",
    "svg"
  ]);
  var CANDIDATE_TAGS = /* @__PURE__ */ new Set([
    "div",
    "section",
    "aside",
    "ins",
    "iframe",
    "span",
    "ul",
    "figure",
    "p",
    "embed",
    "object"
  ]);
  var DANGER_RE = /(headline|header|footer|navbar|menu|loading|shadow|radio|gradient|adult|advis|advan(?!ce)|adapt|upload(?!t)|download|sidebar)/i;
  var WRAP = GENERIC_PATTERN.wrappers;
  var CORE = GENERIC_PATTERN.core;
  var LINK_CORE = GENERIC_PATTERN.linkCore;
  var AD_LABEL_EXACT = /^(iklan|ads?|sponsored|bersponsor|dipromosikan|promoted|advertisement|adv|anzeige|patrocinado|sponsorisé|промо|реклама|赞助商广告|广告|贊助商廣告)$/i;
  var SPONSOR_WORD = /(iklan|bersponsor|dispnsori|sponsored|dipromosikan|promoted)/i;
  var CTA_WORD = /(pelajari|learn more|install|pasang|daftar|klik|klaim|bonus|deposit|maxwin|gacor|slot|judi|togel|free spin|jackpot)/i;
  var CLICK_ATTR_RE = /window\.open\s*\(|popunder|popads|popcash|adsterra|onclickads|propellerads|onclkds|highperformanceformat/i;
  function tokensEl(el) {
    try {
      const raw = ((el.getAttribute("class") || "") + " " + (el.id || "")).toLowerCase();
      if (!raw.trim()) return [];
      return raw.split(/[\s\-_:,;.[\]()>+~=]+/).filter(Boolean);
    } catch {
      return [];
    }
  }
  var SELF_STRONG = ["ads", "iklan", "advert"];
  function tokenHasAdPartner(toks, self) {
    const partners = [
      "banner",
      "slot",
      "unit",
      "box",
      "container",
      "wrapper",
      "block",
      "zone",
      "area",
      "space",
      "top",
      "bottom",
      "side",
      "mid",
      "inline",
      "sticky",
      "float",
      "popup",
      "popunder",
      "link",
      "promo",
      "sponsor",
      "iklan",
      "widget",
      "holder",
      "label"
    ];
    for (const t of toks) {
      if (t === self) continue;
      if (partners.includes(t)) return true;
      if (GENERIC_PATTERN.numericSuffix.test(t)) return true;
    }
    return false;
  }
  function matchesGenericAd(el) {
    try {
      const raw = ((el.getAttribute("class") || "") + " " + (el.id || "")).toLowerCase();
      if (!raw.trim() || DANGER_RE.test(raw)) return false;
    } catch {
    }
    const toks = tokensEl(el);
    if (toks.length === 0) return false;
    for (const t of toks) {
      if (CORE.includes(t)) return true;
      if (WRAP.includes(t) && GENERIC_PATTERN.numericSuffix.test(t)) return true;
      if (SELF_STRONG.includes(t)) return true;
      if (LINK_CORE.includes(t) && tokenHasAdPartner(toks, t)) return true;
    }
    return false;
  }
  function isStructural(el) {
    try {
      if (el === document.body || el === document.documentElement) return true;
      return STRUCTURAL_TAGS.has(el.tagName.toLowerCase());
    } catch {
      return false;
    }
  }
  function inChrome(el) {
    try {
      return !!el.closest('nav, footer, header, [role="navigation"], [role="banner"], [role="contentinfo"]');
    } catch {
      return false;
    }
  }
  function iframeUrl(el) {
    try {
      return el.getAttribute("src") || el.getAttribute("data-src") || el.getAttribute("data-lazy-src") || el.getAttribute("data-echo") || el.getAttribute("data-original") || "";
    } catch {
      return "";
    }
  }
  function isAdIframe(el) {
    try {
      if (el.tagName.toLowerCase() !== "iframe") return false;
      const src = iframeUrl(el);
      return !!src && isUniversalAdUrl(src);
    } catch {
      return false;
    }
  }
  function isSameSite(url) {
    try {
      const u = new URL(url, location.href);
      const host = location.hostname.replace(/^www\./, "");
      const h = u.hostname.replace(/^www\./, "");
      return h === host || h.endsWith("." + host) || host.endsWith("." + h);
    } catch {
      return false;
    }
  }
  function textConfirmShort(el) {
    try {
      const raw = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (!raw || raw.length > 90) return false;
      return isBadgeLikeLabel(raw);
    } catch {
      return false;
    }
  }
  function isBadgeLikeLabel(raw) {
    if (AD_LABEL_EXACT.test(raw)) return true;
    if (raw.length > 45) return false;
    if (/[.!?]\s*$/.test(raw)) return false;
    if (!SPONSOR_WORD.test(raw) || !CTA_WORD.test(raw)) return false;
    return /[·•|]/.test(raw);
  }
  function collectRoots() {
    const roots = [document];
    try {
      const walk = (root) => {
        for (const el of root.querySelectorAll("*")) {
          const host = el;
          if (host.shadowRoot) {
            roots.push(host.shadowRoot);
            walk(host.shadowRoot);
          }
          if (el.tagName === "IFRAME") {
            try {
              const doc = el.contentDocument;
              if (doc && doc.documentElement) {
                roots.push(doc);
                walk(doc);
              }
            } catch {
            }
          }
        }
      };
      walk(document);
    } catch {
    }
    return roots;
  }
  function createUniversalEngine(opts) {
    const normalize = opts.normalizeUrl || ((u) => u);
    let netInstalled = false;
    let domRunning = false;
    let observer = null;
    let sweepScheduled = false;
    let periodicTimer;
    let lastSweepAt = 0;
    const origFetch = typeof window.fetch === "function" ? window.fetch : void 0;
    const origXhrOpen = XMLHttpRequest.prototype.open;
    const origXhrSend = XMLHttpRequest.prototype.send;
    const origBeacon = typeof navigator.sendBeacon === "function" ? navigator.sendBeacon.bind(navigator) : void 0;
    const origWindowOpen = typeof window.open === "function" ? window.open.bind(window) : void 0;
    const OrigWebSocket = typeof WebSocket !== "undefined" ? WebSocket : void 0;
    const xhrUrl = /* @__PURE__ */ new WeakMap();
    const origOpen = origXhrOpen;
    const origSend = origXhrSend;
    function urlOfFetchInput(input) {
      try {
        if (typeof input === "string") return input;
        if (input instanceof URL) return input.href;
        return input && input.url || "";
      } catch {
        return "";
      }
    }
    function shouldBlockUrl(raw) {
      if (!raw) return false;
      const url = normalize(raw);
      if (!url) return false;
      try {
        const u = new URL(url, location.href);
        if (u.protocol === "blob:" || u.protocol === "data:" || u.protocol === "about:") return false;
        if (isYouTubeHost(u.hostname)) return false;
        return isUniversalAdUrl(u.href);
      } catch {
        return false;
      }
    }
    const wrappedWindowOpen = function(url, target, features) {
      if (opts.isActive()) {
        try {
          const href = typeof url === "string" ? url : url ? url.href : "";
          const abs = href ? new URL(href, location.href).href : "";
          if (abs && isUniversalAdUrl(abs) && !isSameSite(abs)) {
            opts.onBlocked(1);
            opts.onActivity?.("popup");
            const fake = { closed: true, close() {
            }, focus() {
            }, blur() {
            }, location: { href: "about:blank" } };
            return fake;
          }
        } catch {
        }
      }
      return origWindowOpen ? origWindowOpen(url, target, features) : null;
    };
    const wrappedFetch = function(input, init) {
      if (opts.isActive() && shouldBlockUrl(urlOfFetchInput(input))) {
        opts.onBlocked(1);
        opts.onActivity?.("network");
        return Promise.resolve(new Response(null, { status: 204, statusText: "No Content" }));
      }
      return origFetch.apply(window, [input, init]);
    };
    const wrappedOpen = function(method, url, ...rest) {
      try {
        xhrUrl.set(this, typeof url === "string" ? url : String(url));
      } catch {
      }
      return origOpen.apply(this, [method, url, ...rest]);
    };
    const wrappedSend = function(...args) {
      if (opts.isActive() && shouldBlockUrl(xhrUrl.get(this) || "")) {
        opts.onBlocked(1);
        opts.onActivity?.("network");
        try {
          this.abort();
        } catch {
        }
        window.setTimeout(() => {
          try {
            this.dispatchEvent(new ProgressEvent("error"));
            this.dispatchEvent(new ProgressEvent("loadend"));
          } catch {
          }
        }, 0);
        return;
      }
      return origSend.apply(this, args);
    };
    const wrappedBeacon = origBeacon ? function(url, data) {
      if (opts.isActive()) {
        const raw = typeof url === "string" ? url : url.href;
        if (shouldBlockUrl(raw)) {
          opts.onBlocked(1);
          opts.onActivity?.("network");
          return true;
        }
      }
      return origBeacon(url, data);
    } : void 0;
    let WrappedWebSocket;
    if (OrigWebSocket) {
      WrappedWebSocket = class extends OrigWebSocket {
        constructor(url, protocols) {
          const href = typeof url === "string" ? url : url.href;
          if (opts.isActive() && shouldBlockUrl(href)) {
            opts.onBlocked(1);
            opts.onActivity?.("network");
            super("ws://0.0.0.0:1/", void 0);
            return;
          }
          super(url, protocols);
        }
      };
    }
    function install() {
      if (netInstalled) return;
      netInstalled = true;
      try {
        if (origFetch) window.fetch = wrappedFetch;
      } catch {
      }
      try {
        XMLHttpRequest.prototype.open = wrappedOpen;
        XMLHttpRequest.prototype.send = wrappedSend;
      } catch {
      }
      if (wrappedBeacon) {
        try {
          navigator.sendBeacon = wrappedBeacon;
        } catch {
        }
      }
      try {
        window.open = wrappedWindowOpen;
      } catch {
      }
      if (WrappedWebSocket && typeof WebSocket !== "undefined" && WebSocket !== WrappedWebSocket) {
        try {
          window.WebSocket = WrappedWebSocket;
        } catch {
        }
      }
    }
    function uninstall() {
      if (!netInstalled) return;
      netInstalled = false;
      try {
        if (origFetch) window.fetch = origFetch;
      } catch {
      }
      try {
        XMLHttpRequest.prototype.open = origXhrOpen;
        XMLHttpRequest.prototype.send = origXhrSend;
      } catch {
      }
      if (origBeacon) {
        try {
          navigator.sendBeacon = origBeacon;
        } catch {
        }
      }
      if (origWindowOpen) {
        try {
          window.open = origWindowOpen;
        } catch {
        }
      }
      if (OrigWebSocket) {
        try {
          window.WebSocket = OrigWebSocket;
        } catch {
        }
      }
    }
    const CANDIDATE_QUERY = [
      '[class*="ad" i]',
      '[id*="ad" i]',
      '[class*="iklan" i]',
      '[id*="iklan" i]',
      '[class*="sponsor" i]',
      '[id*="sponsor" i]',
      '[class*="promo" i]',
      '[class*="banner" i]',
      '[class*="badge" i]',
      '[class*="label" i]',
      "ins",
      "iframe"
    ].join(",");
    const MAX_CANDIDATES = 1500;
    function sweepCurated(root, curated) {
      let removed = 0;
      for (const sel of curated) {
        let els;
        try {
          els = root.querySelectorAll(sel);
        } catch {
          continue;
        }
        for (const el of els) {
          if (isHandled(el) || isStructural(el)) continue;
          if (el.querySelector("video, audio")) continue;
          if (removeElement(el)) {
            removed++;
            markAd(el);
          }
        }
      }
      try {
        for (const f of root.querySelectorAll("iframe")) {
          if (isHandled(f) || isStructural(f)) continue;
          if (isAdIframe(f) && removeElement(f)) {
            removed++;
            markAd(f);
          }
        }
      } catch {
      }
      try {
        for (const l of root.querySelectorAll("a[href], a[onclick], button[onclick]")) {
          if (isHandled(l)) continue;
          const href = l.getAttribute("href") || "";
          const onclick = l.getAttribute("onclick") || "";
          const badHref = !!href && isUniversalAdUrl(href) && !isSameSite(href);
          if (badHref || CLICK_ATTR_RE.test(onclick)) {
            if (removeElement(l)) {
              removed++;
              markAd(l);
            }
          }
        }
      } catch {
      }
      return removed;
    }
    function sweepGeneric(root) {
      let removed = 0;
      let seen = 0;
      let cands;
      try {
        cands = root.querySelectorAll(CANDIDATE_QUERY);
      } catch {
        return 0;
      }
      for (const el of cands) {
        if (++seen > MAX_CANDIDATES) break;
        if (isHandled(el) || isStructural(el)) continue;
        const tag = el.tagName.toLowerCase();
        if (!CANDIDATE_TAGS.has(tag)) continue;
        if (inChrome(el)) continue;
        const childEls = el.childElementCount;
        const textLen = (el.textContent || "").trim().length;
        if (matchesGenericAd(el)) {
          if (childEls > 3 || textLen > 300) continue;
          if (el.querySelector("video, audio")) continue;
          if (removeElement(el)) {
            removed++;
            markAd(el);
          } else if (hidePermanently(el)) {
            removed++;
          }
          continue;
        }
        if (childEls === 0 && textLen > 0 && textLen <= 60 && textConfirmShort(el)) {
          let target = el;
          let p = el.parentElement;
          for (let hop = 0; hop < 2 && p && !isStructural(p) && !inChrome(p); hop++) {
            const pt = (p.textContent || "").trim().length;
            if (pt > 90 || p.querySelector("video, audio")) break;
            target = p;
            p = p.parentElement;
          }
          if (removeElement(target)) {
            removed++;
            markAd(target);
          }
        }
      }
      return removed;
    }
    function sweepTextLabels(root) {
      const hits = [];
      let visited = 0;
      let walker;
      try {
        const doc = root.createTreeWalker ? root : root.ownerDocument;
        walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      } catch {
        return 0;
      }
      let node = walker.nextNode();
      while (node) {
        if (++visited > 5e3) break;
        const text = (node.nodeValue || "").replace(/\s+/g, " ").trim();
        if (text && text.length <= 46 && isBadgeLikeLabel(text)) {
          const el = node.parentElement;
          if (el && !isHandled(el) && !isStructural(el) && !inChrome(el)) {
            let skip = false;
            try {
              skip = !!el.closest("head, title, script, style, noscript, template, textarea, svg");
            } catch {
            }
            if (!skip) hits.push(el);
          }
        }
        node = walker.nextNode();
      }
      let removed = 0;
      for (const el of hits) {
        if (isHandled(el) || !el.isConnected) continue;
        let target = el;
        let p = el.parentElement;
        for (let hop = 0; hop < 2 && p && !isStructural(p) && !inChrome(p); hop++) {
          const pt = (p.textContent || "").replace(/\s+/g, " ").trim().length;
          if (pt > 90 || p.querySelector("video, audio")) break;
          target = p;
          p = p.parentElement;
        }
        if (removeElement(target)) {
          removed++;
          markAd(target);
        }
      }
      return removed;
    }
    let lastLabelAt = 0;
    let lastGenericAt = 0;
    let lastDomSize = 0;
    let pendingGrow = false;
    let boostTimer;
    let docCompleteSeen = false;
    function sweepNow() {
      if (!opts.isActive()) return 0;
      const host = location.hostname;
      if (isYouTubeHost(host)) return 0;
      if (!document.body) return 0;
      let removed = 0;
      const roots = collectRoots();
      const curated = selectorsFor(host);
      for (const root of roots) {
        removed += sweepCurated(root, curated);
      }
      const now = Date.now();
      const domReady = document.readyState !== "loading";
      let domSize = 0;
      try {
        domSize = document.getElementsByTagName("*").length;
      } catch {
      }
      if (document.readyState === "complete" && !docCompleteSeen) {
        docCompleteSeen = true;
        lastGenericAt = 0;
        lastLabelAt = 0;
      }
      const grew = domSize - lastDomSize >= 3;
      if (grew) pendingGrow = true;
      const boost = domReady && pendingGrow && now - lastLabelAt > 500;
      if (domReady && (now - lastGenericAt > 2500 || boost)) {
        lastGenericAt = now;
        for (const root of roots) {
          removed += sweepGeneric(root);
        }
      }
      if (domReady && (now - lastLabelAt > 2500 || boost)) {
        lastLabelAt = now;
        pendingGrow = false;
        for (const root of roots) {
          removed += sweepTextLabels(root);
        }
      } else if (domReady && pendingGrow && boostTimer === void 0) {
        const wait = Math.max(60, 520 - (now - lastLabelAt));
        boostTimer = window.setTimeout(() => {
          boostTimer = void 0;
          try {
            if (domRunning) sweepNow();
          } catch {
          }
        }, wait);
      }
      lastDomSize = domSize;
      if (removed > 0) {
        opts.onBlocked(removed);
        opts.onActivity?.("dom");
      }
      lastSweepAt = now;
      return removed;
    }
    function scheduleSweep() {
      if (sweepScheduled) return;
      sweepScheduled = true;
      window.setTimeout(() => {
        sweepScheduled = false;
        try {
          if (domRunning) sweepNow();
        } catch {
        }
      }, 80);
    }
    function onMutations(muts) {
      if (!domRunning || !opts.isActive()) return;
      for (const m of muts) {
        if (m.type === "childList" && m.addedNodes.length > 0) {
          scheduleSweep();
          return;
        }
      }
    }
    function start() {
      if (domRunning) return;
      const root = document.documentElement || document.body;
      if (!root) {
        document.addEventListener("DOMContentLoaded", start, { once: true });
        return;
      }
      domRunning = true;
      observer = new MutationObserver(onMutations);
      observer.observe(root, { childList: true, subtree: true });
      periodicTimer = window.setInterval(() => {
        try {
          if (domRunning && opts.isActive() && Date.now() - lastSweepAt > 1500) sweepNow();
        } catch {
        }
      }, 2e3);
      if (document.readyState !== "complete") {
        window.addEventListener("load", () => {
          try {
            if (domRunning) sweepNow();
          } catch {
          }
        }, { once: true });
      }
      sweepNow();
    }
    function stop() {
      domRunning = false;
      observer?.disconnect();
      observer = null;
      if (periodicTimer !== void 0) {
        clearInterval(periodicTimer);
        periodicTimer = void 0;
      }
    }
    return {
      install,
      uninstall,
      start,
      stop,
      sweep: () => {
        try {
          return sweepNow();
        } catch {
          return 0;
        }
      }
    };
  }
  function installPopupGuards(isActive = () => true) {
    const removers = [];
    try {
      if (window.onbeforeunload) {
        try {
          window.onbeforeunload = null;
        } catch {
        }
      }
      const beforeUnloadGuard = (e) => {
        try {
          e.stopImmediatePropagation();
        } catch {
        }
      };
      window.addEventListener("beforeunload", beforeUnloadGuard, true);
      removers.push(() => window.removeEventListener("beforeunload", beforeUnloadGuard, true));
    } catch {
    }
    const clickGuard = (e) => {
      try {
        if (!isActive()) return;
        const target = e.target;
        const a = target?.closest ? target.closest("a[href]") : null;
        if (!a) return;
        const href = a.getAttribute("href") || "";
        if (!href) return;
        const abs = new URL(href, location.href).href;
        if (isUniversalAdUrl(abs) && !isSameSite(abs)) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      } catch {
      }
    };
    try {
      document.addEventListener("click", clickGuard, true);
      removers.push(() => document.removeEventListener("click", clickGuard, true));
    } catch {
    }
    return () => {
      for (const r of removers) {
        try {
          r();
        } catch {
        }
      }
    };
  }

  // src/userscript/index.ts
  var STORAGE_KEY = "byi_userscript_settings_v1";
  var STATS_KEY = "byi_userscript_stats_v1";
  function todayKey() {
    const d = /* @__PURE__ */ new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
    }
    return { ...DEFAULT_SETTINGS };
  }
  function saveSettings(s) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    } catch {
    }
  }
  function loadStats() {
    try {
      const raw = localStorage.getItem(STATS_KEY);
      if (raw) {
        const v = JSON.parse(raw);
        if (v.date === todayKey()) return { blocked: v.blocked || 0, savedMs: v.savedMs || 0 };
      }
    } catch {
    }
    return { ...EMPTY_STATS };
  }
  function saveStats(s) {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify({ date: todayKey(), ...s }));
    } catch {
    }
  }
  function main() {
    const w = window;
    if (w.__byi_userscript_installed__) return;
    w.__byi_userscript_installed__ = true;
    const IS_YT = isYouTubeHost();
    const IS_UNIVERSAL_PAGE = !IS_YT;
    let inIFrame = false;
    try {
      inIFrame = window.top !== window;
    } catch {
      inIFrame = true;
    }
    if (inIFrame && !IS_YT) return;
    let settings = loadSettings();
    let stats = loadStats();
    let flushTimer;
    function persistStatsSoon() {
      if (flushTimer !== void 0) return;
      flushTimer = window.setTimeout(() => {
        flushTimer = void 0;
        saveStats(stats);
      }, 700);
    }
    function recordBlocked(n) {
      if (n <= 0) return;
      stats = { ...stats, blocked: stats.blocked + n };
      persistStatsSoon();
      button.update(settings, stats);
    }
    function recordSaved(ms) {
      if (ms <= 0) return;
      stats = { ...stats, savedMs: stats.savedMs + ms };
      persistStatsSoon();
      button.update(settings, stats);
    }
    const apiActive = () => settings.enabled && settings.api;
    const privacyActive = () => settings.enabled && settings.privacy;
    const ageActive = () => settings.enabled && settings.ageUnlock;
    const engineNeeded = () => apiActive() || privacyActive();
    const universalActive = () => settings.enabled && settings.universal && IS_UNIVERSAL_PAGE;
    const age = createAgeIntegration({
      isAgeActive: ageActive,
      isStealth: () => settings.stealth,
      shouldScrub: apiActive,
      onUnlocked: () => showToast("\u{1F513} Konten berbatas usia dibuka (Mode 18+ aktif)")
    });
    const engine = createAdblockEngine({
      isActive: apiActive,
      isStealth: () => settings.stealth,
      isPrivacyActive: privacyActive,
      onBlocked: (n) => recordBlocked(n)
    });
    const player = createPlayerEngine({
      isActive: () => settings.enabled && settings.autoSkip,
      onAdSkipped: (ms) => {
        recordBlocked(1);
        recordSaved(ms);
      },
      onOverlayClosed: () => recordBlocked(1)
    });
    const dom = createDomCleaner({
      isActive: () => settings.enabled && settings.dom && IS_YT,
      onRemoved: (n) => recordBlocked(n)
    });
    const universal = createUniversalEngine({
      isActive: universalActive,
      onBlocked: (n) => recordBlocked(n)
    });
    const button = createPowerButton({
      onToggle: (enabled) => {
        settings = { ...settings, enabled };
        saveSettings(settings);
        apply();
      },
      getEnabled: () => settings.enabled,
      getStats: () => stats,
      getSettings: () => settings
    });
    let toastTimer;
    function showToast(text) {
      try {
        let host = document.getElementById("byi-toast-host");
        if (!host) {
          host = document.createElement("div");
          host.id = "byi-toast-host";
          host.style.cssText = "position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:2147483647;pointer-events:none;";
          const shadow = host.attachShadow({ mode: "open" });
          const style = document.createElement("style");
          style.textContent = ".t{padding:10px 18px;border-radius:999px;background:#101318;color:#fff;font:600 13px Roboto,Segoe UI,system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.1) inset;opacity:0;transition:opacity .25s ease}.t.show{opacity:1}";
          const t2 = document.createElement("div");
          t2.className = "t";
          shadow.appendChild(style);
          shadow.appendChild(t2);
          (document.body || document.documentElement).appendChild(host);
        }
        const t = host.shadowRoot?.querySelector(".t");
        if (!t) return;
        t.textContent = text;
        requestAnimationFrame(() => t.classList.add("show"));
        if (toastTimer !== void 0) clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => t.classList.remove("show"), 2600);
      } catch {
      }
    }
    function applyYouTube() {
      if (engineNeeded()) engine.install();
      else engine.uninstall();
      age.installAgeFetch();
      if (settings.enabled) {
        player.start();
        dom.start();
      } else {
        player.stop();
        dom.stop();
      }
      button.update(settings, stats);
    }
    function applyUniversal() {
      if (universalActive()) {
        universal.install();
        universal.start();
        universal.sweep();
      } else {
        universal.stop();
        universal.uninstall();
      }
    }
    const apply = () => {
      if (IS_YT) applyYouTube();
      else applyUniversal();
    };
    if (IS_YT) {
      engine.install();
      age.installAgeFetch();
      guardGlobalAds("ytInitialPlayerResponse", apiActive, recordBlocked, age.transformPlayerResponseFromCache);
      guardGlobalAds("ytInitialData", apiActive, recordBlocked);
      age.installInlineAgeGate();
    } else {
      if (universalActive()) {
        universal.install();
        universal.start();
      }
      installPopupGuards(universalActive);
      let lastHref = location.href;
      window.setInterval(() => {
        if (location.href !== lastHref) {
          lastHref = location.href;
          if (universalActive()) universal.sweep();
        }
      }, 1e3);
      window.addEventListener("focus", () => {
        const fresh = loadSettings();
        if (JSON.stringify(fresh) !== JSON.stringify(settings)) {
          settings = fresh;
          apply();
        }
      });
    }
    const boot = () => {
      if (IS_YT && !inIFrame) button.mount();
      apply();
      if (IS_UNIVERSAL_PAGE && universalActive()) universal.sweep();
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot);
    } else {
      boot();
    }
    window.addEventListener("storage", (e) => {
      if (e.key === STORAGE_KEY) {
        settings = loadSettings();
        apply();
      }
      if (e.key === STATS_KEY) {
        stats = loadStats();
        if (IS_YT) button.update(settings, stats);
      }
      if (e.key === KAPSUL_KEY && IS_YT) {
        try {
          button.setKapsulHidden(localStorage.getItem(KAPSUL_KEY) === "1");
        } catch {
        }
      }
    });
    window.addEventListener("pagehide", () => saveStats(stats));
  }
  main();
})();
