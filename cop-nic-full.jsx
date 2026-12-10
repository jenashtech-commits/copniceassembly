import React, { useEffect, useState } from "react";
import { createWorker } from "tesseract.js";
import { supabase, isSupabaseConfigured } from "./src/lib/supabase.js";

const LOGO_URL = "";

/* ─── BRAND COLORS from the official logo ─── */
const B = {
  blue:       "#1A2EA0",
  blueDark:   "#0F1E78",
  blueDeep:   "#0A1560",
  yellow:     "#F5C500",
  yellowLight:"#FFE040",
  red:        "#CC2222",
  white:      "#FFFFFF",
  offWhite:   "#F4F6FF",
  textDark:   "#0A1560",
  textMid:    "#2A3E9A",
  textSoft:   "#6070C0",
  divider:    "rgba(26,46,160,0.12)",
};

/* ─── SERMON NOTES DATA ─── */
const SERMONS = [
  {
    id: 1,
    title: "Walking in the Spirit",
    speaker: "Ps. Emmanuel Asante",
    scripture: "Galatians 5:16-25",
    date: "March 24, 2026",
    tag: "Discipleship",
    duration: "52 min",
    notes: [
      "The Christian life is not lived by human effort but by yielding to the Holy Spirit moment by moment.",
      "Paul contrasts the 'works of the flesh' with the 'fruit of the Spirit.' Notice Paul says fruit (singular) — it is one cluster growing from one source.",
      "Love, joy, peace are not feelings to be chased; they are by-products of a Spirit-filled walk.",
      "Practical step: Begin each morning with a prayer of surrender — 'Holy Spirit, lead me today.'",
      "The Spirit does not force His way. He is a gentleman. He waits for our invitation.",
    ],
    source: "NIC Assembly Pulpit",
  },
  {
    id: 2,
    title: "The Power of Prayer",
    speaker: "Apostle Eric Nyamekye",
    scripture: "Matthew 6:5-13",
    date: "March 17, 2026",
    tag: "Prayer",
    duration: "48 min",
    notes: [
      "Jesus did not say 'If you pray' but 'When you pray' — prayer is assumed as normal Christian life.",
      "The Lord's Prayer is a model, not a mantra. It shows us categories: adoration, submission, petition, confession, and deliverance.",
      "'Hallowed be Thy name' — before we ask anything, we posture our hearts in worship.",
      "Prayer is not informing God about our problems. He knows. Prayer aligns our will with His.",
      "E.M. Bounds wrote: 'Men of prayer are men of power.' Power for Christian service flows from the prayer closet.",
    ],
    source: "COP Annual Conference 2026",
  },
  {
    id: 3,
    title: "Faith That Works",
    speaker: "Elder Grace Mensah",
    scripture: "James 2:14-26",
    date: "March 10, 2026",
    tag: "Faith",
    duration: "40 min",
    notes: [
      "James is not contradicting Paul. Paul speaks of faith that justifies; James speaks of faith that is visible.",
      "Dead faith is intellectual agreement. Saving faith transforms the entire person — thoughts, choices, and actions.",
      "Abraham's faith was 'completed' by his works (James 2:22). Works are the evidence, not the engine.",
      "If your faith has not changed how you treat people, your faith may be dormant — not living.",
      "C.S. Lewis: 'Faith is the art of holding on to things your reason has once accepted, in spite of your changing moods.'",
    ],
    source: "NIC Assembly Midweek",
  },
];

/* ─── BIBLE PASSAGES DATA ─── */
const BIBLE_PASSAGES = [
  {
    ref: "John 3:16",
    book: "John", chapter: 3, verse: 16,
    text: "For God so loved the world that He gave His one and only Son, that whoever believes in Him shall not perish but have eternal life.",
    theme: "Salvation",
  },
  {
    ref: "Psalm 23:1-3",
    book: "Psalms", chapter: 23, verse: "1-3",
    text: "The Lord is my shepherd; I shall not want. He makes me lie down in green pastures. He leads me beside still waters. He restores my soul. He leads me in paths of righteousness for His name's sake.",
    theme: "Peace",
  },
  {
    ref: "Romans 8:28",
    book: "Romans", chapter: 8, verse: 28,
    text: "And we know that in all things God works for the good of those who love Him, who have been called according to His purpose.",
    theme: "God's Will",
  },
  {
    ref: "Philippians 4:13",
    book: "Philippians", chapter: 4, verse: 13,
    text: "I can do all things through Christ who strengthens me.",
    theme: "Strength",
  },
  {
    ref: "Proverbs 3:5-6",
    book: "Proverbs", chapter: 3, verse: "5-6",
    text: "Trust in the Lord with all your heart and lean not on your own understanding; in all your ways submit to Him, and He will make your paths straight.",
    theme: "Guidance",
  },
  {
    ref: "Isaiah 40:31",
    book: "Isaiah", chapter: 40, verse: 31,
    text: "But those who hope in the Lord will renew their strength. They will soar on wings like eagles; they will run and not grow weary, they will walk and not be faint.",
    theme: "Renewal",
  },
  {
    ref: "Matthew 11:28",
    book: "Matthew", chapter: 11, verse: 28,
    text: "Come to me, all you who are weary and burdened, and I will give you rest.",
    theme: "Rest",
  },
  {
    ref: "Jeremiah 29:11",
    book: "Jeremiah", chapter: 29, verse: 11,
    text: "For I know the plans I have for you, declares the Lord, plans to prosper you and not to harm you, plans to give you hope and a future.",
    theme: "Hope",
  },
];

const THEMES = ["All", "Salvation", "Peace", "God's Will", "Strength", "Guidance", "Renewal", "Rest", "Hope"];

/* ─── STYLES ─── */
const css = `
@import url('https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap');

* { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
:root {
  --blue: ${B.blue};
  --blueDark: ${B.blueDark};
  --blueDeep: ${B.blueDeep};
  --yellow: ${B.yellow};
  --yellowLight: ${B.yellowLight};
  --red: ${B.red};
  --white: ${B.white};
  --offWhite: ${B.offWhite};
  --textDark: ${B.textDark};
  --textMid: ${B.textMid};
  --textSoft: ${B.textSoft};
}
body { font-family: 'Plus Jakarta Sans', sans-serif; background: #0a0f3a; }

.shell {
  width: min(100%, 480px);
  height: min(100dvh, 920px);
  min-height: 620px;
  background: var(--offWhite);
  border-radius: 28px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 40px 120px rgba(10,21,96,0.6), 0 0 0 1px rgba(255,255,255,0.08);
  position: relative;
}
.brand-mark {
  width: 100%; height: 100%;
  display: flex; align-items: center; justify-content: center;
  color: var(--blueDeep); font-family: Georgia, serif; font-size: 30px; font-weight: 700;
}
.header-logo .brand-mark { font-size: 22px; }
@media (max-width: 600px) {
  .shell { width: 100%; height: 100dvh; min-height: 100dvh; border-radius: 0; }
}
@media (min-width: 601px) {
  .shell { height: min(920px, calc(100dvh - 48px)); }
}
.status-bar {
  height: 44px;
  background: var(--blueDeep);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 28px;
  flex-shrink: 0;
}
.status-time { color: #fff; font-size: 15px; font-weight: 600; }
.status-right { color: #fff; font-size: 12px; display: flex; gap: 6px; }

.scroll { flex: 1; overflow-y: auto; overflow-x: hidden; scrollbar-width: none; }
.scroll::-webkit-scrollbar { display: none; }

/* ── AUTH SCREEN ── */
.auth-screen {
  min-height: 100%;
  background: linear-gradient(175deg, var(--blueDeep) 0%, var(--blue) 45%, #2A40C0 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 32px 28px 48px;
  position: relative;
  overflow: hidden;
}
.auth-screen::before {
  content: '';
  position: absolute;
  top: -80px; right: -80px;
  width: 300px; height: 300px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(245,197,0,0.12) 0%, transparent 70%);
  pointer-events: none;
}
.auth-screen::after {
  content: '';
  position: absolute;
  bottom: -60px; left: -60px;
  width: 220px; height: 220px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(245,197,0,0.08) 0%, transparent 70%);
  pointer-events: none;
}

.auth-logo-wrap {
  width: 110px; height: 110px;
  border-radius: 50%;
  background: #fff;
  display: flex; align-items: center; justify-content: center;
  margin-bottom: 14px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.3), 0 0 0 4px rgba(245,197,0,0.4);
  flex-shrink: 0;
}
.auth-logo-wrap img {
  width: 102px; height: 102px;
  border-radius: 50%;
  object-fit: cover;
}
.auth-church-name {
  font-family: 'Libre Baskerville', serif;
  font-size: 17px;
  font-weight: 700;
  color: var(--yellow);
  text-align: center;
  letter-spacing: 0.3px;
  margin-bottom: 2px;
}
.auth-assembly {
  font-size: 11px;
  color: rgba(255,255,255,0.65);
  text-align: center;
  letter-spacing: 2px;
  text-transform: uppercase;
  margin-bottom: 28px;
}

/* TABS */
.auth-tabs {
  display: flex;
  background: rgba(255,255,255,0.1);
  border-radius: 14px;
  padding: 4px;
  width: 100%;
  margin-bottom: 28px;
}
.auth-tab {
  flex: 1;
  padding: 10px;
  border-radius: 10px;
  text-align: center;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s;
  color: rgba(255,255,255,0.6);
}
.auth-tab.active {
  background: var(--yellow);
  color: var(--blueDeep);
  box-shadow: 0 4px 16px rgba(245,197,0,0.35);
}

/* FORM */
.auth-form { width: 100%; display: flex; flex-direction: column; gap: 14px; }
.field-label {
  font-size: 11px;
  font-weight: 600;
  color: rgba(255,255,255,0.7);
  letter-spacing: 0.8px;
  text-transform: uppercase;
  margin-bottom: 6px;
}
.field-wrap {
  background: rgba(255,255,255,0.1);
  border: 1px solid rgba(255,255,255,0.18);
  border-radius: 14px;
  display: flex;
  align-items: center;
  padding: 0 16px;
  gap: 10px;
  height: 52px;
  transition: border-color 0.2s;
}
.field-wrap:focus-within {
  border-color: var(--yellow);
  background: rgba(255,255,255,0.14);
}
.field-icon { font-size: 18px; flex-shrink: 0; }
.field-wrap input {
  flex: 1;
  background: none;
  border: none;
  outline: none;
  font-size: 14px;
  color: #fff;
  font-family: 'Plus Jakarta Sans', sans-serif;
}
.field-wrap input::placeholder { color: rgba(255,255,255,0.4); }

.auth-btn {
  width: 100%;
  height: 54px;
  background: linear-gradient(135deg, var(--yellow) 0%, var(--yellowLight) 50%, var(--yellow) 100%);
  border: none;
  border-radius: 16px;
  font-size: 16px;
  font-weight: 700;
  color: var(--blueDeep);
  cursor: pointer;
  box-shadow: 0 8px 24px rgba(245,197,0,0.4);
  margin-top: 8px;
  letter-spacing: 0.3px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  transition: transform 0.15s, box-shadow 0.15s;
}
.auth-btn:active { transform: scale(0.98); box-shadow: 0 4px 14px rgba(245,197,0,0.3); }

.divider-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 4px 0;
}
.divider-line { flex: 1; height: 1px; background: rgba(255,255,255,0.15); }
.divider-text { font-size: 12px; color: rgba(255,255,255,0.4); }

.social-row { display: flex; gap: 12px; }
.social-btn {
  flex: 1;
  height: 48px;
  background: rgba(255,255,255,0.1);
  border: 1px solid rgba(255,255,255,0.18);
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  cursor: pointer;
}

.forgot-link {
  text-align: right;
  font-size: 12px;
  color: rgba(245,197,0,0.85);
  font-weight: 500;
  cursor: pointer;
  margin-top: -6px;
}

.terms-text {
  font-size: 11px;
  color: rgba(255,255,255,0.45);
  text-align: center;
  margin-top: 4px;
  line-height: 1.5;
}
.terms-text span { color: rgba(245,197,0,0.8); font-weight: 500; }

/* ── MAIN APP ── */
.header {
  background: linear-gradient(160deg, var(--blueDeep) 0%, var(--blue) 100%);
  padding: 16px 22px 20px;
  flex-shrink: 0;
}
.header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.header-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}
.header-logo {
  width: 40px; height: 40px;
  border-radius: 50%;
  background: #fff;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 3px 12px rgba(0,0,0,0.3), 0 0 0 2px rgba(245,197,0,0.35);
}
.header-logo img { width: 36px; height: 36px; border-radius: 50%; object-fit: cover; }
.header-name {
  font-family: 'Libre Baskerville', serif;
  font-size: 13px;
  font-weight: 700;
  color: var(--yellow);
  line-height: 1.2;
}
.header-sub {
  font-size: 10px;
  color: rgba(255,255,255,0.55);
  letter-spacing: 1.2px;
  text-transform: uppercase;
}
.header-notif {
  width: 38px; height: 38px;
  background: rgba(255,255,255,0.1);
  border-radius: 12px;
  display: flex; align-items: center; justify-content: center;
  font-size: 18px;
  border: 1px solid rgba(255,255,255,0.15);
  cursor: pointer;
}
.greeting-line { font-size: 12px; color: rgba(255,255,255,0.6); margin-bottom: 3px; }
.header-title {
  font-family: 'Libre Baskerville', serif;
  font-size: 22px;
  font-weight: 700;
  color: #fff;
  line-height: 1.25;
}
.header-title em {
  font-style: normal;
  color: var(--yellow);
}

/* INNER NAV TABS */
.inner-tabs {
  display: flex;
  background: rgba(255,255,255,0.1);
  border-radius: 12px;
  padding: 3px;
  margin-top: 16px;
}
.inner-tab {
  flex: 1;
  padding: 8px 6px;
  border-radius: 9px;
  text-align: center;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  color: rgba(255,255,255,0.55);
  transition: all 0.2s;
}
.inner-tab.active {
  background: var(--yellow);
  color: var(--blueDeep);
}

/* SECTION */
.section { padding: 20px 20px 0; }
.section-row {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 14px;
}
.section-title {
  font-family: 'Libre Baskerville', serif;
  font-size: 17px;
  font-weight: 700;
  color: var(--textDark);
}
.section-link { font-size: 12px; color: var(--blue); font-weight: 600; cursor: pointer; }

/* VERSE OF DAY */
.vod-card {
  background: linear-gradient(135deg, var(--blueDeep) 0%, var(--blue) 100%);
  border-radius: 20px;
  padding: 20px;
  position: relative;
  overflow: hidden;
  margin-bottom: 16px;
}
.vod-card::before {
  content: '"';
  position: absolute;
  top: -15px; left: 10px;
  font-family: 'Libre Baskerville', serif;
  font-size: 110px;
  color: rgba(245,197,0,0.12);
  line-height: 1;
  pointer-events: none;
}
.vod-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: rgba(245,197,0,0.15);
  border: 1px solid rgba(245,197,0,0.35);
  color: var(--yellow);
  font-size: 10px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 8px;
  letter-spacing: 1px;
  text-transform: uppercase;
  margin-bottom: 12px;
}
.vod-verse {
  font-family: 'Libre Baskerville', serif;
  font-size: 14px;
  font-style: italic;
  color: #fff;
  line-height: 1.65;
  margin-bottom: 10px;
}
.vod-ref { font-size: 12px; color: var(--yellow); font-weight: 600; }

/* QUICK ACTIONS */
.quick-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}
.quick-item { display: flex; flex-direction: column; align-items: center; gap: 7px; cursor: pointer; }
.quick-icon {
  width: 54px; height: 54px;
  border-radius: 18px;
  display: flex; align-items: center; justify-content: center;
  font-size: 22px;
}
.qi-blue { background: linear-gradient(135deg, var(--blueDeep), var(--blue)); box-shadow: 0 5px 16px rgba(26,46,160,0.35); }
.qi-yellow { background: linear-gradient(135deg, #C9A000, var(--yellow)); box-shadow: 0 5px 16px rgba(245,197,0,0.35); }
.qi-red { background: linear-gradient(135deg, #990000, var(--red)); box-shadow: 0 5px 16px rgba(204,34,34,0.3); }
.qi-mid { background: linear-gradient(135deg, #1E3AB0, #2A50D0); box-shadow: 0 5px 16px rgba(26,46,160,0.25); }
.quick-label { font-size: 11px; font-weight: 500; color: var(--textMid); text-align: center; line-height: 1.2; }

/* SERMON CARDS */
.sermon-list { display: flex; flex-direction: column; gap: 14px; }
.sermon-card {
  background: #fff;
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 3px 16px rgba(26,46,160,0.08);
  border: 1px solid rgba(26,46,160,0.07);
  cursor: pointer;
}
.sermon-card-top {
  background: linear-gradient(135deg, var(--blueDeep), var(--blue));
  padding: 14px 16px;
  position: relative;
  overflow: hidden;
}
.sermon-card-top::after {
  content: '📖';
  position: absolute;
  right: -4px; bottom: -6px;
  font-size: 50px;
  opacity: 0.08;
}
.sermon-tag-pill {
  display: inline-block;
  background: rgba(245,197,0,0.2);
  border: 1px solid rgba(245,197,0,0.4);
  color: var(--yellow);
  font-size: 9px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 6px;
  letter-spacing: 1px;
  text-transform: uppercase;
  margin-bottom: 8px;
}
.sermon-card-title {
  font-family: 'Libre Baskerville', serif;
  font-size: 15px;
  font-weight: 700;
  color: #fff;
  line-height: 1.35;
  margin-bottom: 4px;
}
.sermon-card-scripture { font-size: 11px; color: rgba(255,255,255,0.6); }
.sermon-card-body { padding: 14px 16px; }
.sermon-card-speaker { font-size: 12px; font-weight: 600; color: var(--textDark); margin-bottom: 3px; }
.sermon-card-meta { font-size: 11px; color: var(--textSoft); margin-bottom: 12px; }
.sermon-notes-preview { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
.note-bullet {
  display: flex; align-items: flex-start; gap: 8px;
  font-size: 12px; color: var(--textMid); line-height: 1.4;
}
.note-dot {
  width: 6px; height: 6px;
  border-radius: 50%;
  background: var(--yellow);
  flex-shrink: 0;
  margin-top: 5px;
}
.sermon-card-footer {
  display: flex; align-items: center; justify-content: space-between;
  padding-top: 12px;
  border-top: 1px solid rgba(26,46,160,0.08);
}
.sc-stat { font-size: 11px; color: var(--textSoft); display: flex; align-items: center; gap: 4px; }
.play-circle {
  width: 36px; height: 36px;
  background: linear-gradient(135deg, var(--blueDeep), var(--blue));
  border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 13px;
  box-shadow: 0 4px 12px rgba(26,46,160,0.35);
}

/* BIBLE SCREEN */
.bible-search {
  background: rgba(255,255,255,0.12);
  border: 1px solid rgba(255,255,255,0.2);
  border-radius: 14px;
  display: flex; align-items: center; gap: 10px;
  padding: 0 14px;
  height: 46px;
  margin-top: 12px;
}
.bible-search input {
  flex: 1; background: none; border: none; outline: none;
  font-size: 13px; color: #fff;
  font-family: 'Plus Jakarta Sans', sans-serif;
}
.bible-search input::placeholder { color: rgba(255,255,255,0.4); }

.theme-chips {
  display: flex; gap: 8px; overflow-x: auto; padding: 16px 20px 0;
  scrollbar-width: none;
}
.theme-chips::-webkit-scrollbar { display: none; }
.chip {
  flex-shrink: 0;
  padding: 6px 14px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  background: #fff;
  color: var(--textMid);
  border: 1px solid rgba(26,46,160,0.12);
  transition: all 0.2s;
}
.chip.active {
  background: var(--blue);
  color: #fff;
  border-color: var(--blue);
  box-shadow: 0 3px 10px rgba(26,46,160,0.3);
}

.bible-list { display: flex; flex-direction: column; gap: 12px; padding: 16px 20px 24px; }
.bible-card {
  background: #fff;
  border-radius: 18px;
  padding: 18px;
  box-shadow: 0 3px 14px rgba(26,46,160,0.07);
  border: 1px solid rgba(26,46,160,0.06);
  cursor: pointer;
}
.bible-card-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.bible-ref {
  font-family: 'Libre Baskerville', serif;
  font-size: 15px;
  font-weight: 700;
  color: var(--blue);
}
.bible-theme-badge {
  background: rgba(245,197,0,0.15);
  border: 1px solid rgba(245,197,0,0.4);
  color: #8A6A00;
  font-size: 10px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 8px;
  letter-spacing: 0.5px;
}
.bible-text {
  font-family: 'Libre Baskerville', serif;
  font-size: 13px;
  font-style: italic;
  color: var(--textDark);
  line-height: 1.7;
  margin-bottom: 12px;
}
.bible-actions { display: flex; gap: 10px; }
.bible-action-btn {
  flex: 1;
  height: 34px;
  border-radius: 10px;
  display: flex; align-items: center; justify-content: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  border: none;
}
.bab-share { background: rgba(26,46,160,0.08); color: var(--blue); }
.bab-copy { background: var(--blue); color: #fff; }

/* EVENTS */
.event-list { display: flex; flex-direction: column; gap: 12px; }
.event-item {
  display: flex; align-items: center; gap: 14px;
  padding: 14px 16px;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 2px 10px rgba(26,46,160,0.07);
  border: 1px solid rgba(26,46,160,0.06);
  cursor: pointer;
}
.event-date-box {
  width: 44px; height: 52px;
  background: linear-gradient(135deg, var(--blueDeep), var(--blue));
  border-radius: 14px;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  flex-shrink: 0; box-shadow: 0 4px 12px rgba(26,46,160,0.3);
}
.event-day { font-size: 18px; font-weight: 700; color: #fff; line-height: 1; }
.event-mon { font-size: 10px; color: rgba(255,255,255,0.7); text-transform: uppercase; letter-spacing: 0.5px; }
.event-info { flex: 1; }
.event-name { font-size: 14px; font-weight: 600; color: var(--textDark); margin-bottom: 3px; }
.event-meta { font-size: 11px; color: var(--textSoft); }
.event-arr { color: var(--blue); font-size: 18px; opacity: 0.6; }

/* GIVE */
.give-card {
  margin: 0 20px;
  background: linear-gradient(135deg, var(--yellow) 0%, var(--yellowLight) 60%, var(--yellow) 100%);
  border-radius: 20px;
  padding: 18px 20px;
  display: flex; align-items: center; gap: 14px;
  box-shadow: 0 8px 24px rgba(245,197,0,0.4);
  cursor: pointer;
}
.give-icon { font-size: 36px; }
.give-content { flex: 1; }
.give-title {
  font-family: 'Libre Baskerville', serif;
  font-size: 17px; font-weight: 700;
  color: var(--blueDeep); margin-bottom: 2px;
}
.give-sub { font-size: 11px; color: rgba(10,21,96,0.65); }
.give-arr { font-size: 20px; color: var(--blueDeep); }

.media-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; padding:0 20px 24px; }
.gallery-tools { padding:0 20px 18px; }
.gallery-tools input { width:100%; border:1px solid rgba(26,46,160,.14); border-radius:12px; padding:12px 14px; background:#fff; color:var(--textDark); outline:none; }
.gallery-tools input:focus { border-color:var(--blue); box-shadow:0 0 0 3px rgba(26,46,160,.09); }
.gallery-filters { display:flex; gap:8px; overflow-x:auto; padding:12px 0 2px; scrollbar-width:thin; }
.gallery-filter { flex:0 0 auto; border:1px solid rgba(26,46,160,.13); border-radius:999px; padding:8px 13px; background:#fff; color:var(--textSoft); font-size:11px; font-weight:700; }
.gallery-filter.active { background:var(--blue); border-color:var(--blue); color:#fff; }
.gallery-albums { padding:0 20px 24px; display:flex; flex-direction:column; gap:24px; }
.gallery-album-heading { display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; color:var(--textDark); }
.gallery-album-heading strong { display:block; font-size:14px; }
.gallery-album-heading small { display:block; margin-top:3px; color:var(--textSoft); font-size:11px; }
.gallery-photo-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
.gallery-photo { min-width:0; padding:0; overflow:hidden; border:1px solid rgba(26,46,160,.1); border-radius:12px; background:#fff; text-align:left; box-shadow:0 3px 12px rgba(26,46,160,.06); }
.gallery-photo img { width:100%; aspect-ratio:1/1; object-fit:cover; display:block; background:#eef1fb; }
.gallery-photo span { display:block; padding:7px 8px; font-size:10px; line-height:1.35; color:var(--textDark); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.gallery-lightbox { position:fixed; inset:0; z-index:9999; display:flex; align-items:center; justify-content:center; padding:24px; background:rgba(3,8,35,.94); }
.gallery-lightbox-content { width:min(900px,100%); max-height:90vh; display:flex; flex-direction:column; align-items:center; gap:12px; color:#fff; }
.gallery-lightbox-content img { max-width:100%; max-height:72vh; object-fit:contain; border-radius:12px; }
.gallery-lightbox-caption { width:100%; display:flex; flex-direction:column; gap:4px; text-align:center; }
.gallery-lightbox-caption strong { font-size:14px; }
.gallery-lightbox-caption span { color:rgba(255,255,255,.7); font-size:12px; }
.gallery-lightbox-content a { color:#ffda55; font-size:12px; font-weight:700; }
.gallery-close { position:absolute; top:16px; right:20px; color:#fff; font-size:36px; line-height:1; padding:6px 12px; }
.media-card { background:#fff; border-radius:14px; overflow:hidden; border:1px solid rgba(26,46,160,0.08); box-shadow:0 3px 14px rgba(26,46,160,0.07); }
.media-card img { width:100%; aspect-ratio:4/3; object-fit:cover; display:block; background:#e9edff; }
.media-image-link, .media-image-card { display:block; text-decoration:none; }
.media-image-link img, .media-image-card img { width:100%; aspect-ratio:3/4; object-fit:contain; display:block; background:#eef1fb; }
.media-image-card img { aspect-ratio:4/3; object-fit:cover; }
.media-image-card { cursor:zoom-in; }
.media-caption { padding:9px 10px; font-size:11px; line-height:1.4; color:var(--textDark); overflow-wrap:anywhere; }
.media-empty { margin:0 20px 20px; padding:18px; border-radius:14px; background:#fff; color:var(--textSoft); font-size:12px; line-height:1.6; }
.home-flyer-strip { display:flex; gap:12px; overflow-x:auto; padding:0 0 8px; scrollbar-width:none; }
.home-flyer-strip::-webkit-scrollbar { display:none; }
.home-flyer-card { flex:0 0 150px; overflow:hidden; border-radius:14px; background:#fff; border:1px solid rgba(26,46,160,.1); box-shadow:0 3px 14px rgba(26,46,160,.08); text-decoration:none; color:var(--textDark); }
.home-flyer-card img { width:100%; height:190px; object-fit:cover; display:block; background:#e9edff; }
.home-flyer-card span { display:block; padding:9px; font-size:10px; line-height:1.4; font-weight:600; }
.album-list { display:flex; flex-direction:column; gap:12px; padding-bottom:8px; }
.album-card { background:#fff; border:1px solid rgba(26,46,160,.09); border-radius:15px; overflow:hidden; box-shadow:0 3px 12px rgba(26,46,160,.06); }
.album-card summary { list-style:none; display:flex; align-items:center; gap:12px; padding:10px; cursor:pointer; }
.album-card summary::-webkit-details-marker { display:none; }
.album-card summary img { width:76px; height:66px; object-fit:cover; border-radius:10px; }
.album-card summary span { flex:1; display:flex; flex-direction:column; gap:4px; color:var(--textDark); font-size:12px; }
.album-card summary small,.download-item small { color:var(--textSoft); font-size:10px; }
.album-card summary b { color:var(--blue); font-size:18px; padding:0 8px; }
.album-card .media-grid { padding:0 10px 12px; }
.media-card video { width:100%; aspect-ratio:4/3; object-fit:cover; display:block; background:#101735; }
.audio-player { min-height:100px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px; padding:12px; }
.audio-player span { font-size:28px; }
.audio-player audio { width:100%; }
.download-item { min-height:110px; padding:16px 12px; display:flex; flex-direction:column; align-items:flex-start; justify-content:center; gap:8px; text-decoration:none; color:var(--textDark); overflow-wrap:anywhere; }
.download-item span { font-size:25px; }
.download-item strong { font-size:12px; }

/* BOTTOM NAV */
.bottom-nav {
  height: 80px;
  background: #fff;
  border-top: 1px solid rgba(26,46,160,0.1);
  display: flex;
  align-items: flex-start;
  padding-top: 10px;
  box-shadow: 0 -4px 20px rgba(26,46,160,0.06);
  flex-shrink: 0;
}
.nav-item {
  flex: 1; display: flex; flex-direction: column; align-items: center;
  gap: 4px; cursor: pointer; padding: 2px 0; position: relative;
}
.nav-icon-wrap {
  width: 42px; height: 32px;
  display: flex; align-items: center; justify-content: center;
  border-radius: 12px;
  font-size: 20px;
  transition: all 0.2s;
}
.nav-item.active .nav-icon-wrap { background: rgba(26,46,160,0.1); }
.nav-lbl { font-size: 10px; font-weight: 500; color: #8090C0; }
.nav-item.active .nav-lbl { color: var(--blue); font-weight: 700; }

.spacer { height: 28px; }

@keyframes slideUp {
  from { opacity: 0; transform: translateY(30px); }
  to { opacity: 1; transform: translateY(0); }
}
.auth-screen > * { animation: slideUp 0.5s ease both; }
.auth-logo-wrap { animation-delay: 0s; }
.auth-tabs { animation-delay: 0.08s; }
.auth-form { animation-delay: 0.14s; }
`;

const NAV_ITEMS = [
  { id: "home",   icon: "🏠", label: "Home" },
  { id: "bible",  icon: "📖", label: "Bible" },
  { id: "sermon", icon: "🎙️", label: "Sermons" },
  { id: "events", icon: "📅", label: "Events" },
  { id: "media", icon: "🖼️", label: "Media" },
  { id: "profile",icon: "👤", label: "Profile" },
];

export default function App() {
  const [authMode, setAuthMode] = useState("welcome"); // 'welcome'|'signin'|'signup'|'app'
  const [tab, setTab]   = useState("signin");
  const [mainTab, setMainTab] = useState("home");
  const [innerTab, setInnerTab] = useState("sermons");
  const [bibleTheme, setBibleTheme] = useState("All");
  const [bibleSearch, setBibleSearch] = useState("");
  const [form, setForm] = useState({ name:"", email:"", password:"", confirm:"" });
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [memberProfile, setMemberProfile] = useState(null);
  const [liveEvents, setLiveEvents] = useState([]);
  const [liveSermons, setLiveSermons] = useState([]);
  const [flyerFiles, setFlyerFiles] = useState([]);
  const [flyerGroups, setFlyerGroups] = useState({ programme: [], birthday: [], other: [] });
  const [flyerSorting, setFlyerSorting] = useState(false);
  const [flyerClassifying, setFlyerClassifying] = useState(false);
  const [flyerClassifyMessage, setFlyerClassifyMessage] = useState("");
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [gallerySearch, setGallerySearch] = useState("");
  const [galleryFilter, setGalleryFilter] = useState("All photos");
  const [activePhoto, setActivePhoto] = useState(null);
  const [videoFiles, setVideoFiles] = useState([]);
  const [audioFiles, setAudioFiles] = useState([]);
  const [resourceFiles, setResourceFiles] = useState([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaError, setMediaError] = useState("");
  const [contentLoading, setContentLoading] = useState(false);
  const [contentError, setContentError] = useState("");
  const eventDate = (event) => {
    const raw = event?.event_date ? `${event.event_date}T12:00:00` : event?.starts_at;
    const parsed = raw ? new Date(raw) : null;
    return parsed && !Number.isNaN(parsed.getTime()) ? parsed : null;
  };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const upcomingEvents = liveEvents.filter((event) => { const date = eventDate(event); return date && date >= today; }).sort((a, b) => eventDate(a) - eventDate(b));
  const pastEvents = liveEvents.filter((event) => { const date = eventDate(event); return date && date < today; }).sort((a, b) => eventDate(b) - eventDate(a));

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setAuthMessage(error.message);
      if (data && data.session) { setCurrentUser(data.session.user); setAuthMode("app"); }
    });
    const result = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session ? session.user : null);
      setAuthMode(session ? "app" : "welcome");
    });
    return () => result.data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !currentUser) {
      setMemberProfile(null);
      setLiveEvents([]);
      setLiveSermons([]);
      setFlyerFiles([]);
      setGalleryFiles([]);
      setVideoFiles([]);
      setAudioFiles([]);
      setResourceFiles([]);
      return;
    }
    let active = true;
    const loadAssemblyData = async () => {
      setContentLoading(true);
      setContentError("");
      const [profileResult, eventsResult, sermonsResult] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", currentUser.id).maybeSingle(),
        supabase.from("events").select("*").eq("published", true).order("starts_at", { ascending: true }).limit(20),
        supabase.from("sermons").select("*").eq("published", true).order("sermon_date", { ascending: false }).limit(20),
      ]);
      if (!active) return;
      if (profileResult.error) setContentError(profileResult.error.message);
      else setMemberProfile(profileResult.data || null);
      if (eventsResult.error) setContentError((previous) => previous || eventsResult.error.message);
      else setLiveEvents(eventsResult.data || []);
      if (sermonsResult.error) setContentError((previous) => previous || sermonsResult.error.message);
      else setLiveSermons(sermonsResult.data || []);
      setContentLoading(false);
    };
    const loadAssemblyMedia = async () => {
      setMediaLoading(true);
      setMediaError("");
      const bucket = supabase.storage.from("flyers");
      const [flyersResult, galleryResult, videosResult, audioResult, resourcesResult] = await Promise.all([
        bucket.list("", { limit: 200, sortBy: { column: "created_at", order: "desc" } }),
        bucket.list("gallery", { limit: 500, sortBy: { column: "created_at", order: "desc" } }),
        bucket.list("videos", { limit: 200, sortBy: { column: "created_at", order: "desc" } }),
        bucket.list("audio", { limit: 200, sortBy: { column: "created_at", order: "desc" } }),
        bucket.list("resources", { limit: 200, sortBy: { column: "created_at", order: "desc" } }),
      ]);
      if (!active) return;
      const galleryMetadataResult = await supabase.from("gallery").select("id,title,programme,album_id,image_url,created_at").order("created_at", { ascending: false }).limit(500);
      if (!active) return;
      if (flyersResult.error || galleryResult.error) setMediaError(flyersResult.error?.message || galleryResult.error?.message || "Media could not be loaded.");
      const toMedia = (items, prefix = "") => (items || []).filter((item) => item && item.id && item.name && !item.name.startsWith(".")).map((item) => {
        const path = prefix ? prefix + "/" + item.name : item.name;
        const { data } = bucket.getPublicUrl(path);
        return { path, name: item.name, url: data.publicUrl, created_at: item.created_at || null };
      });
      const loadedFlyers = toMedia(flyersResult.data).filter((file) => /\.(jpe?g|png|webp|gif)$/i.test(file.name));
      setFlyerFiles(loadedFlyers);
      setFlyerSorting(true);
      const storageGallery = toMedia(galleryResult.data, "gallery");
      const metadataGallery = !galleryMetadataResult.error && Array.isArray(galleryMetadataResult.data)
        ? galleryMetadataResult.data.filter((row) => row.image_url).map((row) => ({
            path: String(row.id), name: row.title || row.programme || "Assembly photograph",
            url: row.image_url, created_at: row.created_at || null,
            title: row.title || "", programme: row.programme || "", album_id: row.album_id || null
          }))
        : [];
      setGalleryFiles(metadataGallery.length ? metadataGallery : storageGallery);
      setVideoFiles(toMedia(videosResult.data, "videos"));
      setAudioFiles(toMedia(audioResult.data, "audio"));
      setResourceFiles(toMedia(resourcesResult.data, "resources"));
      setMediaLoading(false);

      // Flyer categories are persisted in Supabase. Normal visits never run OCR.
      const { data: savedCategories, error: categoryError } = await supabase
        .from("flyer_categories").select("path, category").in("path", loadedFlyers.map((file) => file.path));
      if (categoryError) {
        setMediaError((previous) => previous || "Flyer categories are not ready yet. Ask an administrator to complete the setup.");
      }
      const savedByPath = new Map((savedCategories || []).map((row) => [row.path, row.category]));
      const classifyName = (file) => {
        const name = file.name.toLowerCase().replace(/[_-]+/g, " ");
        if (/birthday|bday|born day/.test(name)) return "birthday";
        if (/programme|program|service|meeting|prayer|convention|crusade|launch|conference|retreat|worship|evangelism|youth|women|men|children/.test(name)) return "programme";
        return "other";
      };
      const makeCard = (file, category) => ({
        ...file,
        displayTitle: category === "birthday" ? "Birthday Card" : category === "programme" ? "Church Programme" : "Assembly Flyer"
      });
      const groups = { programme: [], birthday: [], other: [] };
      loadedFlyers.forEach((file) => {
        const category = savedByPath.get(file.path) || classifyName(file);
        groups[category].push(makeCard(file, category));
      });
      setFlyerGroups(groups);
      setFlyerSorting(false);
    };
    loadAssemblyData();
    loadAssemblyMedia();
    return () => { active = false; };
  }, [currentUser]);

  const handleSignIn = async () => {
    setAuthMessage("");
    if (!isSupabaseConfigured) { setAuthMessage("Account access is not configured yet. Please try again later."); return; }
    if (!form.email.trim() || !form.password) { setAuthMessage("Enter your email address and password."); return; }
    setAuthBusy(true);
    const result = await supabase.auth.signInWithPassword({ email: form.email.trim(), password: form.password });
    setAuthBusy(false);
    if (result.error) { setAuthMessage(result.error.message); return; }
    setCurrentUser(result.data.user);
    setAuthMode("app");
  };

  const handleSignUp = async () => {
    setAuthMessage("");
    if (!isSupabaseConfigured) { setAuthMessage("Account registration is not configured yet. Please try again later."); return; }
    if (!form.name.trim() || !form.email.trim() || !form.password) { setAuthMessage("Complete your name, email address and password."); return; }
    if (form.password.length < 8) { setAuthMessage("Use a password with at least 8 characters."); return; }
    if (form.password !== form.confirm) { setAuthMessage("Your passwords do not match."); return; }
    setAuthBusy(true);
    const result = await supabase.auth.signUp({ email: form.email.trim(), password: form.password, options: { data: { full_name: form.name.trim() } } });
    setAuthBusy(false);
    if (result.error) { setAuthMessage(result.error.message); return; }
    if (result.data.session) { setCurrentUser(result.data.user); setAuthMode("app"); }
    else setAuthMessage("Registration received. Check your email to confirm your account before signing in.");
  };

  const handleSignOut = async () => {
    if (!supabase) { setAuthMode("welcome"); return; }
    const result = await supabase.auth.signOut();
    if (result.error) { setAuthMessage(result.error.message); return; }
    setCurrentUser(null);
    setAuthMode("welcome");
  };

  const filteredBible = BIBLE_PASSAGES.filter(p => {
    const matchTheme = bibleTheme === "All" || p.theme === bibleTheme;
    const matchSearch = bibleSearch === "" ||
      p.text.toLowerCase().includes(bibleSearch.toLowerCase()) ||
      p.ref.toLowerCase().includes(bibleSearch.toLowerCase());
    return matchTheme && matchSearch;
  });

  const handleClassifyFlyers = async () => {
    if (!supabase || memberProfile?.role !== "admin" || flyerClassifying) return;
    setFlyerClassifying(true);
    setFlyerClassifyMessage("Reading and saving flyer categories…");
    const birthdayWords = /happy birthday|birthday|born day|birthday wishes|many happy returns|another year older|celebrat(?:e|ing|ion).{0,35}birth/i;
    const programmeWords = /programme|program|church service|worship service|prayer meeting|all night|convention|crusade|conference|retreat|launch|fellowship|youth week|women.?s ministry|men.?s ministry|evangelism|bible study|thanksgiving/i;
    const classifyName = (file) => {
      const name = file.name.toLowerCase().replace(/[_-]+/g, " ");
      if (/birthday|bday|born day/.test(name)) return "birthday";
      if (/programme|program|service|meeting|prayer|convention|crusade|launch|conference|retreat|worship|evangelism|youth|women|men|children/.test(name)) return "programme";
      return "other";
    };
    let worker = null;
    let saved = 0;
    try {
      const { data: existing, error: readError } = await supabase.from("flyer_categories").select("path");
      if (readError) throw readError;
      const known = new Set((existing || []).map((row) => row.path));
      const pending = flyerFiles.filter((file) => !known.has(file.path));
      if (!pending.length) {
        setFlyerClassifyMessage("All current flyers are already classified. New flyers will appear here for classification.");
        return;
      }
      worker = await createWorker("eng");
      for (const file of pending) {
        let category = classifyName(file);
        try {
          const result = await worker.recognize(file.url);
          const cardText = (result?.data?.text || "").replace(/\s+/g, " ")
          if (birthdayWords.test(cardText)) category = "birthday";
          else if (programmeWords.test(cardText)) category = "programme";
        } catch {
          // Preserve the filename-based category if OCR cannot read an image.
        }
        const { error: saveError } = await supabase.from("flyer_categories").upsert({
          path: file.path, category, classified_at: new Date().toISOString()
        }, { onConflict: "path" });
        if (saveError) throw saveError;
        saved += 1;
        const card = { ...file, displayTitle: category === "birthday" ? "Birthday Card" : category === "programme" ? "Church Programme" : "Assembly Flyer" };
        setFlyerGroups((previous) => {
          const next = {
            programme: previous.programme.filter((item) => item.path !== file.path),
            birthday: previous.birthday.filter((item) => item.path !== file.path),
            other: previous.other.filter((item) => item.path !== file.path),
          };
          next[category].push(card);
          return next;
        });
        setFlyerClassifyMessage(`Saved ${saved} of ${pending.length} new flyer categories…`);
      }
      setFlyerClassifyMessage(`Finished. Saved categories for ${saved} flyer(s). Future visits will load these saved categories without OCR.`);
    } catch (error) {
      setFlyerClassifyMessage("Could not finish flyer classification: " + (error?.message || "Unknown error"));
    } finally {
      if (worker) await worker.terminate();
      setFlyerClassifying(false);
    }
  };

  /* ── AUTH VIEW ── */
  const AuthView = () => (
    <div className="auth-screen">
      <div className="auth-logo-wrap">
        <span className="brand-mark" aria-label="NIC Assembly">✝</span>
      </div>
      <div className="auth-church-name">The Church of Pentecost</div>
      <div className="auth-assembly">NIC Assembly</div>

      {authMessage && <div role="alert" style={{width:"100%",maxWidth:340,margin:"12px auto",padding:"11px 13px",borderRadius:12,background:"rgba(255,255,255,0.14)",color:"#fff",fontSize:12,lineHeight:1.5}}>{authMessage}</div>}

      <div className="auth-tabs">
        <div className={`auth-tab ${tab === "signin" ? "active" : ""}`}
          onClick={() => setTab("signin")}>Sign In</div>
        <div className={`auth-tab ${tab === "signup" ? "active" : ""}`}
          onClick={() => setTab("signup")}>Sign Up</div>
      </div>

      {tab === "signin" ? (
        <div className="auth-form">
          <div>
            <div className="field-label">Email Address</div>
            <div className="field-wrap">
              <span className="field-icon">✉️</span>
              <input type="email" placeholder="your@email.com"
                value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
            </div>
          </div>
          <div>
            <div className="field-label">Password</div>
            <div className="field-wrap">
              <span className="field-icon">🔒</span>
              <input type="password" placeholder="Enter your password"
                value={form.password} onChange={e => setForm({...form, password: e.target.value})} />
            </div>
          </div>
          <div className="forgot-link" onClick={async () => { if (!isSupabaseConfigured) { setAuthMessage("Account access is not configured yet."); return; } if (!form.email.trim()) { setAuthMessage("Enter your email address first."); return; } const result = await supabase.auth.resetPasswordForEmail(form.email.trim()); setAuthMessage(result.error ? result.error.message : "Password reset instructions have been sent if the account exists."); }}>Forgot password?</div>
          <button className="auth-btn" disabled={authBusy} onClick={handleSignIn}>
            {authBusy ? "Please wait…" : "Sign In →"}
          </button>
          <div className="divider-row">
            <div className="divider-line" /><div className="divider-text">or continue with</div><div className="divider-line" />
          </div>
          <div className="social-row">
            <div className="social-btn">🌐 Google</div>
            <div className="social-btn">📘 Facebook</div>
          </div>
          <div className="terms-text">
            By signing in you agree to our <span>Terms of Service</span> and <span>Privacy Policy</span>
          </div>
        </div>
      ) : (
        <div className="auth-form">
          <div>
            <div className="field-label">Full Name</div>
            <div className="field-wrap">
              <span className="field-icon">👤</span>
              <input type="text" placeholder="e.g. Kofi Mensah"
                value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
            </div>
          </div>
          <div>
            <div className="field-label">Email Address</div>
            <div className="field-wrap">
              <span className="field-icon">✉️</span>
              <input type="email" placeholder="your@email.com"
                value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
            </div>
          </div>
          <div>
            <div className="field-label">Phone Number</div>
            <div className="field-wrap">
              <span className="field-icon">📞</span>
              <input type="tel" placeholder="+233 XX XXX XXXX" />
            </div>
          </div>
          <div>
            <div className="field-label">Password</div>
            <div className="field-wrap">
              <span className="field-icon">🔒</span>
              <input type="password" placeholder="Create a strong password"
                value={form.password} onChange={e => setForm({...form, password: e.target.value})} />
            </div>
          </div>
          <div>
            <div className="field-label">Confirm Password</div>
            <div className="field-wrap">
              <span className="field-icon">✅</span>
              <input type="password" placeholder="Repeat your password"
                value={form.confirm} onChange={e => setForm({...form, confirm: e.target.value})} />
            </div>
          </div>
          <button className="auth-btn" disabled={authBusy} onClick={handleSignUp}>
            {authBusy ? "Creating account…" : "Create Account →"}
          </button>
          <div className="terms-text">
            By registering you agree to our <span>Terms of Service</span> and <span>Privacy Policy</span>
          </div>
        </div>
      )}
    </div>
  );

  /* ── HEADER ── */
  const Header = ({ children }) => (
    <div className="header">
      <div className="header-top">
        <div className="header-brand">
          <div className="header-logo">
            <span className="brand-mark" aria-label="NIC Assembly">✝</span>
          </div>
          <div>
            <div className="header-name">The Church of Pentecost</div>
            <div className="header-sub">NIC Assembly</div>
          </div>
        </div>
        <div className="header-notif">🔔</div>
      </div>
      {children}
    </div>
  );

  /* ── HOME SCREEN ── */
  const HomeScreen = () => (
    <>
      <Header>
        <div className="greeting-line">Welcome back, {(memberProfile?.full_name || currentUser?.user_metadata?.full_name || currentUser?.email?.split("@")[0] || "Member")} 👋</div>
        <div className="header-title">Grow in <em>Faith</em> &amp; <em>Spirit</em></div>
      </Header>
      <div className="scroll">
        {/* VOD */}
        <div className="section">
          <div className="vod-card">
            <div className="vod-tag">✨ Verse of the Day</div>
            <div className="vod-verse">
              "For I know the plans I have for you, declares the Lord — plans to prosper you and not to harm you, plans to give you hope and a future."
            </div>
            <div className="vod-ref">Jeremiah 29:11</div>
          </div>
        </div>

        {/* QUICK GRID */}
        <div className="section">
          <div className="section-row">
            <div className="section-title">Quick Access</div>
          </div>
          <div className="quick-grid">
            {[
              { icon:"🎙️", label:"Sermons",  cls:"qi-blue" },
              { icon:"📖",  label:"Bible",    cls:"qi-yellow" },
              { icon:"🙏",  label:"Prayer",   cls:"qi-red" },
              { icon:"💰",  label:"Give",     cls:"qi-mid" },
              { icon:"📅",  label:"Events",   cls:"qi-blue" },
              { icon:"👥",  label:"Members",  cls:"qi-yellow" },
              { icon:"📣",  label:"Bulletin", cls:"qi-mid" },
              { icon:"🎵",  label:"Worship",  cls:"qi-red" },
            ].map((q, i) => (
              <div className="quick-item" key={i}>
                <div className={`quick-icon ${q.cls}`}>{q.icon}</div>
                <div className="quick-label">{q.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* GIVE CTA */}
        <div className="section" style={{paddingTop: 20}}>
          <div className="give-card">
            <div className="give-icon">💝</div>
            <div className="give-content">
              <div className="give-title">Give &amp; Support</div>
              <div className="give-sub">Tithe · Offering · Thanksgiving</div>
            </div>
            <div className="give-arr">›</div>
          </div>
        </div>

        {/* LATEST PROGRAMME FLYERS */}
        <div className="section" style={{paddingTop:20}}>
          <div className="section-row">
            <div className="section-title">Latest Programme Flyers</div>
            <div className="section-link" onClick={() => setMainTab("media")}>View all →</div>
          </div>
          {mediaLoading && <div className="media-empty">Loading programme flyers…</div>}
          {!mediaLoading && flyerFiles.length > 0 && (
            <div className="home-flyer-strip">
              {flyerFiles.slice(0,4).map((file) => (
                <a href={file.url} target="_blank" rel="noreferrer" className="home-flyer-card" key={file.path} aria-label="Open programme flyer">
                  <img src={file.url} alt="NIC Assembly programme flyer" loading="lazy" />
                  <span>NIC Assembly Programme</span>
                </a>
              ))}
            </div>
          )}
          {!mediaLoading && flyerFiles.length === 0 && <div className="media-empty">New programme flyers will appear here when uploaded to the Flyers library.</div>}
        </div>

        {/* EVENTS */}
        <div className="section" style={{paddingTop: 20}}>
          <div className="section-row">
            <div className="section-title">Upcoming Events</div>
            <div className="section-link">See all →</div>
          </div>
          <div className="event-list">
            {contentLoading && <div className="event-meta">Loading events…</div>}
            {!contentLoading && upcomingEvents.slice(0, 3).map((event) => {
              const date = eventDate(event);
              const validDate = !!date;
              const day = validDate ? date.toLocaleDateString("en-GB", { day:"2-digit" }) : "—";
              const mon = validDate ? date.toLocaleDateString("en-GB", { month:"short" }) : "";
              const time = event.event_time || (validDate ? date.toLocaleTimeString("en-GB", { hour:"2-digit", minute:"2-digit" }) : "");
              return (
                <div className="event-item" key={event.id}>
                  <div className="event-date-box">
                    <div className="event-day">{day}</div>
                    <div className="event-mon">{mon}</div>
                  </div>
                  <div className="event-info">
                    <div className="event-name">{event.title}</div>
                    <div className="event-meta">{[time, event.location].filter(Boolean).join(" · ")}</div>
                  </div>
                  <div className="event-arr">›</div>
                </div>
              );
            })}
            {!contentLoading && upcomingEvents.length === 0 && <div className="event-meta">No upcoming events at the moment.</div>}
          </div>
        </div>
        <div className="spacer" />
      </div>
    </>
  );

  /* ── BIBLE SCREEN ── */
  const BibleScreen = () => (
    <>
      <Header>
        <div className="header-title">📖 Bible <em>Reader</em></div>
        <div className="bible-search">
          <span style={{fontSize:16}}>🔍</span>
          <input placeholder="Search verse, book or theme…"
            value={bibleSearch} onChange={e => setBibleSearch(e.target.value)} />
        </div>
      </Header>
      <div className="scroll">
        <div className="theme-chips">
          {THEMES.map(t => (
            <div key={t} className={`chip ${bibleTheme === t ? "active" : ""}`}
              onClick={() => setBibleTheme(t)}>{t}</div>
          ))}
        </div>
        <div className="bible-list">
          {filteredBible.map((p, i) => (
            <div className="bible-card" key={i}>
              <div className="bible-card-top">
                <div className="bible-ref">{p.ref}</div>
                <div className="bible-theme-badge">{p.theme}</div>
              </div>
              <div className="bible-text">"{p.text}"</div>
              <div className="bible-actions">
                <button className="bible-action-btn bab-share">📤 Share</button>
                <button className="bible-action-btn bab-copy">📋 Copy</button>
              </div>
            </div>
          ))}
          {filteredBible.length === 0 && (
            <div style={{textAlign:"center", padding:"32px 0", color: B.textSoft}}>
              No verses found. Try a different search or theme.
            </div>
          )}
        </div>
      </div>
    </>
  );

  /* ── SERMONS SCREEN ── */
  const SermonsScreen = () => (
    <>
      <Header>
        <div className="header-title">🎙️ Sermon <em>Notes</em></div>
        <div className="inner-tabs">
          <div className={`inner-tab ${innerTab==="sermons"?"active":""}`} onClick={()=>setInnerTab("sermons")}>Sermons</div>
          <div className={`inner-tab ${innerTab==="notes"?"active":""}`} onClick={()=>setInnerTab("notes")}>My Notes</div>
          <div className={`inner-tab ${innerTab==="saved"?"active":""}`} onClick={()=>setInnerTab("saved")}>Saved</div>
        </div>
      </Header>
      <div className="scroll">
        <div className="section">
          <div className="sermon-list" style={{paddingBottom: 28}}>
            {(liveSermons.length ? liveSermons.map((sermon) => ({
              id: sermon.id, title: sermon.title, speaker: sermon.speaker || "NIC Assembly",
              scripture: sermon.scripture || "", date: sermon.sermon_date ? new Date(sermon.sermon_date).toLocaleDateString() : "",
              tag: sermon.category || "Sermon", duration: sermon.duration_minutes ? sermon.duration_minutes + " min" : "",
              notes: Array.isArray(sermon.notes) ? sermon.notes : [], source: "NIC Assembly"
            })) : []).map((s) => (
              <div className="sermon-card" key={s.id}>
                <div className="sermon-card-top">
                  <div className="sermon-tag-pill">{s.tag}</div>
                  <div className="sermon-card-title">{s.title}</div>
                  <div className="sermon-card-scripture">📖 {s.scripture}</div>
                </div>
                <div className="sermon-card-body">
                  <div className="sermon-card-speaker">{s.speaker}</div>
                  <div className="sermon-card-meta">{s.date} · {s.source}</div>
                  <div className="sermon-notes-preview">
                    {s.notes.slice(0, 3).map((note, ni) => (
                      <div className="note-bullet" key={ni}>
                        <div className="note-dot" />
                        <span>{note}</span>
                      </div>
                    ))}
                    {s.notes.length > 3 && (
                      <div style={{fontSize:11, color: B.blue, fontWeight:600, paddingLeft:14, cursor:"pointer"}}>
                        +{s.notes.length - 3} more notes →
                      </div>
                    )}
                  </div>
                  <div className="sermon-card-footer">
                    <div style={{display:"flex", gap:14}}>
                      <div className="sc-stat">⏱ {s.duration}</div>
                      <div className="sc-stat">🔖 Save</div>
                      <div className="sc-stat">📤 Share</div>
                    </div>
                    <div className="play-circle">▶</div>
                  </div>
                </div>
              </div>
            ))}
            {!contentLoading && liveSermons.length === 0 && <div className="event-meta" style={{padding:16}}>{contentError ? "Sermons are temporarily unavailable." : "No published sermons yet."}</div>}
          </div>
        </div>
      </div>
    </>
  );

  /* ── EVENTS SCREEN ── */
  const EventsScreen = () => (
    <>
      <Header>
        <div className="header-title">📅 Church <em>Events</em></div>
      </Header>
      <div className="scroll">
        <div className="section">
          {contentLoading && <div className="event-meta" style={{padding:16}}>Loading events…</div>}
          <div className="section-row"><div className="section-title">Upcoming Events</div></div>
          {upcomingEvents.map((event) => {
            const date = eventDate(event);
            const day = date ? date.toLocaleDateString("en-GB", {day:"2-digit"}) : "—";
            const mon = date ? date.toLocaleDateString("en-GB", {month:"short"}) : "";
            const time = event.event_time || "";
            return (
              <div className="event-item" key={event.id} style={{marginBottom:12}}>
                <div className="event-date-box">
                  <div className="event-day">{day}</div>
                  <div className="event-mon">{mon}</div>
                </div>
                <div className="event-info">
                  <div className="event-name">{event.title}</div>
                  <div className="event-meta">{[time, event.location].filter(Boolean).join(" · ")}</div>
                  {event.description && <div style={{fontSize:11, color:B.textSoft, marginTop:4, lineHeight:1.4}}>{event.description}</div>}
                </div>
              </div>
            );
          })}
          {!contentLoading && upcomingEvents.length === 0 && <div className="event-meta" style={{padding:"4px 0 16px"}}>No upcoming events at the moment.</div>}
          <div className="section-row" style={{marginTop:24}}><div className="section-title">Past Events</div></div>
          {pastEvents.map((event) => {
            const date = eventDate(event);
            const day = date ? date.toLocaleDateString("en-GB", {day:"2-digit"}) : "—";
            const mon = date ? date.toLocaleDateString("en-GB", {month:"short"}) : "";
            const time = event.event_time || "";
            return (
              <div className="event-item" key={event.id} style={{marginBottom:12, opacity:0.88}}>
                <div className="event-date-box">
                  <div className="event-day">{day}</div>
                  <div className="event-mon">{mon}</div>
                </div>
                <div className="event-info">
                  <div className="event-name">{event.title}</div>
                  <div className="event-meta">{[time, event.location].filter(Boolean).join(" · ")}</div>
                  {event.description && <div style={{fontSize:11, color:B.textSoft, marginTop:4, lineHeight:1.4}}>{event.description}</div>}
                </div>
                <div className="event-meta" style={{fontSize:10, fontWeight:700}}>PAST</div>
              </div>
            );
          })}
          {!contentLoading && pastEvents.length === 0 && <div className="event-meta" style={{padding:"4px 0 16px"}}>No past events to show.</div>}
          {!contentLoading && liveEvents.length === 0 && contentError && <div className="event-meta" style={{padding:16}}>Events are temporarily unavailable.</div>}
        </div>
        <div className="spacer" />
      </div>
    </>
  );

  /* ── MEDIA SCREEN ── */
  const MediaScreen = () => {
    const labelFor = (file) => file.displayTitle || "Assembly media";
    const galleryCategories = [...new Set(galleryFiles.map((file) => file.programme || file.title).filter(Boolean))].sort((a,b) => a.localeCompare(b));
    const normalizedSearch = gallerySearch.trim().toLowerCase();
    const visibleGalleryFiles = galleryFiles.filter((file) => {
      const category = file.programme || file.title || "Assembly photographs";
      const matchesCategory = galleryFilter === "All photos" || category === galleryFilter;
      const matchesSearch = !normalizedSearch || [file.title, file.programme, file.name].filter(Boolean).join(" ").toLowerCase().includes(normalizedSearch);
      return matchesCategory && matchesSearch;
    });
    const groupedGallery = visibleGalleryFiles.reduce((acc, file) => {
      const key = file.programme || file.title || "Assembly photographs";
      (acc[key] ||= []).push(file);
      return acc;
    }, {});
    const albums = Object.entries(groupedGallery).sort((a,b) => (b[1][0]?.created_at || "").localeCompare(a[1][0]?.created_at || ""));
    const PhotoAlbums = () => <div className="section">
      <div className="section-row"><div className="section-title">NIC Assembly Photo Gallery</div><div className="event-meta">{visibleGalleryFiles.length} photos</div></div>
      <div className="gallery-tools">
        <input aria-label="Search gallery" value={gallerySearch} onChange={(event) => setGallerySearch(event.target.value)} placeholder="Search photos or programmes…"/>
        <div className="gallery-filters">
          {["All photos", ...galleryCategories].map((category) => <button type="button" key={category} className={galleryFilter === category ? "gallery-filter active" : "gallery-filter"} onClick={() => setGalleryFilter(category)}>{category}</button>)}
        </div>
      </div>
      {albums.length ? <div className="gallery-albums">{albums.map(([key, files]) => (
        <section className="gallery-album" key={key}>
          <div className="gallery-album-heading"><div><strong>{key}</strong><small>{files.length} {files.length === 1 ? "photograph" : "photographs"}</small></div></div>
          <div className="gallery-photo-grid">{files.map((file, index) => <button type="button" className="gallery-photo" key={file.path || file.url} onClick={() => setActivePhoto({ ...file, group: key, index, photos: files })} aria-label={"Open photo: " + (file.title || key)}><img src={file.url} alt={file.title || key} loading="lazy"/><span>{file.title || key}</span></button>)}</div>
        </section>
      ))}</div> : <div className="media-empty">{galleryFiles.length ? "No photographs match your search. Try another programme or search term." : "Photo albums will appear here when photographs are added to the gallery."}</div>}
      {activePhoto && <div className="gallery-lightbox" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={() => setActivePhoto(null)}>
        <button type="button" className="gallery-close" onClick={() => setActivePhoto(null)} aria-label="Close photo viewer">×</button>
        <div className="gallery-lightbox-content" onClick={(event) => event.stopPropagation()}>
          <img src={activePhoto.url} alt={activePhoto.title || activePhoto.group || "NIC Assembly photograph"}/>
          <div className="gallery-lightbox-caption"><strong>{activePhoto.title || activePhoto.group}</strong><span>{activePhoto.programme || activePhoto.group}</span></div>
          <a href={activePhoto.url} target="_blank" rel="noreferrer">Open original photo ↗</a>
        </div>
      </div>}
    </div>;
    const FlyerSection = ({title, files, emptyText}) => <div className="section">
      <div className="section-row"><div className="section-title">{title}</div><div className="event-meta">{files.length} cards</div></div>
      {files.length ? <div className="media-grid">{files.map(file => <a className="media-card media-image-link" href={file.url} target="_blank" rel="noreferrer" key={file.path} aria-label={title + " image"}><img src={file.url} alt={title} loading="lazy"/></a>)}</div> : <div className="media-empty">{emptyText}</div>}
    </div>;
    const FileSection = ({title, files, emptyText, kind}) => <div className="section">
      <div className="section-row"><div className="section-title">{title}</div><div className="event-meta">{files.length} items</div></div>
      {files.length ? <div className="media-grid">{files.map(file => <div className="media-card" key={file.path}>
        {kind === "video" ? <video src={file.url} controls preload="metadata"/> : kind === "audio" ? <div className="audio-player"><span>🎧</span><audio src={file.url} controls preload="metadata"/></div> : <a className="download-item" href={file.url} target="_blank" rel="noreferrer" download><span>📄</span><strong>{file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ")}</strong><small>Open / download resource ↗</small></a>}
      </div>)}</div> : <div className="media-empty">{emptyText}</div>}
    </div>;
    return <><Header><div className="header-title">🖼️ Assembly <em>Media</em></div><div className="event-meta" style={{color:"rgba(255,255,255,.7)",marginTop:5}}>Flyers, photo albums, videos, audio and downloads</div></Header><div className="scroll">
      {mediaLoading && <div className="media-empty">Loading your existing Supabase media…</div>}
      {mediaError && <div className="media-empty">The existing media could not be listed. Storage listing permission may be missing. ({mediaError})</div>}
      {!mediaLoading && <>
        {memberProfile?.role === "admin" && <div className="section">
          <button className="auth-btn" style={{marginTop:0}} onClick={handleClassifyFlyers} disabled={flyerClassifying}>
            {flyerClassifying ? "Classifying new flyers…" : "Classify new flyers"}
          </button>
          {flyerClassifyMessage && <div className="media-empty" role="status">{flyerClassifyMessage}</div>}
        </div>}
        <FlyerSection title="Programme Flyers" files={flyerGroups.programme} emptyText="No programme flyers found."/>
        <FlyerSection title="Birthday Card Flyers" files={flyerGroups.birthday} emptyText="No birthday cards found."/>
        <FlyerSection title="Other Flyers" files={flyerGroups.other} emptyText="Other assembly flyers will appear here."/>
        <PhotoAlbums/>
        <FileSection title="Videos" files={videoFiles} emptyText="No videos have been added yet. Add video files to the flyers/videos folder in Supabase Storage." kind="video"/>
        <FileSection title="Audio Messages & Worship" files={audioFiles} emptyText="No audio files have been added yet. Add MP3 or audio files to the flyers/audio folder in Supabase Storage." kind="audio"/>
        <FileSection title="Resources & Downloads" files={resourceFiles} emptyText="No resources have been added yet. Add PDF or document files to the flyers/resources folder in Supabase Storage." kind="resource"/>
      </>}
      <div className="spacer" /></div></>;
  };

  /* ── PROFILE SCREEN ── */
  const ProfileScreen = () => (
    <>
      <Header>
        <div className="header-title">👤 My <em>Profile</em></div>
      </Header>
      <div className="scroll">
        <div style={{padding:"24px 20px", display:"flex", flexDirection:"column", alignItems:"center", gap:8}}>
          <div style={{width:80, height:80, borderRadius:"50%", background:`linear-gradient(135deg, ${B.blueDeep}, ${B.blue})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:32, boxShadow:`0 6px 20px rgba(26,46,160,0.3)`}}>👤</div>
          <div style={{fontFamily:"'Libre Baskerville', serif", fontSize:18, fontWeight:700, color:B.textDark}}>{memberProfile?.full_name || currentUser?.user_metadata?.full_name || currentUser?.email?.split("@")[0] || "NIC Member"}</div>
          <div style={{fontSize:12, color:B.textSoft}}>{currentUser?.email || ""}</div>
          <div style={{background:`rgba(245,197,0,0.15)`, border:`1px solid rgba(245,197,0,0.4)`, color:"#7A6000", fontSize:11, fontWeight:700, padding:"4px 14px", borderRadius:10, letterSpacing:1, textTransform:"uppercase"}}>{memberProfile?.role || "Member"}</div>
        </div>
        {[
          {icon:"📋", label:"My Membership Card"},
          {icon:"🙏", label:"Prayer Requests"},
          {icon:"📖", label:"Saved Bible Verses"},
          {icon:"🎙️", label:"Saved Sermons"},
          {icon:"💝", label:"Giving History"},
          {icon:"🔔", label:"Notification Settings"},
          {icon:"🔒", label:"Change Password"},
        ].map((item, i) => (
          <div key={i} style={{margin:"0 20px 10px", background:"#fff", borderRadius:14, padding:"14px 16px", display:"flex", alignItems:"center", gap:14, boxShadow:`0 2px 10px rgba(26,46,160,0.07)`, border:`1px solid rgba(26,46,160,0.06)`, cursor:"pointer"}}>
            <span style={{fontSize:22}}>{item.icon}</span>
            <span style={{fontSize:14, fontWeight:500, color:B.textDark, flex:1}}>{item.label}</span>
            <span style={{fontSize:16, color:B.textSoft}}>›</span>
          </div>
        ))}
        <div style={{margin:"10px 20px 0"}}>
          <button onClick={handleSignOut} style={{width:"100%", height:48, borderRadius:14, background:`linear-gradient(135deg, ${B.blueDeep}, ${B.blue})`, border:"none", color:"#fff", fontSize:14, fontWeight:700, cursor:"pointer", fontFamily:"'Plus Jakarta Sans', sans-serif"}}>
            Sign Out
          </button>
        </div>
        <div className="spacer" />
      </div>
    </>
  );

  /* ── SCREEN ROUTER ── */
  if (authMode !== "app") {
    return (
      <div style={{minHeight:"100vh", background:`linear-gradient(135deg, #050a30 0%, #0a1560 50%, #1a2ea0 100%)`, display:"flex", alignItems:"center", justifyContent:"center", padding:24}}>
        <style>{css}</style>
        <div className="shell">
          <div className="status-bar">
            <span className="status-time">9:41</span>
            <div className="status-right"><span>●●●●</span><span>WiFi</span><span>🔋</span></div>
          </div>
          <div className="scroll">{AuthView()}</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{minHeight:"100vh", background:`linear-gradient(135deg, #050a30 0%, #0a1560 50%, #1a2ea0 100%)`, display:"flex", alignItems:"center", justifyContent:"center", padding:24}}>
      <style>{css}</style>
      <div className="shell">
        <div className="status-bar">
          <span className="status-time">9:41</span>
          <div className="status-right"><span>●●●●</span><span>WiFi</span><span>🔋</span></div>
        </div>

        {mainTab === "home"    && <HomeScreen />}
        {mainTab === "bible"   && <BibleScreen />}
        {mainTab === "sermon"  && <SermonsScreen />}
        {mainTab === "events"  && <EventsScreen />}
        {mainTab === "media"   && <MediaScreen />}
        {mainTab === "profile" && <ProfileScreen />}

        <div className="bottom-nav">
          {NAV_ITEMS.map(n => (
            <div key={n.id} className={`nav-item ${mainTab===n.id?"active":""}`} onClick={()=>setMainTab(n.id)}>
              <div className="nav-icon-wrap">{n.icon}</div>
              <div className="nav-lbl">{n.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
