"use strict";
(() => {
  const STORAGE_KEY = "op-progress-v1";
  let memoryState = null;

  const emptyState = () => ({
    version: 1,
    labs: {},
    quizzes: {},
    lastGuide: null,
    bookmarks: [],
    skim: false,
  });

  const normalize = (raw) => {
    const base = emptyState();
    if (!raw || typeof raw !== "object") return base;
    if (raw.labs && typeof raw.labs === "object") {
      for (const [slug, list] of Object.entries(raw.labs)) {
        if (Array.isArray(list)) {
          base.labs[slug] = [...new Set(list.filter((x) => typeof x === "string" && x))];
        }
      }
    }
    if (raw.quizzes && typeof raw.quizzes === "object") {
      for (const [slug, map] of Object.entries(raw.quizzes)) {
        if (map && typeof map === "object") {
          base.quizzes[slug] = {};
          for (const [qid, rec] of Object.entries(map)) {
            if (rec && typeof rec === "object" && Number.isInteger(rec.choice)) {
              base.quizzes[slug][qid] = {
                choice: rec.choice,
                correct: Boolean(rec.correct),
              };
            }
          }
        }
      }
    }
    if (raw.lastGuide && typeof raw.lastGuide === "object" && typeof raw.lastGuide.slug === "string") {
      base.lastGuide = {
        slug: raw.lastGuide.slug,
        title: typeof raw.lastGuide.title === "string" ? raw.lastGuide.title : raw.lastGuide.slug,
        section: typeof raw.lastGuide.section === "string" ? raw.lastGuide.section : "",
        updatedAt: Number(raw.lastGuide.updatedAt) || Date.now(),
      };
    }
    if (Array.isArray(raw.bookmarks)) {
      base.bookmarks = [...new Set(raw.bookmarks.filter((x) => typeof x === "string" && x))];
    }
    base.skim = Boolean(raw.skim);
    return base;
  };

  const readState = () => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = normalize(JSON.parse(raw));
        memoryState = parsed;
        return parsed;
      }
    } catch {
      // Blocked or unavailable localStorage; fall back to in-memory state.
    }
    if (!memoryState) memoryState = emptyState();
    return memoryState;
  };

  const writeState = (state) => {
    const clean = normalize(state);
    memoryState = clean;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Graceful no-op when localStorage is blocked or full.
    }
    return clean;
  };

  const storageAvailable = () => {
    try {
      const k = "__op_probe__";
      window.localStorage.setItem(k, "1");
      window.localStorage.removeItem(k);
      return true;
    } catch {
      return false;
    }
  };

  const OPProgress = {
    STORAGE_KEY,
    storageAvailable,
    load() {
      return readState();
    },
    getLabs(slug) {
      if (!slug) return [];
      const st = readState();
      return Array.isArray(st.labs[slug]) ? [...st.labs[slug]] : [];
    },
    markLab(slug, key) {
      if (!slug || !key) return [];
      const st = readState();
      const cur = new Set(st.labs[slug] || []);
      cur.add(String(key));
      st.labs[slug] = [...cur];
      writeState(st);
      return st.labs[slug];
    },
    getQuizzes(slug) {
      if (!slug) return {};
      const st = readState();
      return st.quizzes[slug] ? { ...st.quizzes[slug] } : {};
    },
    setQuiz(slug, qid, choice, correct) {
      if (!slug || qid === undefined || qid === null) return;
      const st = readState();
      if (!st.quizzes[slug]) st.quizzes[slug] = {};
      st.quizzes[slug][String(qid)] = {
        choice: Number(choice),
        correct: Boolean(correct),
      };
      writeState(st);
    },
    getLastGuide() {
      return readState().lastGuide;
    },
    setLastGuide(info) {
      if (!info || !info.slug) return null;
      const st = readState();
      const prev = st.lastGuide && st.lastGuide.slug === info.slug ? st.lastGuide : null;
      st.lastGuide = {
        slug: String(info.slug),
        title: String(info.title || (prev && prev.title) || info.slug),
        section:
          typeof info.section === "string"
            ? info.section
            : prev && typeof prev.section === "string"
              ? prev.section
              : "",
        updatedAt: Date.now(),
      };
      writeState(st);
      return st.lastGuide;
    },
    getBookmarks() {
      return [...readState().bookmarks];
    },
    isBookmarked(id) {
      if (!id) return false;
      return readState().bookmarks.includes(String(id));
    },
    toggleBookmark(id) {
      if (!id) return false;
      const key = String(id);
      const st = readState();
      const idx = st.bookmarks.indexOf(key);
      let saved;
      if (idx >= 0) {
        st.bookmarks.splice(idx, 1);
        saved = false;
      } else {
        st.bookmarks.unshift(key);
        saved = true;
      }
      writeState(st);
      return saved;
    },
    getSkim() {
      return Boolean(readState().skim);
    },
    setSkim(enabled) {
      const st = readState();
      st.skim = Boolean(enabled);
      writeState(st);
      return st.skim;
    },
    guideStats(slug) {
      const st = readState();
      const labs = (st.labs[slug] || []).length;
      const qMap = st.quizzes[slug] || {};
      const qVals = Object.values(qMap);
      return {
        labs,
        quizzes: qVals.length,
        correctQuizzes: qVals.filter((x) => x.correct).length,
        isLast: Boolean(st.lastGuide && st.lastGuide.slug === slug),
      };
    },
    getSummary() {
      const st = readState();
      const labCount = Object.values(st.labs).reduce((acc, arr) => acc + arr.length, 0);
      const quizCount = Object.values(st.quizzes).reduce((acc, m) => acc + Object.keys(m).length, 0);
      const bookmarkCount = st.bookmarks.length;
      return {
        labCount,
        quizCount,
        bookmarkCount,
        lastGuide: st.lastGuide,
        hasProgress: Boolean(st.lastGuide || labCount > 0 || quizCount > 0 || bookmarkCount > 0),
      };
    },
    resolveGuideHref(prefix, guide) {
      if (!guide || !guide.slug) return prefix + "pretraining/";
      const slug = guide.slug.replace(/^\/+|\/+$/g, "");
      const sec = guide.section && guide.section.startsWith("#") ? guide.section : "";
      return `${prefix}${slug}/${sec}`;
    },
  };

  window.OPProgress = OPProgress;
})();
