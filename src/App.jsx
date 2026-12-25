import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';

/**
 * AL-MUALLIM: OBSIDIAN PRESTIGE EDITION
 * Complete self-contained single-file build:
 * - Quran Studio (114 Surahs, Uthmani diacritics, Indo-Pak/Uthmani, Cards/Mushaf, Unlimited Hinglish)
 * - 21+ Verified HTTPS Quran Reciters (Haramayn + Famous + live MP3Quran sync + mirror fallback)
 * - Firqah -> Maulana/Imam -> Books Archive (Sunni, ALL 36 Ala Hazrat works, Deobandi, Salafi, Shia, Branches)
 * - Live Sunni Hadith CDN (10 books, Intl # / Arabic # / B:H) + Live Shia Thaqalayn + Live Quran Tafsir API
 * - In-Book AI Fihrist & Study Reader + Unlimited Smart-Chunked Hinglish Translator (.txt upload/download)
 * - Neutral, Decisive Al-Muallim Tahqeeq & Dalail Audit AI (Gemini 3.5 Flash-Lite + Web Grounding + Jirah)
 * - Clear Hinglish AI Audio (Devanagari conversion -> Gemini 3.8 Flash-Lite TTS / 3.8 Flash TTS -> hi-IN fallback)
 */

// --- MODEL & STORAGE CONFIG ---
// Note: Rotate this key in Google AI Studio and move to a backend proxy before public deployment.
const DEFAULT_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;


const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const TTS_FALLBACK_MODEL = 'gemini-3.8-flash-tts';

const TTS_VOICES = [
  { id: 'Orus', label: 'Orus (Clear Scholar Male)' },
  { id: 'Charon', label: 'Charon (Deep Calm Male)' },
  { id: 'Kore', label: 'Kore (Clear Neutral Female)' }
];

const STORAGE_KEYS = {
  settings: 'muallim_studio_settings_v5',
  bookmarks: 'muallim_studio_bookmarks_v5',
  sessions: 'muallim_studio_ai_sessions_v5',
  hinglish: 'muallim_studio_hinglish_cache_v5',
  bookReader: 'muallim_studio_book_reader_v1',
  verifiedAyahs: 'muallim_studio_verified_ayahs_v1',
  apiKey: 'muallim_studio_api_key_v5'
};

// --- 21 VERIFIED HTTPS QURAN RECITERS (+ live auto-sync from mp3quran.net/api/v3/reciters) ---
const RECITERS = [
  { id: 'sudais', group: 'Haramayn', name: 'Sheikh Sudais (Imam-e-Kaba)', server: 'https://server11.mp3quran.net/sds/', backupId: 'abdurrahmaan_as-sudais' },
  { id: 'shuraim', group: 'Haramayn', name: 'Sheikh Shuraim (Imam-e-Kaba)', server: 'https://server7.mp3quran.net/shur/', backupId: 'sa3ood_al-shuraym' },
  { id: 'dossari', group: 'Haramayn', name: 'Yasser Al-Dossari (Imam-e-Kaba)', server: 'https://server11.mp3quran.net/yasser/' },
  { id: 'maher', group: 'Haramayn', name: 'Maher Al-Muaiqly (Imam-e-Kaba)', server: 'https://server12.mp3quran.net/maher/' },
  { id: 'juhany', group: 'Haramayn', name: 'Abdullah Al-Juhany (Imam-e-Kaba)', server: 'https://server13.mp3quran.net/jhn/' },
  { id: 'hudhaify', group: 'Haramayn', name: 'Ali Al-Hudhaify (Madinah)', server: 'https://server9.mp3quran.net/hthfi/' },
  { id: 'ayyub', group: 'Haramayn', name: 'Muhammad Ayyub (Madinah)', server: 'https://server8.mp3quran.net/ayyub/' },
  { id: 'alijaber', group: 'Haramayn', name: 'Ali Jaber (Former Imam-e-Kaba)', server: 'https://server11.mp3quran.net/a_jbr/' },
  { id: 'alafasy', group: 'Famous', name: 'Mishary Rashid Alafasy', server: 'https://server8.mp3quran.net/afs/', islamicCdn: 'ar.alafasy' },
  { id: 'ghamdi', group: 'Famous', name: 'Saad Al-Ghamdi', server: 'https://server7.mp3quran.net/s_gmd/' },
  { id: 'basit', group: 'Famous', name: 'Abdul Basit (Murattal)', server: 'https://server7.mp3quran.net/basit/', backupId: 'abdul_basit_murattal' },
  { id: 'basit_mjwd', group: 'Famous', name: 'Abdul Basit (Mujawwad)', server: 'https://server13.mp3quran.net/basit_mjwd/' },
  { id: 'husary', group: 'Famous', name: 'Mahmoud Khalil Al-Husary', server: 'https://server13.mp3quran.net/husr/' },
  { id: 'minshawi', group: 'Famous', name: 'Mohamed Siddiq Al-Minshawi', server: 'https://server10.mp3quran.net/minsh/' },
  { id: 'qatami', group: 'Famous', name: 'Nasser Al-Qatami', server: 'https://server6.mp3quran.net/qtm/' },
  { id: 'shatri', group: 'Famous', name: 'Abu Bakr Al-Shatri', server: 'https://server11.mp3quran.net/shatri/' },
  { id: 'ajamy', group: 'Famous', name: 'Ahmed Al-Ajamy', server: 'https://server10.mp3quran.net/ajm/128/' },
  { id: 'jibreel', group: 'Famous', name: 'Muhammad Jibreel', server: 'https://server8.mp3quran.net/jbrl/' },
  { id: 'banna', group: 'Famous', name: 'Mahmoud Ali Al-Banna', server: 'https://server8.mp3quran.net/bna/' },
  { id: 'basfar', group: 'Famous', name: 'Abdullah Basfar', server: 'https://server6.mp3quran.net/bsfr/' },
  { id: 'tablawi', group: 'Famous', name: 'Muhammad Al-Tablawi', server: 'https://server12.mp3quran.net/tblawi/' }
];

// --- THEMES ---
const THEMES = {
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian',
    '--bg': '#09090b',
    '--surface': '#121216',
    '--surface-2': '#1a1a20',
    '--surface-hover': '#22222a',
    '--border': 'rgba(255,255,255,0.08)',
    '--border-strong': 'rgba(255,255,255,0.16)',
    '--text': '#f4f4f5',
    '--text-2': '#c4c4cc',
    '--muted': '#8b8b96',
    '--accent': '#d4af37',
    '--accent-text': '#09090b',
    '--accent-soft': 'rgba(212,175,55,0.13)',
    '--accent-border': 'rgba(212,175,55,0.38)',
    '--ok-bg': 'rgba(16,185,129,0.12)',
    '--ok-text': '#6ee7b7',
    '--ok-border': 'rgba(16,185,129,0.35)',
    '--warn-bg': 'rgba(245,158,11,0.12)',
    '--warn-text': '#fcd34d',
    '--warn-border': 'rgba(245,158,11,0.35)',
    '--err-bg': 'rgba(239,68,68,0.12)',
    '--err-text': '#fca5a5',
    '--err-border': 'rgba(239,68,68,0.35)'
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    '--bg': '#06100d',
    '--surface': '#0b1915',
    '--surface-2': '#11241e',
    '--surface-hover': '#163028',
    '--border': 'rgba(167,243,208,0.09)',
    '--border-strong': 'rgba(167,243,208,0.18)',
    '--text': '#ecfdf5',
    '--text-2': '#b7d4c9',
    '--muted': '#7ba093',
    '--accent': '#34d399',
    '--accent-text': '#042318',
    '--accent-soft': 'rgba(52,211,153,0.13)',
    '--accent-border': 'rgba(52,211,153,0.38)',
    '--ok-bg': 'rgba(52,211,153,0.12)',
    '--ok-text': '#6ee7b7',
    '--ok-border': 'rgba(52,211,153,0.35)',
    '--warn-bg': 'rgba(245,158,11,0.12)',
    '--warn-text': '#fcd34d',
    '--warn-border': 'rgba(245,158,11,0.35)',
    '--err-bg': 'rgba(239,68,68,0.12)',
    '--err-text': '#fca5a5',
    '--err-border': 'rgba(239,68,68,0.35)'
  },
  parchment: {
    id: 'parchment',
    label: 'Parchment',
    '--bg': '#f6f2e9',
    '--surface': '#fffdf9',
    '--surface-2': '#efe9dc',
    '--surface-hover': '#e6dfd0',
    '--border': 'rgba(28,25,23,0.10)',
    '--border-strong': 'rgba(28,25,23,0.20)',
    '--text': '#1c1917',
    '--text-2': '#44403c',
    '--muted': '#78716c',
    '--accent': '#9a6f18',
    '--accent-text': '#ffffff',
    '--accent-soft': 'rgba(154,111,24,0.10)',
    '--accent-border': 'rgba(154,111,24,0.32)',
    '--ok-bg': 'rgba(5,150,105,0.10)',
    '--ok-text': '#065f46',
    '--ok-border': 'rgba(5,150,105,0.30)',
    '--warn-bg': 'rgba(180,83,9,0.10)',
    '--warn-text': '#92400e',
    '--warn-border': 'rgba(180,83,9,0.30)',
    '--err-bg': 'rgba(185,28,28,0.10)',
    '--err-text': '#991b1b',
    '--err-border': 'rgba(185,28,28,0.30)'
  }
};

// --- INLINE SVG ICON COMPONENT ---
const Icon = ({ name, className = 'w-4 h-4' }) => {
  const props = { className, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
  switch (name) {
    case 'home': return <svg {...props}><path d="M3 10.5L12 3l9 7.5" /><path d="M5 10v10a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1V10" /></svg>;
    case 'quran': return <svg {...props}><path d="M2 5.5A2.5 2.5 0 014.5 3H12v18H4.5A2.5 2.5 0 002 18.5v-13z" /><path d="M22 5.5A2.5 2.5 0 0019.5 3H12v18h7.5a2.5 2.5 0 012.5-2.5v-13z" /></svg>;
    case 'library': return <svg {...props}><path d="M4 19.5V5a2 2 0 012-2h3v18H6a2 2 0 01-2-1.5z" /><path d="M9 3h4v18H9z" /><path d="M13 5l5-1 3 16-5 1-3-16z" /></svg>;
    case 'scale': return <svg {...props}><path d="M12 3v18" /><path d="M5 7h14" /><path d="M7 7l-3 7a3 3 0 006 0L7 7z" /><path d="M17 7l-3 7a3 3 0 006 0l-3-7z" /><path d="M8 21h8" /></svg>;
    case 'bookmark': return <svg {...props}><path d="M6 3h12a1 1 0 011 1v17l-7-4-7 4V4a1 1 0 011-1z" /></svg>;
    case 'bookmarkFill': return <svg {...props} fill="currentColor"><path d="M6 3h12a1 1 0 011 1v17l-7-4-7 4V4a1 1 0 011-1z" /></svg>;
    case 'search': return <svg {...props}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>;
    case 'settings': return <svg {...props}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33h.01A1.65 1.65 0 0010 3.09V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51h.01a1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v.01a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" /></svg>;
    case 'x': return <svg {...props}><path d="M18 6L6 18M6 6l12 12" /></svg>;
    case 'menu': return <svg {...props}><path d="M4 7h16M4 12h16M4 17h10" /></svg>;
    case 'play': return <svg {...props} fill="currentColor" stroke="none"><path d="M7 5.5v13l11-6.5L7 5.5z" /></svg>;
    case 'pause': return <svg {...props} fill="currentColor" stroke="none"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>;
    case 'stop': return <svg {...props} fill="currentColor" stroke="none"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>;
    case 'send': return <svg {...props}><path d="M22 2L11 13" /><path d="M22 2l-7 20-4-9-9-4 20-7z" /></svg>;
    case 'sparkle': return <svg {...props}><path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9L12 3z" /></svg>;
    case 'copy': return <svg {...props}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" /></svg>;
    case 'check': return <svg {...props}><path d="M5 12l5 5L20 7" /></svg>;
    case 'edit': return <svg {...props}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4L16.5 3.5z" /></svg>;
    case 'trash': return <svg {...props}><path d="M3 6h18" /><path d="M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2" /><path d="M6 6l1 14a2 2 0 002 2h6a2 2 0 002-2l1-14" /></svg>;
    case 'plus': return <svg {...props}><path d="M12 5v14M5 12h14" /></svg>;
    case 'pin': return <svg {...props}><path d="M12 17v5" /><path d="M9 11V4h6v7l2 3H7l2-3z" /></svg>;
    case 'mic': return <svg {...props}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg>;
    case 'image': return <svg {...props}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9" r="1.5" /><path d="M21 15l-5-5L5 20" /></svg>;
    case 'volume': return <svg {...props}><path d="M11 5L6 9H3v6h3l5 4V5z" /><path d="M15.5 8.5a5 5 0 010 7" /><path d="M18.5 5.5a9 9 0 010 13" /></svg>;
    case 'globe': return <svg {...props}><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a15 15 0 010 18M12 3a15 15 0 000 18" /></svg>;
    case 'download': return <svg {...props}><path d="M12 3v12m0 0l-4-4m4 4l4-4" /><path d="M4 19h16" /></svg>;
    case 'upload': return <svg {...props}><path d="M12 15V3m0 0l-4 4m4-4l4 4" /><path d="M4 19h16" /></svg>;
    case 'refresh': return <svg {...props}><path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8" /><path d="M3 3v5h5" /></svg>;
    case 'chevronLeft': return <svg {...props}><path d="M15 6l-6 6 6 6" /></svg>;
    case 'chevronRight': return <svg {...props}><path d="M9 6l6 6-6 6" /></svg>;
    case 'chevronDown': return <svg {...props}><path d="M6 9l6 6 6-6" /></svg>;
    case 'chevronUp': return <svg {...props}><path d="M6 15l6-6 6 6" /></svg>;
    case 'external': return <svg {...props}><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" /></svg>;
    case 'eye': return <svg {...props}><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></svg>;
    case 'translate': return <svg {...props}><path d="M4 6h12M10 4v2m-2 0c-.6 3.5-2.5 6.8-5 9" /><path d="M6 9c1.2 2.2 3.2 4.3 5.5 5.5" /><path d="M14 20l4-10 4 10M15.4 17h5.2" /></svg>;
    case 'users': return <svg {...props}><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></svg>;
    case 'repeat': return <svg {...props}><path d="M17 2l4 4-4 4" /><path d="M3 11v-1a4 4 0 014-4h14" /><path d="M7 22l-4-4 4-4" /><path d="M21 13v1a4 4 0 01-4 4H3" /></svg>;
    case 'arrowRight': return <svg {...props}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
    case 'arrowLeft': return <svg {...props}><path d="M19 12H5M11 18l-6-6 6-6" /></svg>;
    case 'warn': return <svg {...props}><path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" /><path d="M12 9v4M12 17h.01" /></svg>;
    case 'file': return <svg {...props}><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" /><path d="M14 2v6h6M8 13h8M8 17h5" /></svg>;
    case 'history': return <svg {...props}><path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></svg>;
    default: return <svg {...props}><circle cx="12" cy="12" r="9" /></svg>;
  }
};

// --- TRAINED AL-MUALLIM AI SYSTEM PROMPT & SCHEMA (STRICT, UNBIASED, DECISIVE) ---
const SYSTEM_PROMPT_BASE = `
You are "Al-Muallim Tahqeeq & Dalail Audit Engine" — an uncompromising, strictly neutral Islamic researcher.

IRON-CLAD RULES:
1. ZERO BLIND PRAISE & ZERO SECTARIAN BIAS:
   - Never protect, flatter, or dodge around ANY sect (Sunni, Shia, Barelvi, Deobandi, Salafi, etc.) or ANY personality (Abu Bakr, Umar, Uthman, Ali, Fatimah, Aisha, Muawiya, Sahaba, scholars, or rawis).
   - If primary Quranic text (Muhkamat) or authentic Hadith/history shows a person made an error, acted against Quran, or contradicted their own claim, state it plainly and directly in Hinglish (Roman Hindi/Urdu).
2. NO DODGING / NO WEAK "BOTH SIDES ARE RIGHT" EXCUSES:
   - NEVER hide behind "ikhtilafi masla hai isliye faisla nahi ho sakta", "har kisi ki apni rai", or "dono apni jagah sahi hain" when evidence clearly favors one side or exposes a flaw.
   - Do thorough research FIRST (quranRefs, sunniEvidence, shiaEvidence, hadithChecks, crossQuestions, criticalAudit), and ONLY THEN deliver your decisive ruling in finalRuling + finalFaisla.
3. STRICT HIERARCHY & ANTI-HALLUCINATION:
   - Muhkam Quran verses override weak/disputed narrations.
   - NEVER invent a fake Hadith number, fake narrator, or fake quote. If unsure of exact numbering, say "(exact number sunnah.com/thaqalayn.net par verify karein)" and set confidence to "MEDIUM" or "NEEDS_VERIFY".
   - If primary authentic proof genuinely does not exist, rule "SABIT NAHI" plainly.
4. INTERNATIONAL NUMBERING:
   - Cite Sunni Hadiths using International / Darussalam / Sunnah.com numbering (plus Fu'ad Abdul Baqi Arabic # for Sahih Muslim when distinct).
   - Cite Shia Hadiths using Book + Volume + Kitab + Bab + Hadith # + Majlisi/Muhsini grading when known.
5. CROSS-EXAMINATION ("AQLI & JIRAH SAWALAT"):
   - Raise sharp, real counter-questions that an intelligent opponent would ask (logic, Quran contradiction, conflict of interest, eyewitness behavior, internal inconsistency).
   - For each question, present BOTH the strongest possible defense ("defenseAttempt") AND the exact remaining flaw/gap ("defenseFlaw").
6. LANGUAGE:
   - Clear, sharp, respectful Roman Hindi / Urdu (Hinglish in Latin script) with accurate Arabic terms.
   - Output valid JSON strictly matching the responseSchema. Leave irrelevant arrays empty [].
`;

const MODE_PROMPTS = {
  audit: `MODE: DALAIL & JIRAH AUDIT. Do full side-by-side research from Sunni primary sources AND Shia primary sources, verify every Quran Ayat and Hadith chain, generate 3-5 tough cross-examination Jirah questions (each with defenseAttempt + defenseFlaw), write criticalAudit bluntly, and conclude with a bold, unmistakable finalRuling + finalFaisla naming clearly who/what is right or wrong.`,
  hadith: `MODE: HADITH CHECK (USUL-UL-HADITH). Audit the exact Hadith asked or pasted using all 5 checks (sanadCheck, rawiCheck, illatShuzooz, supportingChains, scholarsVerdict) and explain plainly in Roman Hindi why it is SAHIH, HASAN, DAIF, MAWDU, or LA_ASL_LAHU. Also give a decisive finalRuling and finalFaisla.`,
  tafseer: `MODE: BARIQ TAFSEER & LUGHAT. Focus deeply on Arabic roots (Jidhr), grammar/balagha nuances, Shan-e-Nuzool, connected authentic Hadiths, and clear finalFaisla on the exact meaning.`,
  qa: `MODE: DIRECT Q&A. Answer concisely, directly, and neutrally with verified Quran/Hadith evidence and a clear bottom-line finalFaisla without fluff.`
};

const TAHQEEQ_SCHEMA = {
  type: 'OBJECT',
  properties: {
    topic: { type: 'STRING' },
    confidence: { type: 'STRING', enum: ['HIGH', 'MEDIUM', 'NEEDS_VERIFY'] },
    summaryLead: { type: 'STRING', description: 'Crisp 1-2 line Hinglish executive summary' },
    quranRefs: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          surahName: { type: 'STRING' },
          surahNum: { type: 'INTEGER' },
          ayahNum: { type: 'INTEGER' },
          arabic: { type: 'STRING' },
          romanHindi: { type: 'STRING' },
          bariqi: { type: 'STRING' }
        },
        required: ['surahName', 'surahNum', 'ayahNum', 'romanHindi', 'bariqi']
      }
    },
    sunniEvidence: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          reference: { type: 'STRING' },
          grading: { type: 'STRING' },
          romanHindi: { type: 'STRING' },
          auditNote: { type: 'STRING' }
        },
        required: ['reference', 'grading', 'romanHindi']
      }
    },
    shiaEvidence: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          reference: { type: 'STRING' },
          grading: { type: 'STRING' },
          romanHindi: { type: 'STRING' },
          auditNote: { type: 'STRING' }
        },
        required: ['reference', 'grading', 'romanHindi']
      }
    },
    hadithChecks: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          reference: { type: 'STRING' },
          bookQuery: { type: 'STRING' },
          status: { type: 'STRING', enum: ['SAHIH', 'HASAN', 'DAIF', 'MAWDU', 'LA_ASL_LAHU', 'UNVERIFIED'] },
          arabic: { type: 'STRING' },
          romanHindi: { type: 'STRING' },
          whyStatus: { type: 'STRING' },
          sanadCheck: { type: 'STRING' },
          rawiCheck: { type: 'STRING' },
          illatShuzooz: { type: 'STRING' },
          supportingChains: { type: 'STRING' },
          scholarsVerdict: { type: 'STRING' }
        },
        required: ['reference', 'status', 'romanHindi', 'whyStatus', 'sanadCheck', 'rawiCheck', 'illatShuzooz', 'scholarsVerdict']
      }
    },
    crossQuestions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          lens: { type: 'STRING', enum: ['Aql & Fitrat', 'Quranic Takrav', 'Internal Contradiction', 'Conflict of Interest', 'Eyewitness Reaction'] },
          question: { type: 'STRING' },
          defenseAttempt: { type: 'STRING', description: 'Samne wale ka sabse mazboot possible jawab' },
          defenseFlaw: { type: 'STRING', description: 'Us jawab ki asli kamzori ya baqi khala' }
        },
        required: ['lens', 'question', 'defenseAttempt', 'defenseFlaw']
      }
    },
    lughat: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          word: { type: 'STRING' },
          root: { type: 'STRING' },
          meaning: { type: 'STRING' },
          nuance: { type: 'STRING' }
        },
        required: ['word', 'root', 'meaning', 'nuance']
      }
    },
    criticalAudit: { type: 'STRING', description: 'Blunt neutral audit naming flaws or gaps without fear' },
    finalRuling: { type: 'STRING', enum: ['SAHI', 'GALAT', 'QURAN_KE_KHILAF', 'SABIT_NAHI', 'MIXED'] },
    finalFaisla: { type: 'STRING', description: 'Unmistakable bottom-line verdict in Hinglish' },
    whoOrWhatIsWrong: { type: 'STRING', description: 'Direct identification of who/what is wrong or unsupported' },
    quranTakravCheck: { type: 'STRING', description: 'Direct check against Muhkam Quran verses' },
    decisiveReason: { type: 'STRING', description: 'Single strongest reason behind the verdict' },
    amal: { type: 'STRING' },
    followUps: { type: 'ARRAY', items: { type: 'STRING' } }
  },
  required: ['topic', 'confidence', 'summaryLead', 'quranRefs', 'sunniEvidence', 'shiaEvidence', 'hadithChecks', 'crossQuestions', 'lughat', 'criticalAudit', 'finalRuling', 'finalFaisla', 'whoOrWhatIsWrong', 'decisiveReason']
};

const FINAL_RULING_META = {
  SAHI: { label: 'SAHI (PROVEN)', tone: 'ok' },
  GALAT: { label: 'GALAT (WRONG)', tone: 'err' },
  QURAN_KE_KHILAF: { label: 'QURAN KE KHILAF', tone: 'err' },
  SABIT_NAHI: { label: 'SABIT NAHI', tone: 'warn' },
  MIXED: { label: 'AADHA SAHI / AADHA GALAT', tone: 'warn' }
};

const STATUS_META = {
  SAHIH: { label: 'SAHIH', tone: 'ok' },
  HASAN: { label: 'HASAN', tone: 'accent' },
  DAIF: { label: 'DAIF (WEAK)', tone: 'warn' },
  MAWDU: { label: 'MAWDU (FAKE)', tone: 'err' },
  LA_ASL_LAHU: { label: 'BASLESS', tone: 'err' },
  UNVERIFIED: { label: 'CHECK REQUIRED', tone: 'muted' }
};

const CONFIDENCE_META = {
  HIGH: { label: 'High Confidence', color: 'var(--ok-text)' },
  MEDIUM: { label: 'Ref Verify Karein', color: 'var(--warn-text)' },
  NEEDS_VERIFY: { label: 'Primary Check Needed', color: 'var(--err-text)' }
};

const STARTER_PROMPTS = {
  audit: [
    'Fadak & Wirasat (27:16, 19:6) vs Hadith — Fatimah (AS) ko kyu nahi pata tha?',
    'Hadith al-Qirtas (Pen & Paper) par dono sources ka audit aur faisla',
    'Hadith al-Ghadir (Man Kuntu Mawlahu) ka lafzi aur tarikhi faisla'
  ],
  hadith: [
    "Kya 'Hubbul Watan minal Iman' sahih hadith hai?",
    "Bukhari 1 'Innamal A'malu bin Niyyat' kyu sahih hai?",
    "Kya 'Ilm hasil karo chahe Cheen jana pade' sabit hai?"
  ],
  tafseer: [
    "Surah Fatiha mein 'Rabb' aur 'Rahman' ka farq",
    'Ayat al-Kursi (2:255) ke ahem lafzon ki bariqi',
    'Ayat al-Tathir (33:33) ka siyah-o-sabaq aur lughat'
  ],
  qa: [
    'Namaz mein haath kahan bandhein — sahih daleel dein',
    'Riba (interest) par Quran aur Sahih Hadith ka hukm',
    'Wirasat ke buniyadi Quranic usool (Surah Nisa 4:11-12)'
  ]
};

// --- UTILITIES ---
const readJsonStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeJsonStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Gracefully ignore storage quota / privacy mode failures
  }
};

const cleanText = (val) => String(val || '')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/>br\s*\/?>/gi, '\n')
  .replace(/&nbsp;/gi, ' ')
  .replace(/&quot;/gi, '"')
  .replace(/&amp;/gi, '&')
  .replace(/&lt;/gi, '<')
  .replace(/&gt;/gi, '>')
  .replace(/<[^>]+>/g, '')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

const formatTime = (sec) => {
  if (!sec || isNaN(sec) || !isFinite(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' + s : s}`;
};

const getSurahAudioUrls = (reciter, surahNumber) => {
  if (!reciter || !surahNumber) return [];
  const padded = String(surahNumber).padStart(3, '0');
  const rawServer = String(reciter.server || '').replace(/\/+$/, '');
  const urls = [];
  if (rawServer) urls.push(`${rawServer}/${padded}.mp3`);
  if (reciter.islamicCdn) urls.push(`https://cdn.islamic.network/quran/audio-surah/128/${reciter.islamicCdn}/${surahNumber}.mp3`);
  if (reciter.backupId) urls.push(`https://download.quranicaudio.com/quran/${reciter.backupId}/${padded}.mp3`);
  return Array.from(new Set(urls));
};

const fetchWithRetry = async (url, options = {}, { retries = 2, timeoutMs = 28000, backoffMs = 850 } = {}) => {
  const callerSignal = options.signal;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (callerSignal?.aborted) {
      const abortErr = new Error('Aborted');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    const timeoutController = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      timeoutController.abort();
    }, timeoutMs);
    const onCallerAbort = () => timeoutController.abort();
    if (callerSignal) callerSignal.addEventListener('abort', onCallerAbort, { once: true });

    try {
      const res = await fetch(url, { ...options, signal: timeoutController.signal });
      const retryable = res.status === 429 || res.status === 500 || res.status === 502 || res.status === 503 || res.status === 504;
      if (!retryable || attempt === retries) return res;
    } catch (err) {
      if (callerSignal?.aborted) {
        const abortErr = new Error('Aborted');
        abortErr.name = 'AbortError';
        throw abortErr;
      }
      if (attempt === retries) {
        throw timedOut ? new Error('Request timed out — retry karein') : err;
      }
    } finally {
      clearTimeout(timer);
      if (callerSignal) callerSignal.removeEventListener('abort', onCallerAbort);
    }
    await new Promise(r => setTimeout(r, backoffMs * Math.pow(1.7, attempt) + Math.floor(Math.random() * 250)));
  }
  throw new Error('Request failed');
};

const extractJsonSafely = (rawText) => {
  const cleaned = String(rawText || '')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  if (!cleaned) throw new Error('Empty JSON response');
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstObj = cleaned.indexOf('{');
    const firstArr = cleaned.indexOf('[');
    let start = -1;
    let end = -1;
    if (firstArr >= 0 && (firstObj === -1 || firstArr < firstObj)) {
      start = firstArr;
      end = cleaned.lastIndexOf(']');
    } else if (firstObj >= 0) {
      start = firstObj;
      end = cleaned.lastIndexOf('}');
    }
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Invalid JSON structure');
  }
};

const extractGeminiResult = (payload) => {
  const candidate = payload?.candidates?.[0];
  const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
  const text = parts
    .filter(p => !p.thought && typeof p.text === 'string')
    .map(p => p.text)
    .join('\n')
    .trim();
  const chunks = candidate?.groundingMetadata?.groundingChunks;
  const groundingLinks = Array.isArray(chunks)
    ? chunks
        .map(c => c?.web)
        .filter(w => w?.uri)
        .map(w => ({ title: w.title || w.uri, uri: w.uri }))
        .slice(0, 6)
    : [];
  return { text, groundingLinks };
};

const parseTahqeeqJson = (rawText) => {
  if (!rawText || typeof rawText !== 'string') return null;
  try {
    const obj = extractJsonSafely(rawText);
    if (obj && typeof obj === 'object' && typeof obj.finalFaisla === 'string') return obj;
    return null;
  } catch {
    return null;
  }
};

const buildGeminiContents = (history, latestText, latestImage = null) => {
  const contents = [];
  for (const m of history) {
    if (!m) continue;
    if (m.role === 'user') {
      const txt = m.text || '';
      if (!txt) continue;
      if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
        contents[contents.length - 1].parts.push({ text: txt });
      } else {
        contents.push({ role: 'user', parts: [{ text: txt }] });
      }
    } else if (m.role === 'ai') {
      const ver = m.versions?.[m.activeVersion || 0];
      if (!ver || ver.isError) continue;
      const txt = ver.rawText || ver.text || (ver.data ? JSON.stringify(ver.data).slice(0, 3500) : '');
      if (!txt) continue;
      if (contents.length > 0 && contents[contents.length - 1].role === 'model') {
        contents[contents.length - 1].parts.push({ text: txt });
      } else {
        contents.push({ role: 'model', parts: [{ text: txt }] });
      }
    }
  }
  const latestParts = [{ text: latestText }];
  if (latestImage?.base64 && latestImage?.mimeType) {
    latestParts.push({ inlineData: { mimeType: latestImage.mimeType, data: latestImage.base64 } });
  }
  if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
    contents[contents.length - 1].parts.push(...latestParts);
  } else {
    contents.push({ role: 'user', parts: latestParts });
  }
  return contents;
};

const chunkTextSmart = (text, maxChunk = 1800) => {
  const clean = String(text || '').trim();
  if (!clean) return [];
  if (clean.length <= maxChunk) return [clean];
  const chunks = [];
  const paragraphs = clean.split(/\n{2,}/);
  let buf = '';
  for (const para of paragraphs) {
    const p = para.trim();
    if (!p) continue;
    if ((buf ? buf.length + 2 : 0) + p.length <= maxChunk) {
      buf = buf ? `${buf}\n\n${p}` : p;
      continue;
    }
    if (buf) {
      chunks.push(buf);
      buf = '';
    }
    if (p.length <= maxChunk) {
      buf = p;
      continue;
    }
    const sentences = p.split(/(?<=[.!?।۔\n])\s+/);
    let sBuf = '';
    for (const sent of sentences) {
      if ((sBuf ? sBuf.length + 1 : 0) + sent.length <= maxChunk) {
        sBuf = sBuf ? `${sBuf} ${sent}` : sent;
      } else {
        if (sBuf) chunks.push(sBuf);
        if (sent.length <= maxChunk) {
          sBuf = sent;
        } else {
          for (let i = 0; i < sent.length; i += maxChunk) {
            chunks.push(sent.slice(i, i + maxChunk));
          }
          sBuf = '';
        }
      }
    }
    if (sBuf) buf = sBuf;
  }
  if (buf) chunks.push(buf);
  return chunks;
};

const formatReportMarkdown = (data, fallbackText = '') => {
  if (!data) return fallbackText || '';
  const meta = FINAL_RULING_META[data.finalRuling] || { label: data.finalRuling || 'VERDICT' };
  const lines = [`# ${data.topic}`, `**Faisla:** ${meta.label}`, `**Summary:** ${data.summaryLead || ''}`];
  if (data.finalFaisla) lines.push('', `## Aakhiri Faisla`, data.finalFaisla);
  if (data.whoOrWhatIsWrong) lines.push(`**Seedha Nishana:** ${data.whoOrWhatIsWrong}`);
  if (data.decisiveReason) lines.push(`**Wajah:** ${data.decisiveReason}`);
  if (data.quranTakravCheck) lines.push(`**Quran Takrav Check:** ${data.quranTakravCheck}`);
  if (data.quranRefs?.length) {
    lines.push('', '## Quranic Dalail');
    data.quranRefs.forEach(q => lines.push(`- **${q.surahName} ${q.surahNum}:${q.ayahNum}**: ${q.romanHindi} — *${q.bariqi}*`));
  }
  if (data.sunniEvidence?.length) {
    lines.push('', '## Sunni Primary Sources');
    data.sunniEvidence.forEach(e => lines.push(`- **[${e.grading}] ${e.reference}**: ${e.romanHindi}${e.auditNote ? ` (Audit: ${e.auditNote})` : ''}`));
  }
  if (data.shiaEvidence?.length) {
    lines.push('', '## Shia Primary Sources');
    data.shiaEvidence.forEach(e => lines.push(`- **[${e.grading}] ${e.reference}**: ${e.romanHindi}${e.auditNote ? ` (Audit: ${e.auditNote})` : ''}`));
  }
  if (data.hadithChecks?.length) {
    lines.push('', '## Hadith Sanad & Rawi Checks');
    data.hadithChecks.forEach(h => lines.push(`- **[${h.status}] ${h.reference}**: ${h.romanHindi}\n  - Kyu: ${h.whyStatus}\n  - Sanad: ${h.sanadCheck}\n  - Rawi: ${h.rawiCheck}\n  - Muhadditheen: ${h.scholarsVerdict}`));
  }
  if (data.crossQuestions?.length) {
    lines.push('', '## Aqli & Jirah Sawalat');
    data.crossQuestions.forEach(c => lines.push(`- **[${c.lens}] ${c.question}**\n  - Defense: ${c.defenseAttempt}\n  - Flaw: ${c.defenseFlaw}`));
  }
  if (data.lughat?.length) {
    lines.push('', '## Arabic Lughat');
    data.lughat.forEach(l => lines.push(`- **${l.word}** (Root: ${l.root}) — ${l.meaning}: ${l.nuance}`));
  }
  if (data.criticalAudit) lines.push('', '## Critical Audit', data.criticalAudit);
  if (data.amal) lines.push('', '## Amal / Takeaway', data.amal);
  return lines.join('\n');
};

const safeCopyText = async (text) => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
};

const cleanTextForSpeech = (text) => String(text || '')
  .replace(/https?:\/\/\S+/g, '')
  .replace(/[#*_`>~|]+/g, ' ')
  .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
  .replace(/\s+/g, ' ')
  .trim();

const base64AudioToWavBlobUrl = (base64Data, mimeType = 'audio/wav') => {
  const binary = atob(base64Data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const lower = String(mimeType || '').toLowerCase();
  const hasRiffHeader = bytes.length >= 4 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
  if (hasRiffHeader || lower.includes('wav') || lower.includes('mpeg') || lower.includes('mp3') || lower.includes('ogg')) {
    return URL.createObjectURL(new Blob([bytes], { type: lower.includes('wav') || hasRiffHeader ? 'audio/wav' : mimeType }));
  }
  const rateMatch = lower.match(/rate=(\d+)/);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  const wavBuffer = new ArrayBuffer(44 + bytes.length);
  const view = new DataView(wavBuffer);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + bytes.length, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, bytes.length, true);
  new Uint8Array(wavBuffer, 44).set(bytes);
  return URL.createObjectURL(new Blob([wavBuffer], { type: 'audio/wav' }));
};

const sanitizeSessionsForStorage = (list) => (Array.isArray(list) ? list : []).slice(0, 40).map(s => ({
  id: s.id,
  title: s.title,
  pinned: Boolean(s.pinned),
  updatedAt: s.updatedAt || Date.now(),
  messages: (s.messages || []).slice(-60).map(m => {
    if (m.role === 'user') {
      return {
        id: m.id,
        role: 'user',
        text: m.text,
        ...(m.image?.name ? { imageMeta: { name: m.image.name } } : {})
      };
    }
    return {
      id: m.id,
      role: 'ai',
      activeVersion: m.activeVersion || 0,
      versions: (m.versions || []).map(v => ({
        ...(v.data ? { data: v.data } : {}),
        ...(v.text ? { text: v.text } : {}),
        ...(v.rawText ? { rawText: String(v.rawText).slice(0, 8000) } : {}),
        ...(v.groundingLinks?.length ? { groundingLinks: v.groundingLinks } : {}),
        ...(v.mode ? { mode: v.mode } : {}),
        isError: Boolean(v.isError)
      }))
    };
  })
}));

const getExternalBookUrl = (meta, tradition) => {
  if (meta?.sunnahSlug) return `https://sunnah.com/${meta.sunnahSlug}`;
  if (meta?.sourceUrl) return meta.sourceUrl;
  const q = encodeURIComponent(meta?.title || meta?.bookName || 'Islamic book');
  if (tradition === 'shia') return `https://www.al-islam.org/search/site/${q}`;
  return `https://archive.org/search?query=${q}`;
};

// --- COMPACT BOOK BUILDER ---
const buildBooks = (rows, defaultGroup) => rows.map(([id, title, author, category, countLabel, uniqueTag, uniqueDetail, numberingSystem, era, sampleTopics, extra]) => ({
  id,
  title,
  author: author || '',
  category: category || defaultGroup,
  countLabel: countLabel || 'Archival',
  uniqueTag: uniqueTag || 'CLASSIC WORK',
  uniqueDetail: uniqueDetail || `${title} — authentic scholarly text indexed for chapter reading, Hinglish translation & neutral critical audit.`,
  numberingSystem: numberingSystem || 'Part:Chapter',
  era: era || 'Classical',
  traditionGroup: defaultGroup,
  sampleTopics: Array.isArray(sampleTopics) && sampleTopics.length > 0
    ? sampleTopics
    : ['Muqaddimah & Maqsad', 'Core Principles', 'Key Proofs & References', 'Neutral Critical Audit'],
  ...(extra || {})
}));

// --- LIVE FULL-TEXT QURAN TRANSLATION / TAFSIR API EDITIONS ---
const LIVE_QURAN_BOOKS = {
  // Translations via api.alquran.cloud
  kanzuliman: { source: 'alquran', id: 'ur.kanzuliman', label: 'Kanzul Iman (Urdu — AlQuran Cloud)', lang: 'ur' },
  tafhimulquran: { source: 'alquran', id: 'ur.maududi', label: 'Tafhim-ul-Quran (Urdu Translation)', lang: 'ur' },
  ahsanulbayan: { source: 'alquran', id: 'ur.junagarhi', label: 'Ahsanul Bayan / Junagarhi (Urdu)', lang: 'ur' },
  anwarulquran_jawadi: { source: 'alquran', id: 'ur.jawadi', label: 'Anwar al-Quran — Jawadi (Urdu)', lang: 'ur' },
  irfanulquran_qadri: { source: 'alquran', id: 'ur.qadri', label: 'Irfan-ul-Quran — Qadri (Urdu)', lang: 'ur' },
  jalandhry: { source: 'alquran', id: 'ur.jalandhry', label: 'Fateh Muhammad Jalandhry (Urdu)', lang: 'ur' },
  ahmedali_ur: { source: 'alquran', id: 'ur.ahmedali', label: 'Ahmed Ali (Urdu Translation)', lang: 'ur' },
  messageofquran_asad: { source: 'alquran', id: 'en.asad', label: 'The Message of the Quran — Asad (EN)', lang: 'en' },
  // Tafsirs via spa5k/tafsir_api (CDN primary @main with @v1.2.3 fallback)
  tafsiribnkathir: { source: 'tafsir', id: 'en-tafisr-ibn-kathir', altId: 'ur-tafseer-ibn-e-kaseer', label: 'Tafsir Ibn Kathir (English)', altLabel: 'Tafsir Ibn Kathir (Urdu)', arId: 'ar-tafsir-ibn-kathir', lang: 'en' },
  bayanulquran: { source: 'tafsir', id: 'ur-tafsir-bayan-ul-quran', label: 'Tafsir Bayan-ul-Quran (Urdu)', lang: 'ur' },
  maarifquran: { source: 'tafsir', id: 'en-tafsir-maarif-ul-quran', label: 'Ma\'arif al-Quran (English)', lang: 'en' },
  tafsirtabari: { source: 'tafsir', id: 'ar-tafsir-al-tabari', label: 'Tafsir al-Tabari (Arabic)', lang: 'ar' },
  tafsirqurtubi: { source: 'tafsir', id: 'ar-tafseer-al-qurtubi', label: 'Tafsir al-Qurtubi (Arabic)', lang: 'ar' },
  tafsirbaghawi: { source: 'tafsir', id: 'ar-tafsir-al-baghawi', label: 'Tafsir al-Baghawi (Arabic)', lang: 'ar' },
  tafsirsadi: { source: 'tafsir', id: 'ar-tafseer-al-saddi', label: 'Tafsir as-Sa\'di (Arabic)', lang: 'ar' }
};

// --- 10 LIVE CDN SUNNI HADITH COLLECTIONS (fawazahmed0/hadith-api@1) ---
const SUNNI_LIVE_BOOKS = [
  {
    id: 'bukhari', title: 'Sahih al-Bukhari', author: 'Imam al-Bukhari', category: 'Kutub al-Sittah',
    countLabel: '~7,563', uniqueTag: 'LIQA (DIRECT MEETING) FILTER',
    uniqueDetail: 'Imam Bukhari ne har rawi aur uske ustad ki zindagi mein seedhi mulaqat (Liqa) ki sakht shart rakhi.',
    numberingSystem: 'Intl: Darussalam / Sunnah.com', era: '194–256 AH', sunnahSlug: 'bukhari', isLive: true,
    editions: { ar: 'ara-bukhari', en: 'eng-bukhari', ur: 'urd-bukhari' },
    sampleTopics: ['Revelation', 'Iman', 'Salah', 'Fadak / Khums']
  },
  {
    id: 'muslim', title: 'Sahih Muslim', author: 'Imam Muslim', category: 'Kutub al-Sittah',
    countLabel: '~7,563', uniqueTag: 'SINGLE-PLACE CHAIN GROUPING',
    uniqueDetail: 'Sabhi sanadon ko ek hi jagah ikattha karta hai aur Mu\'asirah (contemporary) ko kaafi manta hai.',
    numberingSystem: 'Intl: Darussalam • Arabic: Fu\'ad Abdul Baqi', era: '204–261 AH', sunnahSlug: 'muslim', isLive: true,
    editions: { ar: 'ara-muslim', en: 'eng-muslim', ur: 'urd-muslim' },
    sampleTopics: ['Iman', 'Ghadir', 'Qirtas', 'Jihad']
  },
  {
    id: 'abudawud', title: 'Sunan Abi Dawud', author: 'Imam Abu Dawud', category: 'Kutub al-Sittah',
    countLabel: '~5,274', uniqueTag: 'FIQH & LEGAL CORE',
    uniqueDetail: 'Khaaskar ahkam aur fiqh ki hadeeson ka chuna hua khazana; har sanad par silence ya note rakhta hai.',
    numberingSystem: 'Intl: Darussalam / Sunnah.com', era: '202–275 AH', sunnahSlug: 'abudawud', isLive: true,
    editions: { ar: 'ara-abudawud', en: 'eng-abudawud', ur: 'urd-abudawud' },
    sampleTopics: ['Purification', 'Salah', 'Kharaj / Fay\'', 'Sunnah']
  },
  {
    id: 'tirmidhi', title: 'Jami\' at-Tirmidhi', author: 'Imam at-Tirmidhi', category: 'Kutub al-Sittah',
    countLabel: '~3,956', uniqueTag: 'BUILT-IN GRADING PIONEER',
    uniqueDetail: 'Har hadith ke foran baad Sahih / Hasan / Gharib grade aur Imamon ki rai likhne wali pehli kitab.',
    numberingSystem: 'Intl: Darussalam / Sunnah.com', era: '209–279 AH', sunnahSlug: 'tirmidhi', isLive: true,
    editions: { ar: 'ara-tirmidhi', en: 'eng-tirmidhi', ur: 'urd-tirmidhi' },
    sampleTopics: ['Manaqib', 'Tafsir', 'Fitan', 'Birr']
  },
  {
    id: 'nasai', title: 'Sunan an-Nasa\'i', author: 'Imam an-Nasa\'i', category: 'Kutub al-Sittah',
    countLabel: '~5,758', uniqueTag: 'SUBTLE ILLAT HUNTER',
    uniqueDetail: 'Sunan al-Sughra — barik sanadi aib (Illat) ko pakadne mein Bukhari/Muslim ke baad sabse sakht.',
    numberingSystem: 'Intl: Darussalam / Sunnah.com', era: '215–303 AH', sunnahSlug: 'nasai', isLive: true,
    editions: { ar: 'ara-nasai', en: 'eng-nasai', ur: 'urd-nasai' },
    sampleTopics: ['Salah', 'Zakah', 'Fasting', 'Faith']
  },
  {
    id: 'ibnmajah', title: 'Sunan Ibn Majah', author: 'Imam Ibn Majah', category: 'Kutub al-Sittah',
    countLabel: '~4,341', uniqueTag: 'ZAWA\'ID NARRATIONS',
    uniqueDetail: 'Isme ~1,339 aisi hadeesein hain jo baqi 5 kitabon mein nahi — isliye sanad check zaroori hai.',
    numberingSystem: 'Intl: Darussalam / Sunnah.com', era: '209–273 AH', sunnahSlug: 'ibnmajah', isLive: true,
    editions: { ar: 'ara-ibnmajah', en: 'eng-ibnmajah', ur: 'urd-ibnmajah' },
    sampleTopics: ['Introduction', 'Sunnah', 'Fitan', 'Zuhd']
  },
  {
    id: 'malik', title: 'Muwatta Imam Malik', author: 'Imam Malik ibn Anas', category: 'Early Classic',
    countLabel: '~1,858', uniqueTag: 'EARLIEST SURVIVING CODEX',
    uniqueDetail: 'Madinah ke amal aur pehli sadi ke rawiyon ko sanad ke sath jama karne wala sabse purana majmua.',
    numberingSystem: 'Intl: Yahya Laythi / Sunnah.com', era: '93–179 AH', sunnahSlug: 'malik', isLive: true,
    editions: { ar: 'ara-malik', en: 'eng-malik', ur: 'urd-malik' },
    sampleTopics: ['Salah', 'Zakah', 'Inheritance', 'Amal Ahl al-Madinah']
  },
  {
    id: 'nawawi', title: '40 Hadith an-Nawawi', author: 'Imam an-Nawawi', category: 'Foundational',
    countLabel: '42', uniqueTag: '42 PILLARS OF ISLAM',
    uniqueDetail: 'Poore deen ke buniyadi qawaneen aur usoolon ko sirf 42 hadithon mein sameta gaya hai.',
    numberingSystem: 'Intl: Standard 1–42', era: '631–676 AH', sunnahSlug: 'nawawi40', isLive: true,
    editions: { ar: 'ara-nawawi', en: 'eng-nawawi', ur: 'urd-nawawi' },
    sampleTopics: ['Niyyah', 'Islam/Iman/Ihsan', 'Halal/Haram', 'Bid\'ah']
  },
  {
    id: 'qudsi', title: '40 Hadith Qudsi', author: 'Compiled Classical', category: 'Foundational',
    countLabel: '40', uniqueTag: 'DIRECT DIVINE ADDRESS',
    uniqueDetail: 'Ma\'na Allah ka aur lafz Nabi (SAW) ke — ruhani rabt aur maghfirat par mubni 40 riwayaat.',
    numberingSystem: 'Intl: Standard 1–40', era: 'Classical', sunnahSlug: 'qudsi40', isLive: true,
    editions: { ar: 'ara-qudsi', en: 'eng-qudsi', ur: 'urd-qudsi' },
    sampleTopics: ['Mercy', 'Tawbah', 'Qiyamah', 'Fasting']
  },
  {
    id: 'dehlawi', title: '40 Hadith Shah Waliullah', author: 'Shah Waliullah Dehlawi', category: 'Subcontinent Classic',
    countLabel: '40', uniqueTag: 'SHAH WALIULLAH SELECTION',
    uniqueDetail: 'Barr-e-Sagheer mein ilm-e-hadith ko zinda karne wale imam ki 40 chuni hui riwayaat.',
    numberingSystem: 'Intl: Standard 1–40', era: '1703–1762 CE', sunnahSlug: 'dehlawi40', isLive: true,
    editions: { ar: 'ara-dehlawi', en: 'eng-dehlawi', ur: 'urd-dehlawi' },
    sampleTopics: ['Tawheed', 'Justice', 'Knowledge', 'Ethics']
  }
];

// --- COMPLETE SUNNI / ALA HAZRAT / BARELVI / DEOBANDI / SALAFI / CLASSICAL CATALOG ---
const SUNNI_ARCHIVAL_BOOKS = buildBooks([
  // Major Classical Hadith
  ['musnadahmad', 'Musnad Imam Ahmad', 'Imam Ahmad ibn Hanbal', 'Major Musnad', '~27,647', 'SAHABA-WISE ENCYCLOPEDIA', 'Har Sahabi ki sabhi riwayaat ek jagah; Shu\'ayb al-Arna\'ut grading zaroori.', 'Ar-Risalah #', '164–241 AH'],
  ['darimi', 'Sunan ad-Darimi', 'Imam ad-Darimi', 'Major Sunan', '~3,503', 'EARLY MUQADDIMAH', 'Nabi ke daur, sunnat aur fiqh-ul-hadith par behtareen ibtidai bab.', 'Husayn Salim Asad #', '181–255 AH'],
  ['adabmufrad', 'Al-Adab al-Mufrad', 'Imam al-Bukhari', 'Ethics & Manners', '~1,322', 'AKHLAQ COMPENDIUM', 'Walidain, padosi aur samaji adab par Bukhari ka alag majmua.', 'Sunnah.com #', '194–256 AH', { sunnahSlug: 'adab' }],
  ['riyad', 'Riyad as-Salihin', 'Imam an-Nawawi', 'Daily Tazkiyah', '~1,896', 'PRACTICAL LIFE MANUAL', 'Aam musalman ke liye Quran + Hadith ka roohani aur amli dastur.', 'Sunnah.com #', '631–676 AH', { sunnahSlug: 'riyadussalihin' }],
  ['mishkat', 'Mishkat al-Masabih', 'Al-Khatib at-Tabrizi', 'Comprehensive', '~6,294', '3-TIER GRADING', 'Bukhari/Muslim, baqi Sunan aur mursal/khas riwayaat alag faslon mein.', 'Albani / Sunnah.com #', 'd. 741 AH', { sunnahSlug: 'mishkat' }],
  ['bulugh', 'Bulugh al-Maram', 'Ibn Hajar al-Asqalani', 'Fiqh Hadith', '~1,568', 'COMPARATIVE FIQH PROOF', 'Har masle mein sahih tareen dalil aur uska darja darj.', 'Sunnah.com #', '773–852 AH', { sunnahSlug: 'bulugh' }],
  ['shamail', 'Ash-Shama\'il al-Muhammadiyya', 'Imam at-Tirmidhi', 'Sirah & Character', '~415', 'PROPHETIC PORTRAIT', 'Nabi (SAW) ki surat, libas, khana, hansi aur aadat ka bayaan.', 'Sunnah.com #', '209–279 AH', { sunnahSlug: 'shamail' }],
  ['ibnhibban', 'Sahih Ibn Hibban', 'Ibn Hibban', 'Major Musnad', '~7,491', 'INDEPENDENT SAHIH SYSTEM', 'A unique topical sequence; independent rawi tawthiq audited by Dhahabi/Arna\'ut.', 'Al-Ihsan #', '270–354 AH'],
  ['hakim', 'Al-Mustadrak ala as-Sahihayn', 'Al-Hakim al-Nisapuri', 'Major Musnad', '~8,803', 'MUSTADRAK + DHAHABI CHECK', 'Jo hadeesein Bukhari/Muslim mein chhoot gayin — Dhahabi ka Talkhis check zaroori.', 'Mustadrak Vol:Page', '321–405 AH'],
  ['ibnkhuzaymah', 'Sahih Ibn Khuzaymah', 'Ibn Khuzaymah', 'Major Musnad', '~3,079', 'CAREFUL AUTHENTICATOR', 'Tawheed aur fiqh ki sahih riwayaat; al-A\'zami numbering standard.', 'Al-A\'zami #', '223–311 AH'],
  ['daraqutni', 'Sunan ad-Daraqutni', 'Imam ad-Daraqutni', 'Major Sunan', '~4,836', 'ILLAT & DISPUTED CHAINS', 'Barik sanadi kharabi aur mut\'arid riwayaat par imami tahqeeq.', 'Ar-Risalah #', '306–385 AH'],
  ['bayhaqi_kubra', 'As-Sunan al-Kubra (al-Bayhaqi)', 'Imam al-Bayhaqi', 'Major Sunan', '~21,812', 'LARGEST FIQH SUNAN', 'Ahkam aur Shafi\'i/comparative dalail ka sabse bada hadith archive.', 'Al-Turki #', '384–458 AH'],
  ['nasai_kubra', 'As-Sunan al-Kubra (an-Nasa\'i)', 'Imam an-Nasa\'i', 'Major Sunan', '~11,880', 'INCLUDES KHASA\'IS ALI', 'An-Nasa\'i ka bada asl majmua jisme Kitab al-Khasa\'is bhi shamil hai.', 'Ar-Risalah #', '215–303 AH'],
  ['abdurrazzaq', 'Musannaf Abd al-Razzaq', 'Abd al-Razzaq al-San\'ani', 'Early Classic', '~21,033', '2ND-CENTURY ATHAR', 'Bukhari ke daur se pehle Sahaba aur Tabi\'in ke fatwe aur riwayaat.', 'Al-A\'zami #', '126–211 AH'],
  ['ibnabishaybah', 'Musannaf Ibn Abi Shaybah', 'Ibn Abi Shaybah', 'Early Classic', '~37,943', 'KUFA ARCHIVE GIANT', 'Salaf ke aqwal, maghazi aur fada\'il — early history ka buniyaadi srot.', 'Awwamah #', '159–235 AH'],
  ['tabarani_kabir', 'Al-Mu\'jam al-Kabir', 'Imam at-Tabarani', 'Major Musnad', '~25,000', 'ALPHABETICAL SAHABA', 'Sahaba ke naam se tarteeb — kam milne wali riwayaat ka khazana.', 'Salafi #', '260–360 AH'],
  ['tabarani_awsat', 'Al-Mu\'jam al-Awsat', 'Imam at-Tabarani', 'Major Musnad', '~9,489', 'UNIQUE GHARIB CHAINS', 'At-Tabarani ki apni munfarid asanid aur unpar unke notes.', 'Dar al-Haramayn #', '260–360 AH'],
  ['abuyala', 'Musnad Abu Ya\'la', 'Abu Ya\'la al-Mawsili', 'Major Musnad', '~7,555', 'EARLY MUSNAD SOURCE', 'Al-Haythami ke Majma\' az-Zawa\'id ka ahem srot.', 'Husayn Salim Asad #', '210–307 AH'],
  ['shuab_iman', 'Shu\'ab al-Iman', 'Imam al-Bayhaqi', 'Daily Tazkiyah', '~10,756', '77 BRANCHES OF FAITH', 'Iman ki sabhi shakhoin par Quran, Hadith aur Athar ka encyclopedia.', 'Dar al-Salafiyyah #', '384–458 AH'],

  // ALA HAZRAT (Imam Ahmad Raza Khan) — ALL 36 WORKS
  ['fatawarazawiyya', 'Fatawa Razawiyya (30 Vols)', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '30 Vols', '30-VOL FIQH ENCYCLOPEDIA', 'Hanafi fiqh, usool, kalam aur 20th-century masail par Ala Hazrat ka sabse bada majmua.', 'Vol:Page (Raza Foundation)', '1856–1921 CE', ['Kitab al-Taharah', 'Kitab al-Salah', 'Ilm-e-Ghayb & Noor', 'Fiqh al-Mu\'amalat']],
  ['kanzuliman', 'Kanzul Iman (Quran Translation)', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', 'Full Quran', 'LIVE VERBATIM URDU', 'Adab aur tawheed-e-khalis ke nazariye se likha gaya Urdu tarjuma — live AlQuran Cloud text.', 'Surah:Ayah', '1911 CE'],
  ['husamulharamayn', 'Husam al-Haramayn', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'HARAMAYN POLEMIC AUDIT', '1906 mein 4 ibaraton par likha gaya fatwa aur 33 ulama ki ta\'eed — neutral text audit zaroori.', 'Section:Page', '1906 CE', ['Background 1906', '4 Cited Passages', 'Al-Muhannad Response', 'Neutral Audit']],
  ['dawlahmakkiyyah', 'Al-Dawlah al-Makkiyyah', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'ILM-E-GHAYB TREATISE', 'Makkah mein 8 ghanton mein likhi gayi kitab — Ilm-e-Ghayb (Ata\'i vs Zati) par behas.', 'Chapter:Page', '1906 CE'],
  ['hadaiqebakhshish', 'Hadaiq-e-Bakhshish', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '3 Parts', 'CLASSIC NAAT DIWAN', 'Urdu, Arabic aur Farsi naat-o-qasaa\'id — adab aur aqidah ke zariye izhar.', 'Part:Poet Line', '1907 CE'],
  ['tamheedeiman', 'Tamheed-e-Iman', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'CORE AQIDAH SUMMARY', 'Iman ki sharton aur tazeem-e-Risalat par buniyadi Urdu risala.', 'Section', '1908 CE'],
  ['malfoozat_alahazrat', 'Malfoozat-e-Ala Hazrat', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '4 Parts', 'RECORDED Q&A SESSIONS', 'Mazhar-e-Ilm majalis mein pooche gaye rozmarra sawalat aur unke jawabat.', 'Part:Session', '1918–1921 CE'],
  ['mutaqadmuntaqad', 'Al-Mu\'taqad al-Muntaqad', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'ARABIC HASHIYAH AQIDAH', 'Fadl al-Rasul Badayuni ke aqidah risale par mufassil tahqeeqi hashiyah.', 'Bab:Page', '1902 CE'],
  ['amnwaula', 'Al-Amn wa al-\'Ula', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'INTERCESSION & NAAT', 'Ya Rasool Allah (SAW) pukaarne aur iste\'anat ke dalail par kitab.', 'Section', '1893 CE'],
  ['subhanal_subbuh', 'Subhan al-Subbuh', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'IMKAN-E-KADHIB DEBATE', 'Kalam ke masle "Imkan-e-Kadhib" par mufassil Arabic/Urdu behas.', 'Chapter', '1890 CE'],
  ['kawkabat_shihabiyyah', 'Al-Kawkabat al-Shihabiyyah', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'KUFRIYAT LEGAL RULES', 'Takfir ke sakht usool aur ikhtilafi ibaraton ki shar\'i tashreeh.', 'Fasl', '1894 CE'],
  ['jaddul_mumtar', 'Jadd al-Mumtar (7 Vols)', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '7 Vols', 'RADD AL-MUHTAR HASHIYAH', 'Ibn Abidin Shami ke Radd al-Muhtar par gehra Arabic fiqhi hashiyah.', 'Vol:Kitab', '1910s CE'],
  ['ahkameshariat', 'Ahkam-e-Shariat', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '3 Parts', 'COMPACT FATAWA SERIES', 'Aam musalmanon ke liye chhote aur seedhe shar\'i sawalat ke jawabat.', 'Part:Q#', '1916 CE'],
  ['irfaneshariat', 'Irfan-e-Shariat', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '3 Parts', 'DAILY SHARI\'AH Q&A', 'Nikah, namaz, mu\'amalat aur aqidah par qadam-ba-qadam rehnumai.', 'Part:Q#', '1914 CE'],
  ['tajalli_yaqin', 'Tajalli al-Yaqin', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'PROPHETIC MERITS', 'Nabi (SAW) ke kamalat aur aala martabe ke hawale se risala.', 'Section', '1888 CE'],
  ['shumulul_islam', 'Shumul al-Islam', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'PRINCIPLES OF TAKFIR', 'Deen mein dakhil hone aur ihtiyat-e-takfir ke qawaneen.', 'Rule #', '1897 CE'],
  ['kiflulfaqih', 'Kifl al-Faqih al-Fahim', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', '1906 PAPER CURRENCY FIQH', 'Makkah mein 1906 mein kagaz ke note (paper currency) par likha lajawab fiqhi risala.', 'Fasl', '1906 CE'],
  ['fatawaalharamayn', 'Fatawa al-Haramayn', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'MAKKAH-MADINAH ANSWERS', 'Haramayn ke ulama ke sawalon par Arabic mein likhe gaye jawabat.', 'Q#', '1900 CE'],
  ['fatawaafriqiyah', 'Fatawa Afriqiyah', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'SOUTH AFRICA FATWAS', 'South Africa ke musalmanon ke fiqhi aur samaji sawalon ka majmua.', 'Q#', '1918 CE'],
  ['ilamulalam', 'I\'lam al-A\'lam', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'POLITICAL & FIQHI VIEW', 'Hindustan ke shar\'i status (Dar al-Islam vs Dar al-Harb) par tahqeeq.', 'Section', '1888 CE'],
  ['zulalulanqa', 'Al-Zulal al-Anqa', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'TAHARAH & WATER FIQH', 'Makkah ke pani aur bahr-e-mutawassit ke masle par tahqeeqi risala.', 'Fasl', '1900 CE'],
  ['matlaulqamarayn', 'Matla\' al-Qamarayn', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'QURAN & PROPHETSHIP', 'Quraish/Bani Hashim aur risalat ke fazail par tahqeeq.', 'Section', '1900s CE'],
  ['fadlulmawhibi', 'Al-Fadl al-Mawhibi', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'FIQH OF KNOWLEDGE', 'Ta\'lim, adab aur ikhtilaf ke usoolon par mukhtasar risala.', 'Section', '1900s CE'],
  ['munirulayn', 'Munir al-\'Ayn', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'KISSING THUMBS (TAQBIL)', 'Azan ke waqt angoothe choomne ki riwayaat aur usooli behas — hadith grading zaroori.', 'Bab', '1890s CE'],
  ['iqamatulqiyamah', 'Iqamat al-Qiyamah', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'QIYAM IN MAWLID', 'Milad mein qiyam ke jawaz aur dalail par likha risala.', 'Section', '1882 CE'],
  ['wazifahkarimah', 'Al-Wazifah al-Karimah', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'AUTHENTIC DAILY ADHKAR', 'Subah-shaam ki masnoon duaon aur wazifon ka chhota majmua.', 'Section', '1919 CE'],
  ['hayatulmawat', 'Hayat al-Mawat', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'SAMA\' AL-MAWTA TREATISE', 'Qabr aur sama\' al-mawta (kya murde sunte hain) par behas — Bukhari 3976 vs Fatir 22.', 'Fasl', '1887 CE'],
  ['anwarulintibah', 'Anwar al-Intibah', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'Q&A ON NOOR & BASHAR', 'Nooraniyat aur bashariyat ke mut\'aliq amli aur kalami risala.', 'Fasl', '1900s CE'],
  ['mahajjatmutamanah', 'Al-Mahajjat al-Mu\'tamanah', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'NON-COOPERATION VIEW', '1920 ki tehreek aur political fatawa se mut\'aliq ikhtilafi risala.', 'Section', '1920 CE'],
  ['salatulsafa', 'Salat al-Safa', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'DUROOD & NOORANIYAT', 'Nabi (SAW) par durood ke fazail aur noor se mut\'aliq ibaraton ki tashreeh.', 'Section', '1900s CE'],
  ['fawzemubin', 'Fawz-e-Mubin', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'ASTRONOMY & SCIENCE', 'Harkat-e-zamin (Earth motion) par purane falsafe se bahas — modern astronomy se audit zaroori.', 'Section', '1920 CE'],
  ['tadbirefalah', 'Tadbir-e-Falah-o-Nijat', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'ECONOMIC REFORM 1912', '1912 mein Muslim economic self-reliance par Ala Hazrat ke 4 nuktay.', 'Point #', '1912 CE'],
  ['wasayasharif', 'Wasaya Sharif', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'FINAL TESTAMENT', 'Imam Ahmad Raza Khan ki aakhiri wasiyat aur nasihatnama.', 'Section', '1921 CE'],
  ['raddarrafadah', 'Radd ar-Rafadah', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'EARLY SHIA-SUNNI POLEMIC', 'Tabarra aur aqidah-e-khilafat par sakht polemical risala — neutral audit zaroori.', 'Section', '1903 CE'],
  ['dawamulaysh', 'Dawam al-\'Aysh', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'KHILAFAT & QURAYSH', 'Imamat ke Quraysh se hone wali riwayaat par tehqeeqi risala.', 'Fasl', '1921 CE'],
  ['nahiyulakid', 'Al-Nahi al-Akid', 'Imam Ahmad Raza Khan', 'Ala Hazrat / Barelvi', '1 Vol', 'PROSTRATION OF RESPECT', 'Ghair-Allah ko sajda-e-tazeemi ke sakht haram hone par risala.', 'Section', '1890s CE'],

  // Other Barelvi / Ahle Sunnat Ulama
  ['tafsirenaimi', 'Tafsir-e-Na\'imi (11 Vols)', 'Mufti Ahmad Yar Khan Na\'imi', 'Barelvi Ulama', '11 Vols', 'SHAN-E-NUZOOL + SUFI', 'Kanzul Iman ke sath tafseeli tashreeh aur roohani nukaat.', 'Vol:Surah', '1944–1971 CE'],
  ['miratulmanajih', 'Mir\'at al-Manajih (8 Vols)', 'Mufti Ahmad Yar Khan Na\'imi', 'Barelvi Ulama', '8 Vols', 'URDU MISHKAT SHARH', 'Mishkat al-Masabih ki sabse mashhoor Urdu sharh.', 'Vol:Hadith #', '1950s CE'],
  ['jaalhaq', 'Ja\' al-Haq', 'Mufti Ahmad Yar Khan Na\'imi', 'Barelvi Ulama', '2 Parts', 'MASLA-WISE DALEEL', 'Ilm-e-Ghayb, Milad, Hazir-o-Nazir aur Tawassul par dalail — neutral cross-check zaroori.', 'Part:Chapter', '1950s CE'],
  ['islamizindagi', 'Islami Zindagi', 'Mufti Ahmad Yar Khan Na\'imi', 'Barelvi Ulama', '1 Vol', 'DAILY SUNNAH ETIQUETTE', 'Ghar, shadi, libas aur rozmarra zindagi ke amli qaide.', 'Chapter', '1940s CE'],
  ['nuruhirfan', 'Nur al-Irfan (Hashiyah)', 'Mufti Ahmad Yar Khan Na\'imi', 'Barelvi Ulama', '1 Vol', 'CONCISE QURAN MARGIN', 'Kanzul Iman par mukhtasar aur seedha Urdu hashiyah.', 'Surah:Ayah', '1957 CE'],
  ['bahareshariat', 'Bahar-e-Shariat (20 Parts)', 'Mufti Amjad Ali A\'zami', 'Barelvi Ulama', '20 Parts', 'URDU HANAFI ENCYCLOPEDIA', 'Hanafi masail ki sabse aasan aur mustanad Urdu kitab.', 'Part:Chapter', '1920s–1948 CE'],
  ['fatawaamjadiyyah', 'Fatawa Amjadiyyah (4 Vols)', 'Mufti Amjad Ali A\'zami', 'Barelvi Ulama', '4 Vols', 'PRACTICAL FATWAS', 'Amli aur naye daur ke fiqhi sawalon ke jawabat.', 'Vol:Page', '1940s CE'],
  ['fatawamustafawiyyah', 'Fatawa Mustafawiyyah', 'Mufti Azam Mustafa Raza Khan', 'Barelvi Ulama', '1 Vol', 'MUFTI AZAM VERDICTS', 'Ala Hazrat ke chhote bete ka fiqhi aur aqidah majmua.', 'Kitab:Q#', '20th c.'],
  ['samanebakhshish', 'Saman-e-Bakhshish', 'Mufti Azam Mustafa Raza Khan', 'Barelvi Ulama', '1 Vol', 'DEVOTIONAL POETRY', 'Naat aur munajat ka mashhoor majmua.', 'Poem', '20th c.'],
  ['azharul_fatawa', 'Majmu\'a Fatawa (Tajush Shariah)', 'Mufti Akhtar Raza Khan', 'Barelvi Ulama', '1+ Vols', 'CONTEMPORARY FATWAS', 'Jadeed masail (TV, banking, moonsighting) par Barelvi mauqif.', 'Section', '1943–2018 CE'],
  ['safinaebakhshish', 'Safina-e-Bakhshish', 'Mufti Akhtar Raza Khan', 'Barelvi Ulama', '1 Vol', 'MODERN NAAT DIWAN', 'Urdu aur Arabic naat-o-manqabat.', 'Poem', '20th–21st c.'],
  ['tibyanulquran_saeedi', 'Tibyan al-Quran (12 Vols)', 'Allama Ghulam Rasul Saeedi', 'Barelvi Ulama', '12 Vols', 'COMPARATIVE MODERN TAFSIR', 'Hadith aur modern fiqh ko jod kar likhi gayi tafseeli tafsir.', 'Vol:Surah', '1990s–2000s'],
  ['nimatulbari', 'Ni\'mat al-Bari (16 Vols)', 'Allama Ghulam Rasul Saeedi', 'Barelvi Ulama', '16 Vols', 'URDU BUKHARI SHARH', 'Sahih al-Bukhari ki gehri aur jadeed Urdu sharh.', 'Vol:Hadith #', '2000s'],
  ['sharhmuslim_saeedi', 'Sharh Sahih Muslim (7 Vols)', 'Allama Ghulam Rasul Saeedi', 'Barelvi Ulama', '7 Vols', 'URDU MUSLIM SHARH', 'Fiqhi ikhtilafat aur modern answers ke sath Muslim ki sharh.', 'Vol:Hadith #', '1990s'],
  ['tauzihulbayan', 'Tauzih-ul-Bayan', 'Allama Ghulam Rasul Saeedi', 'Barelvi Ulama', '1 Vol', 'BALANCED MASLAK NOTES', 'Mukhtalif masalik ke masail par tahqeeqi jayza.', 'Chapter', '20th c.'],
  ['saifulchistiyai', 'Saif-e-Chishtiyai', 'Pir Mehr Ali Shah Golrawi', 'Barelvi Ulama', '1 Vol', 'Khatm-e-Nubuwwat DEFENSE', 'Qadiyaniyat ke radd mein likhi gayi mashhoor kitab.', 'Chapter', '1902 CE'],
  ['shamsulhidayah', 'Shams-ul-Hidayah', 'Pir Mehr Ali Shah Golrawi', 'Barelvi Ulama', '1 Vol', 'NOOR & HAYAT-E-MASIH', 'Hayat-e-Isa (AS) aur khatm-e-nubuwwat par behas.', 'Chapter', '1900 CE'],
  ['tahqiqulhaq_naqi', 'Tahqiq-ul-Haq (Radd)', 'Maulana Naqi Ali Khan', 'Barelvi Ulama', '1 Vol', 'ALA HAZRAT\'S FATHER', '19th century ke aqidah debate aur ilmi buniyad.', 'Section', '19th c.'],
  ['surur_qulub', 'Surur al-Qulub fi Zikr al-Mahbub', 'Maulana Naqi Ali Khan', 'Barelvi Ulama', '1 Vol', 'SIRAH CLASSIC', 'Nabi (SAW) ki wiladat aur sirah par purani Urdu kitab.', 'Chapter', '19th c.'],
  ['zalzala_arshad', 'Zalzala', 'Allama Arshadul Qadiri', 'Barelvi Ulama', '1 Vol', 'BARELVI-DEOBANDI DEBATE', 'Ibaraton ka muqabla — neutral cross-check lazmi.', 'Section', '1970s CE'],
  ['irfanulquran_qadri', 'Irfan-ul-Quran (Translation)', 'Dr. Tahir-ul-Qadri', 'Barelvi Ulama', 'Full Quran', 'LIVE VERBATIM URDU', 'Modern Urdu muhawre mein likha gaya tarjuma — live AlQuran Cloud text.', 'Surah:Ayah', '2005 CE'],
  ['minhajussawi', 'Minhaj-us-Sawi', 'Dr. Tahir-ul-Qadri', 'Barelvi Ulama', '1 Vol', 'TOPICAL HADITH COLLECTION', '1,100+ hadeesein aqidah, fazail aur ibadat par.', 'Bab:Hadith #', '2000s'],
  ['khazainulirfan', 'Khaza\'in al-Irfan', 'Allama Na\'imuddin Muradabadi', 'Barelvi Ulama', '1 Vol', 'COMPANION TO KANZUL IMAN', 'Kanzul Iman ke sath sabse ziyada padha jane wala hashiyah.', 'Surah:Ayah', '1920s CE'],
  ['nuzhatulqari', 'Nuzhat al-Qari (5 Vols)', 'Mufti Sharif-ul-Haq Amjadi', 'Barelvi Ulama', '5 Vols', 'BUKHARI URDU SHARH', 'Hanafi/Barelvi nuqta-e-nazar se Bukhari ki tafseeli sharh.', 'Vol:Kitab', '1980s CE'],

  // Deobandi & Akabir Hanafi
  ['taqreer_nanautvi', 'Qasim-ul-Uloom & Tahzir-un-Nas', 'Maulana Qasim Nanautvi', 'Deobandi / Hanafi', '1 Vol', 'FOUNDER OF DEOBAND', 'Khatm-e-Nubuwwat (zati/zamani) ki mashhoor behas — neutral audit zaroori.', 'Section', '1833–1880 CE'],
  ['fatawarashidiyya', 'Fatawa Rashidiyya', 'Maulana Rashid Ahmad Gangohi', 'Deobandi / Hanafi', '1 Vol', 'EARLY DEOBAND FATWAS', '19th-century fiqhi aur bid\'at se mut\'aliq sakht fatwe.', 'Kitab:Q#', '1829–1905 CE'],
  ['fatawadeoband', 'Fatawa Darul Uloom Deoband', 'Mufti Aziz-ur-Rahman', 'Deobandi / Hanafi', '18 Vols', 'INSTITUTIONAL ARCHIVE', 'Darul Uloom Deoband ka sabse bada rasmi fatawa majmua.', 'Vol:Page', '20th c.'],
  ['almuhannad', 'Al-Muhannad ala al-Mufannad', 'Maulana Khalil Ahmad Saharanpuri', 'Deobandi / Hanafi', '1 Vol', '1907 DEOBAND RESPONSE', 'Husam al-Haramayn ke jawabi bayan mein 26 sawalat ke jawabat.', 'Q# 1–26', '1907 CE'],
  ['badhlulmajhud', 'Badhl al-Majhud (14 Vols)', 'Maulana Khalil Ahmad Saharanpuri', 'Deobandi / Hanafi', '14 Vols', 'ARABIC ABU DAWUD SHARH', 'Hanafi fiqhi dalail ke sath Sunan Abi Dawud ki mufassil sharh.', 'Vol:Hadith #', '1920s CE'],
  ['bayanulquran', 'Tafsir Bayan-ul-Quran (Live!)', 'Maulana Ashraf Ali Thanwi / Dr. Israr', 'Deobandi / Hanafi', 'Full Quran', 'LIVE URDU TAFSIR CDN', 'Live spa5k API par Urdu Bayan-ul-Quran — seedha Surah-by-Surah padhein.', 'Surah:Ayah', '20th c.'],
  ['imdadulfatawa', 'Imdad al-Fatawa (6 Vols)', 'Maulana Ashraf Ali Thanwi', 'Deobandi / Hanafi', '6 Vols', 'SYSTEMATIC FATWA COMPENDIUM', 'Har masle ka usooli aur fiqhi jawab.', 'Vol:Q#', '1900s–1943 CE'],
  ['bahishtizewar', 'Bahishti Zewar', 'Maulana Ashraf Ali Thanwi', 'Deobandi / Hanafi', '11 Parts', 'HOUSEHOLD MANUAL', 'Khwateen aur aam musalmanon ke liye ibadat aur mu\'amalat.', 'Part:Bab', '1905 CE'],
  ['hifzuliman', 'Hifz-ul-Iman', 'Maulana Ashraf Ali Thanwi', 'Deobandi / Hanafi', '1 Vol', 'CONTESTED 1901 TREATISE', 'Ilm-e-Ghayb par mutanaza\' ibarat — neutral comparative audit zaroori.', 'Page', '1901 CE'],
  ['faydalbari', 'Fayd al-Bari (4 Vols)', 'Allama Anwar Shah Kashmiri', 'Deobandi / Hanafi', '4 Vols', 'MASTER BUKHARI LECTURES', 'Hadith ke barik nukaat par Arabic mein bemisal Bukhari sharh.', 'Vol:Kitab', '1930s CE'],
  ['ikfarulmulhidin', 'Ikfar al-Mulhidin', 'Allama Anwar Shah Kashmiri', 'Deobandi / Hanafi', '1 Vol', 'TAKFIR & QADIYANI AUDIT', 'Zaruriyat-e-deen aur takfir ki hudood par tahqeeq.', 'Chapter', '1920s CE'],
  ['maarifussunan', 'Ma\'arif as-Sunan (6 Vols)', 'Allama Yusuf Banuri', 'Deobandi / Hanafi', '6 Vols', 'ARABIC TIRMIDHI SHARH', 'Kashmiri ki tahqeeq par mabni Tirmidhi ki aala sharh.', 'Vol:Hadith #', '1960s CE'],
  ['maarifquran', 'Ma\'arif al-Quran (8 Vols)', 'Mufti Muhammad Shafi', 'Deobandi / Hanafi', '8 Vols', 'LIVE ENGLISH TAFSIR CDN', 'Ahkam-ul-Quran ke sath modern masail — live English CDN text.', 'Surah:Ayah', '1960s CE'],
  ['ilassunan', 'I\'la as-Sunan (18 Vols)', 'Maulana Zafar Ahmad Usmani', 'Deobandi / Hanafi', '18 Vols', 'HANAFI HADITH DEFENSE', 'Hanafi fiqh ko marfu\' hadith aur athar se sabit karne ka bada project.', 'Vol:Hadith #', '1920s–1940s'],
  ['fathulmulhim', 'Fath al-Mulhim & Takmilah', 'Shabbir Ahmad & Taqi Usmani', 'Deobandi / Hanafi', '12 Vols', 'MUSLIM SHARH CLASSIC', 'Imam Muslim ki Arabic sharh (Takmilah modern finance ke sath).', 'Vol:Hadith #', '1930s–1990s'],
  ['tafsireusmani', 'Tafsir-e-Usmani', 'Allama Shabbir Ahmad Usmani', 'Deobandi / Hanafi', '1 Vol', 'SHAH WALIULLAH LINEAGE', 'Mahmud Hasan ke tarjume ke sath mufassil aur saaf Urdu tafsir.', 'Surah:Ayah', '1930s CE'],
  ['islamicfinance_taqi', 'Introduction to Islamic Finance', 'Mufti Taqi Usmani', 'Deobandi / Hanafi', '1 Vol', 'MODERN BANKING FIQH', 'Murabaha, Musharakah aur Sukuk par aalmi reference.', 'Chapter', '1998 CE'],
  ['fazail_amaal', 'Faza\'il-e-Amaal', 'Maulana Muhammad Zakariyya', 'Deobandi / Hanafi', '2 Vols', 'TABLIGHI MANUAL (AUDIT!)', 'Bahut mashhoor — lekin isme daif/kissa riwayaat ki sakht hadith verification zaroori hai.', 'Book:Story #', '1930s–1950s'],
  ['awjazulmasalik', 'Awjaz al-Masalik (18 Vols)', 'Maulana Muhammad Zakariyya', 'Deobandi / Hanafi', '18 Vols', 'MUWATTA ENCYCLOPEDIA', 'Maliki aur Hanafi fiqh ke taqabul ke sath Muwatta ki sabse badi sharh.', 'Vol:Hadith #', '1930s–1950s'],
  ['hayatussahaba', 'Hayat-us-Sahaba (3 Vols)', 'Maulana Muhammad Yusuf Kandhlawi', 'Deobandi / Hanafi', '3 Vols', 'SAHABA BIOGRAPHIES', 'Sahaba ki dawat, sabr aur qurbani ke waqiat — sanad audit zaroori.', 'Vol:Chapter', '1950s CE'],
  ['naqshehayat', 'Naqsh-e-Hayat', 'Maulana Husain Ahmad Madani', 'Deobandi / Hanafi', '2 Vols', 'AUTOBIOGRAPHY & HISTORY', 'Tehreek-e-azadi aur Deoband ki siyasi tareekh.', 'Vol:Chapter', '1953 CE'],
  ['muttahidaqawmiyat', 'Muttahida Qawmiyat aur Islam', 'Maulana Husain Ahmad Madani', 'Deobandi / Hanafi', '1 Vol', 'COMPOSITE NATIONALISM', 'Allama Iqbal ke sath mashhoor political debate.', 'Chapter', '1938 CE'],
  ['tarikh_nadwi', 'Tarikh-e-Dawat-o-Azimat', 'Abul Hasan Ali Nadwi', 'Deobandi / Hanafi', '5 Vols', 'REFORMER HISTORIES', 'Umar bin Abd al-Aziz se Shah Waliullah tak tajdeed ki tareekh.', 'Vol:Chapter', '1955–1980 CE'],
  ['islam_aur_musalman', 'What the World Lost', 'Abul Hasan Ali Nadwi', 'Deobandi / Hanafi', '1 Vol', 'CIVILIZATIONAL CRITIQUE', 'Musalmanon ke zawaal aur maghribi fikr ka tajziya.', 'Chapter', '1950 CE'],
  ['ahsanulfatawa', 'Ahsan al-Fatawa (10 Vols)', 'Mufti Rashid Ahmad Ludhianwi', 'Deobandi / Hanafi', '10 Vols', 'PRECISE MODERN FATWAS', 'Aam masail aur naye daur ke sakht muhakkik jawabat.', 'Vol:Page', '20th c.'],
  ['islamidastur_nomani', 'Irani Inqilab / Islam & Ahl-e-Hadith', 'Maulana Manzoor Nomani', 'Deobandi / Hanafi', '1 Vol', 'POLEMICAL WORKS (AUDIT)', 'Deoband ki janib se political/sectarian audits — neutral check zaroori.', 'Chapter', '1980s CE'],
  ['hujjatullah', 'Hujjat Allah al-Baligha', 'Shah Waliullah Dehlawi', 'Deobandi / Hanafi', '2 Vols', 'PHILOSOPHY OF SHARI\'AH', 'Ahkam-e-Ilahi ke asrar aur hikmat par be-nazir classical kitab.', 'Vol:Bab', '1750s CE'],
  ['izalatulkhafa', 'Izalat al-Khafa', 'Shah Waliullah Dehlawi', 'Deobandi / Hanafi', '2 Vols', 'KHILAFAH DEFENSE', 'Khilafat-e-Rashidah aur sahaba ke daur par classical Persian/Urdu kitab.', 'Vol:Maqsad', '18th c.'],

  // Ahl-e-Hadith / Salafi / Athari
  ['majmufatawa', 'Majmu\' al-Fatawa (37 Vols)', 'Ibn Taymiyyah', 'Ahl-e-Hadith / Salafi', '37 Vols', '37-VOL ATHARI ARCHIVE', 'Tawheed, fiqh, kalam aur tasawwuf par Ibn Taymiyyah ka bada majmua.', 'Vol:Page', '661–728 AH'],
  ['minhajussunnah', 'Minhaj as-Sunnah (9 Vols)', 'Ibn Taymiyyah', 'Ahl-e-Hadith / Salafi', '9 Vols', 'REBUTTAL TO HILLI (AUDIT!)', 'Allama Hilli ki Minhaj al-Karamah ka sakht jawab — kai jagah critical audit zaroori.', 'Vol:Page', '710 AH'],
  ['zadalmaad', 'Zad al-Ma\'ad (6 Vols)', 'Ibn Qayyim al-Jawziyyah', 'Ahl-e-Hadith / Salafi', '6 Vols', 'SIRAH + FIQH + TIBB', 'Nabi (SAW) ke rozmarra amal, jihad aur tibb-e-nabawi.', 'Vol:Page', '691–751 AH'],
  ['ilamalmuwaqqiin', 'I\'lam al-Muwaqqi\'in (4 Vols)', 'Ibn Qayyim al-Jawziyyah', 'Ahl-e-Hadith / Salafi', '4 Vols', 'USOOL & FATWA ETHICS', 'Taqlid par tanqeed aur ijtihad ke usool.', 'Vol:Page', '740s AH'],
  ['muhalla', 'Al-Muhalla (12 Vols)', 'Ibn Hazm al-Andalusi', 'Ahl-e-Hadith / Salafi', '12 Vols', 'ZAHIRI LITERALIST GIANT', 'Qiyas ko rad karke seedha zahiri dalil aur sakht naqd.', 'Vol:Masala #', '384–456 AH'],
  ['almughni', 'Al-Mughni (15 Vols)', 'Ibn Qudamah al-Maqdisi', 'Ahl-e-Hadith / Salafi', '15 Vols', 'COMPARATIVE FIQH MASTER', 'Hanbali, Hanafi, Shafi\'i, Maliki sabke dalail ka be-ta\'assub muqabla.', 'Vol:Masala #', '541–620 AH'],
  ['naylulawtar', 'Nayl al-Awtar (8 Vols)', 'Imam ash-Shawkani', 'Ahl-e-Hadith / Salafi', '8 Vols', 'NON-TAQLID SHARH', 'Muntaqa al-Akhbar ki dalil-based sharh.', 'Vol:Hadith #', '1173–1250 AH'],
  ['subulussalam', 'Subul as-Salam (4 Vols)', 'Imam as-San\'ani', 'Ahl-e-Hadith / Salafi', '4 Vols', 'BULUGH SHARH', 'Har hadith ki sanad aur fiqhi sabaq saaf lafzon mein.', 'Vol:Hadith #', '1099–1182 AH'],
  ['kitabattawhid', 'Kitab at-Tawhid', 'Muhammad ibn Abd al-Wahhab', 'Ahl-e-Hadith / Salafi', '1 Vol', 'TAWHEED TEXTBOOK', 'Shirk aur tawheed-e-ibadat par chhote abwab — 66 chapters.', 'Bab #', '1703–1792 CE'],
  ['silsilasahihah', 'Silsilah al-Ahadith as-Sahihah', 'Nasiruddin al-Albani', 'Ahl-e-Hadith / Salafi', '7 Vols', 'MODERN SAHIH GRADING', 'Mutafarriq kitabon se ~4,000 sahih hadeesein aur unki tahqeeq.', 'Hadith #', '1914–1999 CE'],
  ['silsiladaifah', 'Silsilah al-Ahadith ad-Da\'ifah', 'Nasiruddin al-Albani', 'Ahl-e-Hadith / Salafi', '14 Vols', 'WEAK/FAKE DETECTOR', 'Mashhoor magar zaeef ya mawdu riwayaat (~7,162) ki pakad.', 'Hadith #', '1914–1999 CE'],
  ['sifatsalah', 'Sifat Salat an-Nabi', 'Nasiruddin al-Albani', 'Ahl-e-Hadith / Salafi', '1 Vol', 'HADITH-BASED SALAH', 'Takbir se salam tak sirf hadith dalail par namaz.', 'Section', '1950s CE'],
  ['fatawaibnbaz', 'Majmu\' Fatawa Ibn Baz (30 Vols)', 'Abdul Aziz Ibn Baz', 'Ahl-e-Hadith / Salafi', '30 Vols', 'SAUDI GRAND MUFTI ARCHIVE', 'Aqidah, ibadat aur mu\'amalat par aam sawal-jawab.', 'Vol:Page', '1910–1999 CE'],
  ['sharhmumti', 'Ash-Sharh al-Mumti\' (15 Vols)', 'Ibn al-Uthaymeen', 'Ahl-e-Hadith / Salafi', '15 Vols', 'CLEAR HANBALI FIQH', 'Zad al-Mustaqni\' ki nihayat aasan aur daleel-mabni sharh.', 'Vol:Page', '1925–2001 CE'],
  ['lajnahfatawa', 'Fatawa al-Lajnah ad-Da\'imah', 'Saudi Permanent Committee', 'Ahl-e-Hadith / Salafi', '26+ Vols', 'COMMITTEE RULINGS', 'Official collective verdicts (Ibn Baz, Afifi, Ghudayyan, Fawzan).', 'Vol:Q#', '20th c.'],
  ['kitabaltawhid_fawzan', 'Kitab at-Tawhid (Fawzan)', 'Salih al-Fawzan', 'Ahl-e-Hadith / Salafi', '1 Vol', 'CONTEMPORARY MANUAL', 'Students ke liye aqidah ka mukhtasar darsi text.', 'Chapter', '20th c.'],
  ['tafsirsadi', 'Tafsir as-Sa\'di (Live!)', 'Abdur-Rahman as-Sa\'di', 'Ahl-e-Hadith / Salafi', 'Full Quran', 'LIVE ARABIC TAFSIR CDN', 'Taysir al-Karim — aasan Arabic tafsir seedha API se padhein.', 'Surah:Ayah', '1925 CE'],
  ['ahsanulbayan', 'Ahsanul Bayan / Junagarhi (Live!)', 'Salahuddin Yusuf / Junagarhi', 'Ahl-e-Hadith / Salafi', 'Full Quran', 'LIVE URDU TRANSLATION CDN', 'Ahl-e-Hadith ka sabse mashhoor seedha Urdu tarjuma.', 'Surah:Ayah', '1990s CE'],
  ['fatawanaziriyya', 'Fatawa Naziriyya (4 Vols)', 'Syed Nazir Husayn Dehlawi', 'Ahl-e-Hadith / Salafi', '4 Vols', 'INDIAN AHL-E-HADITH ROOT', 'Subcontinent mein taqlid ke khilaf aur hadith ke haq mein buniyadi fatwe.', 'Vol:Page', '19th c.'],
  ['tuhfatalahwadhi', 'Tuhfat al-Ahwadhi (10 Vols)', 'Abdur Rahman Mubarakpuri', 'Ahl-e-Hadith / Salafi', '10 Vols', 'GLOBAL TIRMIDHI SHARH', 'Jami\' at-Tirmidhi ki sabse mashhoor Arabic sharh.', 'Vol:Hadith #', '1867–1935 CE'],
  ['awnalmabud', 'Awn al-Ma\'bud (14 Vols)', 'Shams al-Haq Azimabadi', 'Ahl-e-Hadith / Salafi', '14 Vols', 'ABU DAWUD MASTER SHARH', 'Indian muhaddith ki aalmi shohrat yafta Arabic sharh.', 'Vol:Hadith #', '1857–1911 CE'],
  ['miratulmafatih', 'Mir\'at al-Mafatih (9 Vols)', 'Ubaydullah Mubarakpuri', 'Ahl-e-Hadith / Salafi', '9 Vols', 'MISHKAT ARABIC SHARH', 'Fiqhi taqabul aur sanadi tahqeeq ke sath Mishkat sharh.', 'Vol:Hadith #', '1909–1994 CE'],
  ['fatawasanaiyyah', 'Fatawa Sanaiyyah (2 Vols)', 'Sanaullah Amritsari', 'Ahl-e-Hadith / Salafi', '2 Vols', 'DEBATER & FATWAS', 'Qadiyaniyat, Arya Samaj aur fiqhi behason ka majmua.', 'Vol:Page', '1868–1948 CE'],
  ['anwarultahqiq', 'Anwar al-Tawthiq / Tahqeeq Maqalat', 'Zubair Ali Zai', 'Ahl-e-Hadith / Salafi', 'Multi', 'MODERN SANAD CRITIC', 'Har rawi ke jarh-wa-ta\'dil aur daif hadithon par sakht naqd.', 'Vol:Page', '1957–2013 CE'],

  // Classical Four Imams, Hanafi, Tafsir, History & Sufism
  ['fiqhakbar', 'Al-Fiqh al-Akbar', 'Imam Abu Hanifa', 'Four Imams & Hanafi', '1 Vol', 'EARLIEST SUNNI AQIDAH', 'Tawheed, Sifat aur Iman par sabse purana aqidah matn.', 'Point #', '80–150 AH'],
  ['kitabalathar', 'Kitab al-Athar', 'Imam Abu Yusuf / Muhammad', 'Four Imams & Hanafi', '1 Vol', 'KUFA HADITH CHAIN', 'Imam Abu Hanifa se marvi ahkam aur athar.', 'Athar #', '2nd c. AH'],
  ['alrisala_shafii', 'Ar-Risalah', 'Imam ash-Shafi\'i', 'Four Imams & Hanafi', '1 Vol', 'BIRTH OF USUL AL-FIQH', 'Quran, Sunnah, Ijma aur Qiyas ke qawaneen likhne wali pehli kitab.', 'Para #', '150–204 AH'],
  ['alumm_shafii', 'Kitab al-Umm (8 Vols)', 'Imam ash-Shafi\'i', 'Four Imams & Hanafi', '8 Vols', 'SHAFI\'I PRIMARY CODEX', 'Imam Shafi\'i ki apni imla karayi hui fiqhi aur dalail kitab.', 'Vol:Page', '200 AH'],
  ['alhidayah', 'Al-Hidayah (4 Vols)', 'Burhan al-Din al-Marghinani', 'Four Imams & Hanafi', '4 Vols', 'HANAFI CURRICULUM CORE', 'Dars-e-Nizami ki sabse mashhoor fiqh kitab.', 'Vol:Kitab', '530–593 AH'],
  ['fatawashami', 'Radd al-Muhtar (Fatawa Shami)', 'Ibn Abidin al-Dimashqi', 'Four Imams & Hanafi', '6+ Vols', 'FINAL HANAFI REFERENCE', 'Mufti ke liye Hanafi fatwa dene ki aakhiri mustanad kitab.', 'Vol:Page', '1198–1252 AH'],
  ['fatawaalamgiri', 'Fatawa al-Hindiyyah (Alamgiri)', '500 Scholars (Aurangzeb)', 'Four Imams & Hanafi', '6 Vols', 'STATE LEGAL CODE', 'Mughal daur mein tayyar shuda aalmi Hanafi law encyclopedia.', 'Vol:Kitab', '1664–1672 CE'],
  ['almabsut', 'Al-Mabsut (30 Vols)', 'Imam as-Sarakhsi', 'Four Imams & Hanafi', '30 Vols', 'PRISON-DICTATED CLASSIC', 'Qaid-khane mein bina kitab dekhe imla karwaya gaya fiqh encyclopedia.', 'Vol:Kitab', 'd. 483 AH'],
  ['nuralanwar', 'Nur al-Anwar', 'Mulla Jiwan', 'Four Imams & Hanafi', '1 Vol', 'USUL AL-FIQH CLASSIC', 'Manar ki sharh — Hanafi usool samajhne ki buniyad.', 'Section', '17th c.'],
  ['tafsiribnkathir', 'Tafsir Ibn Kathir (Live EN/UR!)', 'Ibn Kathir', 'Classical Tafsir', 'Full Quran', 'LIVE VERBATIM CDN', 'Quran-bil-Quran aur Sahih Hadith — English aur Urdu dono live switch karein.', 'Surah:Ayah', '701–774 AH'],
  ['tafsirtabari', 'Tafsir al-Tabari (Live AR!)', 'Imam at-Tabari', 'Classical Tafsir', 'Full Quran', 'LIVE ARABIC TAFSIR CDN', '24 jildon ki sabse purani Tafsir bil-Ma\'thur — live API text.', 'Surah:Ayah', '224–310 AH'],
  ['tafsirqurtubi', 'Tafsir al-Qurtubi (Live AR!)', 'Imam al-Qurtubi', 'Classical Tafsir', 'Full Quran', 'LIVE ARABIC TAFSIR CDN', 'Ahkam-ul-Quran ka encyclopedia — live API se Surah padhein.', 'Surah:Ayah', '611–671 AH'],
  ['tafsirbaghawi', 'Tafsir al-Baghawi (Live AR!)', 'Imam al-Baghawi', 'Classical Tafsir', 'Full Quran', 'LIVE ARABIC TAFSIR CDN', 'Isra\'iliyyat se paak mukhtasar Tafsir bil-Ma\'thur — live CDN.', 'Surah:Ayah', '436–516 AH'],
  ['tafsirrazi', 'Tafsir al-Kabir (Mafatih)', 'Fakhr al-Din al-Razi', 'Classical Tafsir', '32 Vols', 'KALAM & LOGIC GIANT', 'Falsafa, lughat aur aqli sawalon par sabse gehri classical tafsir.', 'Vol:Surah', '544–606 AH'],
  ['tafsirjalalayn', 'Tafsir al-Jalalayn', 'Mahalli & Suyuti', 'Classical Tafsir', '1 Vol', 'CONCISE WORLD STANDARD', 'Ek jild mein Quran ka lafz-ba-lafz seedha mafhoom.', 'Surah:Ayah', '1459–1505 CE'],
  ['tafsir_durr', 'Ad-Durr al-Manthur', 'Imam as-Suyuti', 'Classical Tafsir', '8 Vols', 'RAW NARRATION ARCHIVE', 'Sirf riwayaat par mabni tafsir — har riwayat ka sanad check zaroori.', 'Vol:Surah', '849–911 AH'],
  ['tafhimulquran', 'Tafhim-ul-Quran (Live UR!)', 'Abul A\'la Maududi', 'Classical Tafsir', 'Full Quran', 'LIVE URDU TRANSLATION CDN', 'Fikri aur samaji tajziye ke sath mashhoor modern tarjuma-o-tafsir.', 'Surah:Ayah', '1942–1972 CE'],
  ['jalandhry', 'Fateh Muhammad Jalandhry (Live!)', 'Fateh Muhammad Jalandhry', 'Classical Tafsir', 'Full Quran', 'LIVE URDU TRANSLATION CDN', 'Classic saaf Urdu tarjuma — direct AlQuran Cloud.', 'Surah:Ayah', '20th c.'],
  ['ahmedali_ur', 'Ahmed Ali Urdu (Live!)', 'Ahmed Ali', 'Classical Tafsir', 'Full Quran', 'LIVE URDU TRANSLATION CDN', 'Adabi Urdu mein Quran ka tarjuma.', 'Surah:Ayah', '20th c.'],
  ['tarikhtabari', 'Tarikh ar-Rusul wal-Muluk', 'Imam at-Tabari', 'Sirah & History', '11+ Vols', 'UNFILTERED RAW HISTORY', 'Raw sanadein rakhta hai — har waqia ki sanad alag se audit karna lazmi hai.', 'Year AH / Vol', '224–310 AH'],
  ['sirahibnhisham', 'Sirah Ibn Hisham', 'Ibn Hisham / Ibn Ishaq', 'Sirah & History', '4 Vols', 'PRIMARY SIRAH SOURCE', 'Nabi (SAW) ki zindagi ki sabse purani dastiyab kitab.', 'Vol:Page', 'd. 218 AH'],
  ['bidayah', 'Al-Bidayah wan-Nihayah', 'Ibn Kathir', 'Sirah & History', '14 Vols', 'CHRONOLOGICAL AUDIT', 'Takhleeq se 8th century tak — Jamal/Siffin par balanced/critical jayza.', 'Vol:Year AH', '701–774 AH'],
  ['al_isabah', 'Al-Isabah fi Tamyiz as-Sahabah', 'Ibn Hajar al-Asqalani', 'Aqidah & Rijal', '8 Vols', 'SAHABA BIOGRAPHIES', 'Sahabi ki pehchan aur biographical check ke liye sabse mustanad.', 'Entry #', '773–852 AH'],
  ['taqreeb', 'Taqrib at-Tahdhib', 'Ibn Hajar al-Asqalani', 'Aqidah & Rijal', '2 Vols', 'ONE-LINE RAWI GRADINGS', 'Sunni hadith rawiyon ki ta\'dil aur jarh ka pocket dictionary.', 'Rawi #', '827 AH'],
  ['mizanalitidal', 'Mizan al-I\'tidal', 'Imam adh-Dhahabi', 'Aqidah & Rijal', '4 Vols', 'CRITICIZED NARRATORS', 'Jin rawiyon par aitraz hua unki mukammal list aur insaf.', 'Rawi #', '673–748 AH'],
  ['tahawiyyah', 'Al-Aqidah at-Tahawiyyah', 'Imam at-Tahawi', 'Aqidah & Rijal', '1 Vol', 'CONSENSUS CREED', 'Sunni, Hanafi, Athari, Ash\'ari sab mein maqbool buniyadi aqidah.', 'Point #', '239–321 AH'],
  ['ihya', 'Ihya Ulum ad-Din (Audit!)', 'Imam al-Ghazali', 'Sufism & Tazkiyah', '4 Vols', 'TAZKIYAH GIANT (SANAD NOTE)', 'Dil ki islah par bemisal — lekin iski hadithon ka Iraqi/Zubaydi audit zaroori.', 'Vol:Kitab', '450–505 AH'],
  ['ghunyat', 'Ghunyat at-Talibin', 'Shaykh Abdul Qadir Jilani', 'Sufism & Tazkiyah', '2 Vols', 'HANBALI-SUFI CLASSIC', 'Fiqh, aqidah aur tasawwuf ka sangam.', 'Vol:Page', '470–561 AH'],
  ['kashfulmahjub', 'Kashf al-Mahjub', 'Data Ganj Bakhsh Hujwiri', 'Sufism & Tazkiyah', '1 Vol', '1ST PERSIAN SUFI BOOK', 'Tasawwuf ko Quran-Sunnah se jodne wali purani kitab.', 'Chapter', 'd. 465 AH'],
  ['maktubatsirhindi', 'Maktubat Imam Rabbani', 'Shaykh Ahmad Sirhindi', 'Sufism & Tazkiyah', '3 Vols', 'WAHDAT ASH-SHUHUD', 'Shari\'ah aur tasawwuf ki sarhadon par khatoot.', 'Vol:Letter #', '1564–1624 CE'],
  ['masnavirumi', 'Masnavi-ye-Ma\'navi', 'Jalaluddin Rumi', 'Sufism & Tazkiyah', '6 Books', 'SPIRITUAL POETRY', 'Ishq-e-Ilahi aur nafs ki pehchan par Farsi shahkar.', 'Book:Couplet', '1207–1273 CE'],
  ['fususalhikam', 'Fusus al-Hikam (Audit!)', 'Ibn Arabi', 'Sufism & Tazkiyah', '1 Vol', 'WAHDAT AL-WUJUD (DEBATED)', 'Bahut gehra aur mutanaza\' — Quranic tanzih se khula aqidah audit lazmi.', 'Fass #', '560–638 AH'],
  ['khilafat_maududi', 'Khilafat-o-Mulukiyat (Audit!)', 'Abul A\'la Maududi', 'Classical Tafsir', '1 Vol', 'BOLD POLITICAL AUDIT', 'Khilafat ke badshahat mein badalne ka be-khauf tajziya — sakht tareekhi check ke sath.', 'Chapter', '1966 CE']
], 'Sunni');

const SUNNI_BOOKS = [...SUNNI_LIVE_BOOKS, ...SUNNI_ARCHIVAL_BOOKS];

// --- SHIA (ITHNA ASHARI) COMPLETE CATALOG (Live Thaqalayn + Classical + Tafsirs + Maraji' + Subcontinent) ---
const DEFAULT_SHIA_BOOKS = buildBooks([
  // Kutub al-Arba'ah & Live Thaqalayn Defaults
  ['Al-Kafi-Volume-1-Kulayni', 'Al-Kafi (Vol. 1)', 'Shaykh al-Kulayni', 'Kutub al-Arba\'ah', '~1,400', 'KITAB AL-AQL & TAWHID', 'Aql, Tawheed aur Hujjah par buniyadi vol — har hadith par Majlisi Mir\'at check zaroori.', 'Vol 1:Kitab:Hadith #', 'd. 329 AH', null, { isLive: true }],
  ['Al-Kafi-Volume-2-Kulayni', 'Al-Kafi (Vol. 2)', 'Shaykh al-Kulayni', 'Kutub al-Arba\'ah', '~2,000', 'IMAN, KUFR & DUA', 'Akhlaq, iman aur duaon ka khazana.', 'Vol 2:Kitab:Hadith #', 'd. 329 AH', null, { isLive: true }],
  ['Al-Kafi-Volume-3-Kulayni', 'Al-Kafi (Vol. 3)', 'Shaykh al-Kulayni', 'Kutub al-Arba\'ah', '~1,800', 'TAHARAH & SALAH', 'Furu\' al-Kafi — namaz aur taharat ke masail.', 'Vol 3:Kitab:Hadith #', 'd. 329 AH', null, { isLive: true }],
  ['Al-Kafi-Volume-4-Kulayni', 'Al-Kafi (Vol. 4)', 'Shaykh al-Kulayni', 'Kutub al-Arba\'ah', '~2,200', 'ZAKAH, SAWM & HAJJ', 'Zakat, roza aur hajj ki riwayaat.', 'Vol 4:Kitab:Hadith #', 'd. 329 AH', null, { isLive: true }],
  ['Al-Kafi-Volume-5-Kulayni', 'Al-Kafi (Vol. 5)', 'Shaykh al-Kulayni', 'Kutub al-Arba\'ah', '~2,400', 'JIHAD, TRADE & NIKAH', 'Tijarat, mut\'ah, nikah aur mu\'amalat.', 'Vol 5:Kitab:Hadith #', 'd. 329 AH', null, { isLive: true }],
  ['Al-Kafi-Volume-6-Kulayni', 'Al-Kafi (Vol. 6)', 'Shaykh al-Kulayni', 'Kutub al-Arba\'ah', '~2,300', 'TALAQ, FOOD & AQIQAH', 'Ghar, khana aur talaq ke ahkam.', 'Vol 6:Kitab:Hadith #', 'd. 329 AH', null, { isLive: true }],
  ['Al-Kafi-Volume-7-Kulayni', 'Al-Kafi (Vol. 7)', 'Shaykh al-Kulayni', 'Kutub al-Arba\'ah', '~1,500', 'INHERITANCE & HUDUD', 'Wirasat, qisas aur qaza ke usool.', 'Vol 7:Kitab:Hadith #', 'd. 329 AH', null, { isLive: true }],
  ['Al-Kafi-Volume-8-Kulayni', 'Al-Kafi (Vol. 8 — Rawdah)', 'Shaykh al-Kulayni', 'Kutub al-Arba\'ah', '~597', 'KHUTBAS & LETTERS', 'Rawdat al-Kafi — alag-alag tarikhi khutbe aur masail (sanad audit lazmi).', 'Vol 8:Hadith #', 'd. 329 AH', null, { isLive: true }],
  ['Man-La-Yahduruhu-al-Faqih-Volume-1-Saduq', 'Man La Yahduruhu al-Faqih', 'Shaykh as-Saduq', 'Kutub al-Arba\'ah', '~5,998', 'SELF-SUFFICIENT FIQH', 'Saduq ka apna fiqhi fatwa-cum-hadith collection (Mashikha chain check).', 'Vol:Hadith #', 'd. 381 AH', null, { isLive: true }],
  ['Tahdhib-al-Ahkam-Volume-1-Tusi', 'Tahdhib al-Ahkam', 'Shaykh at-Tusi', 'Kutub al-Arba\'ah', '~13,590', 'LARGEST LEGAL ARBA\'AH', 'Mut\'arid riwayaat mein tatbiq karne ke liye likha gaya fiqh encyclopedia.', 'Vol:Hadith #', 'd. 460 AH', null, { isLive: true }],
  ['Al-Istibsar-Volume-1-Tusi', 'Al-Istibsar', 'Shaykh at-Tusi', 'Kutub al-Arba\'ah', '~5,511', 'CONFLICT RECONCILIATION', 'Aapas mein takrane wali hadithon ko jama karne wali pehli kitab.', 'Vol:Hadith #', 'd. 460 AH', null, { isLive: true }],
  ['Nahj-al-Balagha-Radi', 'Nahj al-Balagha', 'Sharif ar-Radi', 'Classical Sermons', '241 Khutbas', 'ELOQUENCE PEAK (AUDIT)', 'Imam Ali (AS) ke khutbe, khutoot aur hikmat — sanad ke liye Masadir check zaroori.', 'Sermon / Letter #', 'd. 406 AH', null, { isLive: true }],
  ['Al-Tawhid-Saduq', 'Kitab al-Tawhid', 'Shaykh as-Saduq', 'Aqidah & Kalam', '~583', 'MONOTHEISM ARCHIVE', 'Sifat-e-Ilahi aur tanzih par Imami riwayaat.', 'Bab:Hadith #', 'd. 381 AH', null, { isLive: true }],
  ['Uyun-Akhbar-al-Rida-Volume-1-Saduq', 'Uyun Akhbar al-Rida', 'Shaykh as-Saduq', 'Early Classics', '~800', 'IMAM RIDA DEBATES', 'Ma\'mun ki majalis mein Imam Rida (AS) ke munazire aur aqwal.', 'Vol:Bab:Hadith #', 'd. 381 AH', null, { isLive: true }],
  ['Al-Khisal-Saduq', 'Al-Khisal', 'Shaykh as-Saduq', 'Early Classics', '~1,255', 'NUMBERED WISDOMS', '1 se hazaron tak number-wise akhlaq aur masail.', 'Chapter #', 'd. 381 AH', null, { isLive: true }],
  ['Al-Amali-Saduq', 'Al-Amali (Saduq)', 'Shaykh as-Saduq', 'Early Classics', '~1,000', '97 DICTATED SESSIONS', 'Majlis-wise aqidah aur Karbala/ethics riwayaat.', 'Majlis #', 'd. 381 AH', null, { isLive: true }],
  ['Kamil-al-Ziyarat-Qummi', 'Kamil al-Ziyarat', 'Ibn Qulawayh', 'Du\'a & Ziyarat', '~843', 'ZIYARAT PRIMARY BOOK', 'Ziyarat ke fazail aur adab ki buniyadi kitab.', 'Bab:Hadith #', 'd. 367 AH', null, { isLive: true }],
  ['Kamal-al-Din-Saduq', 'Kamal al-Din wa Tamam al-Ni\'mah', 'Shaykh as-Saduq', 'Aqidah & Kalam', '~700', 'GHAYBAH PRIMARY TEXT', 'Imam Mahdi aur ghaybat se mut\'aliq qadeem riwayaat.', 'Bab:Hadith #', 'd. 381 AH', null, { isLive: true }],
  ['Kitab-al-Ghayba-Numani', 'Kitab al-Ghayba (Nu\'mani)', 'Ibn Abi Zaynab an-Nu\'mani', 'Aqidah & Kalam', '~470', 'EARLY GHAYBAH WORK', '4th-century Hijri ka sabse purana ghaybat majmua.', 'Bab:Hadith #', 'd. 360 AH', null, { isLive: true }],

  // Early Classics & History
  ['kitabsulaym', 'Kitab Sulaym ibn Qays (Audit!)', 'Sulaym ibn Qays (attributed)', 'Early Classics', '~95 Reports', 'DEBATED ATTRIBUTION', 'Saqifa/Fadak ke mutanaza\' waqiat — Khui, Mufid aur Muhsini ke rijal audits zaroor dekhein.', 'Report #', '1st–2nd c. AH'],
  ['basair', 'Basa\'ir al-Darajat', 'Muhammad ibn Hasan al-Saffar', 'Early Classics', '~1,881', 'PRE-KULAYNI SOURCE', 'Al-Kafi se purani kitab jo Imamon ke ilm-e-ghayb ki riwayaat jama karti hai.', 'Part:Bab', 'd. 290 AH'],
  ['mahasin', 'Al-Mahasin', 'Ahmad ibn Muhammad al-Barqi', 'Early Classics', '~2,600', 'EARLIEST TOPICAL BOOK', 'Imam al-Baqir/Sadiq ke qareebi daur ka buniyadi majmua.', 'Kitab:Hadith #', 'd. 274 AH'],
  ['qurbisnad', 'Qurb al-Isnad', 'Abdullah ibn Ja\'far al-Himyari', 'Early Classics', '~1,375', 'SHORTEST CHAINS', 'Qurb-e-isnad se seedhe Imam Sadiq/Kazim/Rida tak riwayaat.', 'Hadith #', 'd. 300 AH'],
  ['ilalshara', 'Ilal al-Shara\'i\'', 'Shaykh as-Saduq', 'Early Classics', '2 Vols', 'REASONS BEHIND LAWS', 'Har shar\'i hukm ki hikmat aur wajah batane wali kitab.', 'Vol:Bab', 'd. 381 AH'],
  ['maaniakhbar', 'Ma\'ani al-Akhbar', 'Shaykh as-Saduq', 'Early Classics', '1 Vol', 'HADITH VOCABULARY', 'Mushkil hadith lafzon ki tashreeh.', 'Bab', 'd. 381 AH'],
  ['thawabamal', 'Thawab al-A\'mal wa Iqab', 'Shaykh as-Saduq', 'Early Classics', '1 Vol', 'REWARDS & WARNINGS', 'Neki aur gunah ke anjam par riwayaat — sanad check zaroori.', 'Bab', 'd. 381 AH'],
  ['tuhafuqul', 'Tuhaf al-Uqul', 'Ibn Shu\'ba al-Harrani', 'Classical Sermons', '1 Vol', 'Sermons Without Chains', '12 Imamon ke hikmat bhare khutbe (Mursal/bina sanad).', 'Section', '4th c. AH'],
  ['ghurarhikam', 'Ghurar al-Hikam', 'Abd al-Wahid al-Amidi', 'Classical Sermons', '~11,000', 'SHORT MAXIMS OF ALI', 'Hazrat Ali (AS) ke chhote aqwal alphabet-wise.', 'Maxims #', 'd. 550 AH'],
  ['tarikhyaqubi', 'Tarikh al-Ya\'qubi', 'Al-Ya\'qubi', 'History & Maqtal', '2 Vols', 'EARLY SHIA-LEANING HISTORY', 'Saqifa aur early khilafat ka mutabadil nazariya — Tabari se compare karein.', 'Vol:Page', 'd. 284 AH'],
  ['murujdhahab', 'Muruj al-Dhahab', 'Al-Mas\'udi', 'History & Maqtal', '4 Vols', 'GEOGRAPHY & HISTORY', 'Muslim tareekh aur tahzeeb par mashhoor classical kitab.', 'Vol:Page', 'd. 346 AH'],
  ['waqatsiffin', 'Waq\'at Siffin', 'Nasr ibn Muzahim', 'History & Maqtal', '1 Vol', 'EARLIEST SIFFIN MONOGRAPH', 'Jang-e-Siffin ke khutoot aur dastawizat.', 'Page', 'd. 212 AH'],
  ['maqtalabimikhnaf', 'Maqtal al-Husayn (Abu Mikhnaf)', 'Abu Mikhnaf', 'History & Maqtal', '1 Vol', 'KARBALA ARCHIVE (AUDIT)', 'Tabari mein bache hue sabse purane Karbala descriptions.', 'Section', 'd. 157 AH'],
  ['algharat', 'Al-Gharat', 'Ibrahim ibn Muhammad al-Thaqafi', 'History & Maqtal', '2 Vols', 'EARLY RAIDS UNDER MU\'AWIYA', 'Khilafat-e-Ali (AS) ke aakhiri saalon ke siyasi halaat.', 'Vol:Page', 'd. 283 AH'],
  ['alluhuf', 'Al-Luhuf', 'Sayyid Ibn Tawus', 'History & Maqtal', '1 Vol', 'SHORT KARBALA NARRATIVE', 'Karbala ka dardnak aur saaf khulasa.', 'Section', 'd. 664 AH'],
  ['kitabaljamal', 'Kitab al-Jamal', 'Shaykh al-Mufid', 'History & Maqtal', '1 Vol', 'BATTLE OF CAMEL AUDIT', 'Jang-e-Jamal ke asbab aur zimmedari par sakht Imami tajziya.', 'Chapter', 'd. 413 AH'],

  // Shia Tafsirs
  ['tafsirqummi', 'Tafsir al-Qummi (Audit!)', 'Ali ibn Ibrahim al-Qummi', 'Shia Tafsir', '2 Vols', 'EARLY AKHBARI TAFSIR', 'Bahut purani — Tahrif/mu\'tabar riwayaat ke liye rijal audit lazmi.', 'Vol:Surah', 'd. 329 AH'],
  ['tafsirayyashi', 'Tafsir al-Ayyashi', 'Muhammad ibn Mas\'ud Ayyashi', 'Shia Tafsir', '2 Vols', 'CHAINS DELETED BY COPIER', 'Sanadein baad mein hata di gayin, isliye tasdeeq zaroori.', 'Vol:Surah', 'd. 320 AH'],
  ['tibyan_tusi', 'At-Tibyan fi Tafsir al-Quran', 'Shaykh at-Tusi', 'Shia Tafsir', '10 Vols', 'FIRST RATIONALIST TAFSIR', 'Lughat, fiqh aur aqli tafsir (Tahrif ko saaf rad karta hai).', 'Vol:Surah', 'd. 460 AH'],
  ['majmaulbayan', 'Majma\' al-Bayan', 'Shaykh at-Tabarsi', 'Shia Tafsir', '10 Vols', 'SUNNI-SHIA RESPECTED', 'Har ayat mein qira\'at, lughat, nuzool aur ikhtilaf barabar batata hai.', 'Vol:Surah', 'd. 548 AH'],
  ['nurthaqalayn', 'Nur al-Thaqalayn', 'Abd Ali al-Huwayzi', 'Shia Tafsir', '5 Vols', 'HADITH-ONLY COMPILATION', 'Sirf riwayaat — koi zati faisla nahi, har hadith ki sanad check karein.', 'Vol:Surah', 'd. 1112 AH'],
  ['tafsirsafi', 'Tafsir as-Safi', 'Mulla Muhsin Fayd Kashani', 'Shia Tafsir', '5 Vols', 'AKHBARI-MYSTICAL TAFSIR', '12 muqaddimon ke sath Quran aur Ahlul Bayt ki riwayaat.', 'Vol:Surah', '1007–1091 AH'],
  ['almizan', 'Al-Mizan fi Tafsir al-Quran', 'Allama Tabataba\'i', 'Shia Tafsir', '20 Vols', 'QURAN-BY-QURAN MODERN PEAK', 'Falsafa, samajiyat aur tarikh ke sath 20th century ki sabse badi Shia tafsir.', 'Vol:Surah', '1904–1981 CE'],
  ['tafsirnamoona', 'Tafsir-e-Namoona', 'Ayatullah Makarem Shirazi', 'Shia Tafsir', '27 Vols', 'EASY MODERN SOCIAL TAFSIR', 'Aaj ke daur ke masail se jod kar likhi gayi aasan tafsir.', 'Vol:Surah', '1970s–1990s'],
  ['anwarulquran_jawadi', 'Anwar al-Quran / Jawadi (Live!)', 'Allama Zeeshan Haider Jawadi', 'Shia Tafsir', 'Full Quran', 'LIVE URDU TRANSLATION CDN', 'Mashhoor Shia Urdu tarjuma — direct AlQuran Cloud par live text.', 'Surah:Ayah', '20th c.'],

  // Major Compilations, Fiqh & Maraji'
  ['wasail', 'Wasa\'il ash-Shi\'a (30 Vols)', 'Shaykh al-Hurr al-Amili', 'Fiqh & Maraji\'', '30 Vols', '30-VOL JURISTIC INDEX', 'Kutub al-Arba\'ah + dusre masadir ki 35,850 fiqhi hadeesein ek jagah.', 'Vol:Kitab:Bab', '1033–1104 AH'],
  ['mustadrakwasail', 'Mustadrak al-Wasa\'il', 'Mirza Husayn Nuri', 'Fiqh & Maraji\'', '18 Vols', '23,000+ SUPPLEMENTARY', 'Wasa\'il mein chhooti hui riwayaat (Fasl al-Khitab controversy ki wajah se sakht audit).', 'Vol:Kitab', '1254–1320 AH'],
  ['biharanwar', 'Bihar al-Anwar (110 Vols)', 'Allama Majlisi', 'Major Compilations', '110 Vols', 'PRESERVE-FIRST ARCHIVE (AUDIT!)', 'Majlisi ne har milti-julti riwayat bacha li — bina Mir\'at/sanad check ise hujjat na maanein.', 'Vol:Page', '1037–1110 AH'],
  ['kitabalirshad', 'Kitab al-Irshad', 'Shaykh al-Mufid', 'Aqidah & Kalam', '2 Vols', 'LIVES OF 12 IMAMS', 'Har Imam ki tareekh, wiladat aur shahadat ka mustanad khulasa.', 'Vol:Section', 'd. 413 AH'],
  ['alihtijaj', 'Al-Ihtijaj (2 Vols)', 'Abu Mansur at-Tabarsi', 'Aqidah & Kalam', '2 Vols', 'KHUTBAT FADAK & MUNAZIRA', 'Sermon of Fadak aur aqidah debates (ziyada tar mursal — audit zaroori).', 'Vol:Page', 'd. 548 AH'],
  ['faslalkhitab', 'Fasl al-Khitab (Audit!)', 'Mirza Husayn Nuri', 'Aqidah & Kalam', '1 Vol', 'MAJOR CONTROVERSY (TAHRIF)', 'Tahrif ke dave — Khui, Majlisi aur majority Shia ulama ne ise sakhti se rad kiya.', 'Section', '1881 CE'],
  ['sahifasajjadiyya', 'As-Sahifa as-Sajjadiyya', 'Imam Zayn al-Abidin (AS)', 'Du\'a & Ziyarat', '54 Du\'as', 'PSALMS OF ISLAM', 'Dua, tawakkul aur huqooq (Risalat al-Huqooq) ki adabi choti.', 'Du\'a #', '38–95 AH'],
  ['sharaialislam', 'Shara\'i\' al-Islam', 'Muhaqqiq al-Hilli', 'Fiqh & Maraji\'', '4 Vols', 'CLASSICAL FIQH TEXTBOOK', 'Ja\'fari fiqh ki buniyadi shar\'i dastur kitab.', 'Vol:Kitab', '602–676 AH'],
  ['jawahiralkalam', 'Jawahir al-Kalam (43 Vols)', 'Shaykh Muhammad Hasan Najafi', 'Fiqh & Maraji\'', '43 Vols', 'SUPREME JA\'FARI ENCYCLOPEDIA', 'Shara\'i\' ki 43-jild sharh — har marja iska mohtaj.', 'Vol:Page', '1202–1266 AH'],
  ['almakasib', 'Al-Makasib', 'Shaykh Murtada Ansari', 'Fiqh & Maraji\'', '18 Vols', 'MODERN USULI REVOLUTION', 'Ilm al-Usul aur tijarat ke sabse gehre qawaneen.', 'Vol:Page', '1214–1281 AH'],
  ['sistani_tawzih', 'Islamic Laws (Tawzih al-Masa\'il)', 'Ayatullah Ali al-Sistani', 'Fiqh & Maraji\'', '1 Vol', 'CONTEMPORARY MARJA\' CODE', 'Aaj ke daur ka sabse zyada follow kiya jane wala Ja\'fari fatwa risala.', 'Masala #', '1930 CE–'],
  ['khomeini_tahrir', 'Tahrir al-Wasilah / Wilayat al-Faqih', 'Ayatullah Khomeini', 'Fiqh & Maraji\'', '2 Vols', 'POLITICAL FIQH PIVOT', 'Wilayat-e-Faqih aur jadeed siyasi/fiqhi mauqif.', 'Vol:Masala #', '1902–1989 CE'],
  ['khamenei_ajwiba', 'Ajwibat al-Istifta\'at', 'Ayatullah Ali Khamenei', 'Fiqh & Maraji\'', '2 Vols', 'OFFICIAL MODERN Q&A', 'Social, medical aur political masail par fatwe.', 'Q#', '20th–21st c.'],
  ['falsafatuna', 'Falsafatuna (Our Philosophy)', 'Shaheed Baqir al-Sadr', 'Modern Shia Thought', '1 Vol', 'EPISTEMOLOGY & MARXISM', 'Modern materialism aur Marxism ka aqli radd.', 'Part:Chapter', '1935–1980 CE'],
  ['iqtisaduna', 'Iqtisaduna (Our Economics)', 'Shaheed Baqir al-Sadr', 'Modern Shia Thought', '2 Vols', 'ISLAMIC ECONOMICS', 'Capitalism aur Socialism ka mutabadil Islami nazariya.', 'Part:Chapter', '1961 CE'],
  ['mutahhari_adal', 'Adl-e-Ilahi / System of Women\'s Rights', 'Shaheed Murtaza Mutahhari', 'Modern Shia Thought', 'Multi', 'RATIONALIST REFORMER', 'Khuda ka insaf, aurton ke huqooq aur falsafa.', 'Chapter', '1919–1979 CE'],
  ['subhani_sirah', 'Furugh-e-Abadiyyat / Ja\'fari Fiqh', 'Ayatullah Ja\'far Subhani', 'Modern Shia Thought', '2 Vols', 'ANALYTICAL SIRAH & KALAM', 'Sirah aur shia kalam par tawil tahqeeq.', 'Chapter', '1929 CE–'],
  ['fadlallah_minwahy', 'Min Wahy al-Quran (24 Vols)', 'Ayatullah M.H. Fadlallah', 'Modern Shia Thought', '24 Vols', 'INDEPENDENT REFORMER', 'Tahrif aur ghulu ko rad karke aqli tafsir.', 'Vol:Surah', '1935–2010 CE'],

  // Shia Rijal, Classical Kalam & Subcontinent Scholars
  ['alghadir_amini', 'Al-Ghadir (11 Vols)', 'Allama Amini', 'Aqidah & Kalam', '11 Vols', 'GHADIR ENCYCLOPEDIA', '110 Sahaba aur 360+ Sunni kitabon se Ghadir ki riwayaat.', 'Vol:Page', '1902–1970 CE'],
  ['almurajaat', 'Al-Muraja\'at', 'Sayyid Abd al-Husayn Sharaf al-Din', 'Aqidah & Kalam', '1 Vol', '112 LETTERS DEBATE (AUDIT!)', 'Sunni-Shia munazira — khatoot ki asliyat aur quotes ki alag tasdeeq zaroori.', 'Letter # 1–112', '1911 CE'],
  ['peshawarnights', 'Peshawar Nights (Audit!)', 'Sultanu\'l-Wa\'izin Shirazi', 'Aqidah & Kalam', '1 Vol', '10-NIGHT POLEMIC (AUDIT)', 'Mashhoor munazira — cited hawalon ka cross-check lazmi.', 'Night # 1–10', '1927 CE'],
  ['rijalnajashi', 'Rijal an-Najashi', 'Ahmad ibn Ali an-Najashi', 'Rijal & Grading', '1 Vol', 'TOP SHIA BIOGRAPHER', 'Har Shia rawi aur uski kitabon ka sabse bharosemand judge.', 'Entry #', 'd. 450 AH'],
  ['rijalkashshi', 'Rijal al-Kashshi (Ikhtiyar)', 'Al-Kashshi / at-Tusi', 'Rijal & Grading', '1 Vol', 'EARLY RAWI REPORTS', 'Sahaba-e-Aimma par ta\'rif aur tanqeed dono darj.', 'Entry #', '4th c. AH'],
  ['miratuluqul', 'Mir\'at al-Uqul (26 Vols)', 'Allama Majlisi', 'Rijal & Grading', '26 Vols', 'AL-KAFI GRADING KEY', 'Al-Kafi ki har ek hadith par Sahih/Hasan/Muwaththaq/Daif grade!', 'Vol:Hadith #', '11th c. AH'],
  ['mujamrijal_khui', 'Mu\'jam Rijal al-Hadith (24 Vols)', 'Ayatullah al-Khu\'i', 'Rijal & Grading', '24 Vols', 'MODERN STRICT GRADER', '15,000+ rawiyon par sakht tareen jadeed Shia tahqeeq.', 'Vol:Entry #', '1899–1992 CE'],
  ['alfiyan_naqqan', 'Aftab-e-Nubuwwat & Majalis', 'Allama Syed Ali Naqi (Naqqan)', 'Subcontinent Shia', 'Multi', 'URDU REFORMER', 'Hindustan ke sabse bade Imami alim ke ilmi maqalat.', 'Volume', '1905–1988 CE'],
  ['muhammadrasool_talib', 'Alamaat-e-Zahoor & Quran', 'Allama Talib Jauhari', 'Subcontinent Shia', 'Multi', 'URDU KHATIB & WRITER', 'Tauheed, Karbala aur Quran par Urdu khitabat.', 'Chapter', '1939–2020 CE'],
  ['majalis_shustari', 'Majalis al-Mu\'minin / Ihqaq al-Haq', 'Qadi Nurullah Shustari', 'Subcontinent Shia', 'Multi', 'SHAHEED-E-SALIS', 'Mughal daur ke bade Shia alim ki tareekh aur munazira.', 'Vol:Page', '1549–1610 CE'],
  ['farmanali_quran', 'Tarjuma-o-Hashiyah Quran', 'Maulana Farman Ali', 'Subcontinent Shia', '1 Vol', 'CLASSIC URDU TRANSLATION', 'Hindustan/Pakistan mein sabse purana maqbool Shia Urdu tarjuma.', 'Surah:Ayah', '1900s CE']
], 'Shia');

// --- ZAYDI, ISMAILI, IBADI, MU'TAZILI & MODERN INDEPENDENT ---
const BRANCH_MODERN_BOOKS = buildBooks([
  ['musnadzayd', 'Al-Majmu\' (Musnad Imam Zayd)', 'Imam Zayd ibn Ali', 'Zaydi', '1 Vol', 'EARLY ZAYDI CODEX', 'Ahlul Bayt ke imam ki sabse purani hadith-cum-fiqh kitab (sanad audit zaroori).', 'Kitab:Hadith #', '79–122 AH'],
  ['daaimulislam', 'Da\'a\'im al-Islam (2 Vols)', 'Al-Qadi al-Nu\'man', 'Ismaili', '2 Vols', 'FATIMID STATE LAW', 'Ismaili Fatimi khilafat ka official fiqh archive.', 'Vol:Kitab', 'd. 363 AH'],
  ['musnad_rabi', 'Al-Jami\' as-Sahih (Musnad ar-Rabi\')', 'Imam ar-Rabi\' ibn Habib', 'Ibadi', '1 Vol', 'PRIMARY IBADI COLLECTION', 'Ibadi maktab ki buniyadi sahih kitab (Jabir ibn Zayd chains).', 'Hadith #', 'd. 175 AH'],
  ['sharh_ibnabialhadid', 'Sharh Nahj al-Balagha (20 Vols)', 'Ibn Abi al-Hadid', 'Mu\'tazili', '20 Vols', 'INDEPENDENT MASTER AUDIT', 'Baghdadi Mu\'tazili — Na Sunni na Shia, dono taraf ki galatiyan seedhe likhi hain!', 'Vol:Page', '586–656 AH'],
  ['alkashshaf', 'Al-Kashshaf (4 Vols)', 'Az-Zamakhshari', 'Mu\'tazili', '4 Vols', 'BALAGHA PEAK (AQIDAH NOTE)', 'Arabic grammar/balagha ka badshah — Mu\'tazili aqidah bias check zaroori.', 'Vol:Surah', '467–538 AH'],
  ['almughni_jabbar', 'Al-Mughni fi Abwab at-Tawhid', 'Qadi Abd al-Jabbar', 'Mu\'tazili', '20 Vols', 'CLASSICAL RATIONAL KALAM', 'Insani azadi (free will) aur Khuda ke adl par sabse badi Mu\'tazili kitab.', 'Vol:Chapter', 'd. 415 AH'],
  ['reconstruction_iqbal', 'Reconstruction of Religious Thought', 'Allama Muhammad Iqbal', 'Modern Independent', '7 Lectures', 'MODERN PHILOSOPHICAL AUDIT', 'Ijtihad aur modern science ke sath Islam ka tajziya.', 'Lecture # 1–7', '1930 CE'],
  ['tarjumanulquran_azad', 'Tarjuman al-Quran (3 Vols)', 'Maulana Abul Kalam Azad', 'Modern Independent', '3 Vols', 'SURAH FATIHA CLASSIC', 'Surah Fatiha ki ruhani aur neutral tafsir — Dhu\'l-Qarnayn tahqeeq.', 'Vol:Surah', '1931 CE'],
  ['tadabburequran', 'Tadabbur-e-Quran (9 Vols)', 'Maulana Amin Ahsan Islahi', 'Modern Independent', '9 Vols', 'NAZM-E-QURAN (COHERENCE)', 'Farahi school — poori Surah ko ek juda hua kalam sabit karta hai.', 'Vol:Surah', '1958–1980 CE'],
  ['bayanalquran_israr', 'Bayan-ul-Quran (Video/Urdu)', 'Dr. Israr Ahmad', 'Modern Independent', 'Full Quran', 'LIVE URDU TAFSIR CDN', 'Da\'wah aur tajdeed ke sath aasan Urdu tafsir — live CDN text.', 'Surah:Ayah', '1980s–2000s'],
  ['mizan_ghamidi', 'Al-Bayan & Mizan (Audit!)', 'Javed Ahmad Ghamidi', 'Modern Independent', '1 Vol', 'MODERN CRITICAL METHODOLOGY', 'Farahi usool — Quran ko akhiri hujjat aur Sunnah vs Hadith ka farq (bahut debatable).', 'Chapter', '2000s CE'],
  ['messageofquran_asad', 'The Message of the Quran (Live!)', 'Muhammad Asad', 'Modern Independent', 'Full Quran', 'LIVE ENGLISH TRANSLATION CDN', 'Aqli English tarjuma aur tafseeli footnotes — live AlQuran Cloud.', 'Surah:Ayah', '1980 CE'],
  ['tafsirsirsyed', 'Tafsir al-Quran (Audit!)', 'Sir Syed Ahmad Khan', 'Modern Independent', '7 Vols', '19TH-C. NATURALISM AUDIT', 'Mu\'jizat ki natural tashreeh — classical ijma se khula ikhtilaf.', 'Vol:Surah', '1880s CE']
], 'Branch');

// --- HIERARCHY: FIRQAH -> MAULANA / IMAM -> BOOKS ---
const FIRQAHS = [
  { id: 'barelvi', title: 'Ahle Sunnat / Barelvi', subtitle: 'Ala Hazrat & Akabir Ulama', badge: 'Hanafi • Subcontinent', desc: 'Imam Ahmad Raza Khan (ALL 36 works) aur baaki Barelvi ulama ki kitabein.' },
  { id: 'deobandi', title: 'Deobandi / Akabir Hanafi', subtitle: 'Darul Uloom & Subcontinent', badge: 'Hanafi • Reformist', desc: 'Nanautvi, Gangohi, Thanwi, Kashmiri, Usmani, Kandhlawi, Nadwi aur Shah Waliullah.' },
  { id: 'ahlhadith', title: 'Ahl-e-Hadith / Salafi', subtitle: 'Athari & Dalil-Based', badge: 'Ghair-Muqallid • Salafi', desc: 'Ibn Taymiyyah, Ibn Qayyim, Ibn Hazm, Albani, Ibn Baz, Uthaymeen, Mubarakpuri aur Sa\'di.' },
  { id: 'kutubsittah', title: 'Kutub al-Sittah & Classical', subtitle: 'Live CDN & Major Musnads', badge: 'International #', desc: 'Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasa\'i, Ibn Majah, Malik, Ahmad, Bayhaqi & Tabarani.' },
  { id: 'classical_all', title: 'Four Imams, Tafsir & Sufi', subtitle: 'Foundational Sunni Classics', badge: 'Live Tafsirs', desc: 'Abu Hanifa, Shafi\'i, Tabari, Ibn Kathir, Qurtubi, Razi, Ghazali, Jilani, Rumi aur Maududi.' },
  { id: 'shia_all', title: 'Shia (Ithna Ashari)', subtitle: 'Kutub al-Arba\'ah & Maraji\'', badge: 'Live Thaqalayn', desc: 'Kulayni, Saduq, Mufid, Tusi, Radi, Majlisi, Tabataba\'i, Khu\'i, Sistani aur Subcontinent.' },
  { id: 'branches_modern', title: 'Zaydi, Ismaili, Ibadi & Modern', subtitle: 'Mu\'tazili & Independent', badge: 'Cross-Branch', desc: 'Imam Zayd, Qadi al-Nu\'man, Musnad ar-Rabi\', Ibn Abi al-Hadid, Iqbal, Azad, Asad aur Ghamidi.' }
];

const SCHOLARS = [
  // Barelvi
  { id: 'alahazrat', firqah: 'barelvi', name: 'Imam Ahmad Raza Khan (Ala Hazrat)', era: '1856–1921 CE', tradition: 'sunni', tag: 'ALL 36 WORKS', bookIds: [
    'fatawarazawiyya', 'kanzuliman', 'husamulharamayn', 'dawlahmakkiyyah', 'hadaiqebakhshish', 'tamheedeiman',
    'malfoozat_alahazrat', 'mutaqadmuntaqad', 'amnwaula', 'subhanal_subbuh', 'kawkabat_shihabiyyah', 'jaddul_mumtar',
    'ahkameshariat', 'irfaneshariat', 'tajalli_yaqin', 'shumulul_islam', 'kiflulfaqih', 'fatawaalharamayn',
    'fatawaafriqiyah', 'ilamulalam', 'zulalulanqa', 'matlaulqamarayn', 'fadlulmawhibi', 'munirulayn',
    'iqamatulqiyamah', 'wazifahkarimah', 'hayatulmawat', 'anwarulintibah', 'mahajjatmutamanah', 'salatulsafa',
    'fawzemubin', 'tadbirefalah', 'wasayasharif', 'raddarrafadah', 'dawamulaysh', 'nahiyulakid'
  ]},
  { id: 'naimi', firqah: 'barelvi', name: 'Mufti Ahmad Yar Khan Na\'imi', era: '1906–1971 CE', tradition: 'sunni', tag: 'TAFSIR & MISHKAT', bookIds: ['tafsirenaimi', 'miratulmanajih', 'jaalhaq', 'islamizindagi', 'nuruhirfan'] },
  { id: 'amjadali', firqah: 'barelvi', name: 'Mufti Amjad Ali A\'zami', era: '1879–1948 CE', tradition: 'sunni', tag: 'BAHAR-E-SHARIAT', bookIds: ['bahareshariat', 'fatawaamjadiyyah'] },
  { id: 'mustafaraza', firqah: 'barelvi', name: 'Mufti Azam Mustafa Raza Khan', era: '1892–1981 CE', tradition: 'sunni', tag: 'MUFTI AZAM', bookIds: ['fatawamustafawiyyah', 'samanebakhshish'] },
  { id: 'akhtarraza', firqah: 'barelvi', name: 'Mufti Akhtar Raza (Tajush Shariah)', era: '1943–2018 CE', tradition: 'sunni', tag: 'TAJUSH SHARIAH', bookIds: ['azharul_fatawa', 'safinaebakhshish'] },
  { id: 'saeedi', firqah: 'barelvi', name: 'Allama Ghulam Rasul Saeedi', era: '1937–2016 CE', tradition: 'sunni', tag: 'TIBYAN & SHURUH', bookIds: ['tibyanulquran_saeedi', 'nimatulbari', 'sharhmuslim_saeedi', 'tauzihulbayan'] },
  { id: 'barelvi_others', firqah: 'barelvi', name: 'Mehr Ali Shah, Naqi Ali, Qadiri & Others', era: '19th–21st c.', tradition: 'sunni', tag: 'AKABIR WORKS', bookIds: ['saifulchistiyai', 'shamsulhidayah', 'tahqiqulhaq_naqi', 'surur_qulub', 'zalzala_arshad', 'irfanulquran_qadri', 'minhajussawi', 'khazainulirfan', 'nuzhatulqari'] },

  // Deobandi
  { id: 'thanwi', firqah: 'deobandi', name: 'Maulana Ashraf Ali Thanwi', era: '1863–1943 CE', tradition: 'sunni', tag: 'HAKIM-UL-UMMAT', bookIds: ['bayanulquran', 'imdadulfatawa', 'bahishtizewar', 'hifzuliman'] },
  { id: 'deoband_founders', firqah: 'deobandi', name: 'Nanautvi, Gangohi & Darul Uloom', era: '19th–20th c.', tradition: 'sunni', tag: 'FOUNDING FATAWA', bookIds: ['taqreer_nanautvi', 'fatawarashidiyya', 'fatawadeoband'] },
  { id: 'saharanpuri', firqah: 'deobandi', name: 'Maulana Khalil Ahmad Saharanpuri', era: '1852–1927 CE', tradition: 'sunni', tag: 'ABU DAWUD & MUHANNAD', bookIds: ['almuhannad', 'badhlulmajhud'] },
  { id: 'kashmiri', firqah: 'deobandi', name: 'Anwar Shah Kashmiri & Yusuf Banuri', era: '1875–1977 CE', tradition: 'sunni', tag: 'BUKHARI & TIRMIDHI', bookIds: ['faydalbari', 'ikfarulmulhidin', 'maarifussunan'] },
  { id: 'usmani_family', firqah: 'deobandi', name: 'Usmani Family (Shafi, Zafar, Shabbir, Taqi)', era: '20th–21st c.', tradition: 'sunni', tag: 'TAFSIR & FIQH', bookIds: ['maarifquran', 'ilassunan', 'fathulmulhim', 'tafsireusmani', 'islamicfinance_taqi'] },
  { id: 'kandhlawi_nadwi', firqah: 'deobandi', name: 'Kandhlawi, Madani, Nadwi & Nomani', era: '20th c.', tradition: 'sunni', tag: 'DA\'WAH & HISTORY', bookIds: ['fazail_amaal', 'awjazulmasalik', 'hayatussahaba', 'naqshehayat', 'muttahidaqawmiyat', 'tarikh_nadwi', 'islam_aur_musalman', 'ahsanulfatawa', 'islamidastur_nomani'] },
  { id: 'waliullah', firqah: 'deobandi', name: 'Shah Waliullah Dehlawi', era: '1703–1762 CE', tradition: 'sunni', tag: 'SHARED ROOT', bookIds: ['hujjatullah', 'izalatulkhafa', 'dehlawi'] },

  // Ahl-e-Hadith / Salafi
  { id: 'taymiyyah', firqah: 'ahlhadith', name: 'Ibn Taymiyyah & Ibn Qayyim', era: '661–751 AH', tradition: 'sunni', tag: 'CLASSICAL ATHARI', bookIds: ['majmufatawa', 'minhajussunnah', 'zadalmaad', 'ilamalmuwaqqiin'] },
  { id: 'ibnhazm_qudamah', firqah: 'ahlhadith', name: 'Ibn Hazm, Ibn Qudamah, Shawkani & San\'ani', era: '4th–13th c. AH', tradition: 'sunni', tag: 'COMPARATIVE DALIL', bookIds: ['muhalla', 'almughni', 'naylulawtar', 'subulussalam'] },
  { id: 'najd_modern_salafi', firqah: 'ahlhadith', name: 'Albani, Ibn Baz, Uthaymeen, Fawzan & Sa\'di', era: '18th–21st c.', tradition: 'sunni', tag: 'SALFI / GRADING', bookIds: ['kitabattawhid', 'silsilasahihah', 'silsiladaifah', 'sifatsalah', 'fatawaibnbaz', 'sharhmumti', 'lajnahfatawa', 'kitabaltawhid_fawzan', 'tafsirsadi'] },
  { id: 'subcontinent_ahlhadith', firqah: 'ahlhadith', name: 'Subcontinent Ahl-e-Hadith Giants', era: '19th–21st c.', tradition: 'sunni', tag: 'SHURUH & TAHDHIB', bookIds: ['ahsanulbayan', 'fatawanaziriyya', 'tuhfatalahwadhi', 'awnalmabud', 'miratulmafatih', 'fatawasanaiyyah', 'anwarultahqiq'] },

  // Kutub al-Sittah & Classical Hadith
  { id: 'sittah_live', firqah: 'kutubsittah', name: 'Kutub al-Sittah + Early Live (10)', era: '2nd–18th c.', tradition: 'sunni', tag: 'LIVE CDN TEXT', bookIds: ['bukhari', 'muslim', 'abudawud', 'tirmidhi', 'nasai', 'ibnmajah', 'malik', 'nawawi', 'qudsi', 'dehlawi'] },
  { id: 'major_musnads', firqah: 'kutubsittah', name: 'Major Musnads, Sunan & Shuruh', era: '2nd–9th c. AH', tradition: 'sunni', tag: 'ARCHIVAL INDEX', bookIds: ['musnadahmad', 'darimi', 'adabmufrad', 'riyad', 'mishkat', 'bulugh', 'shamail', 'ibnhibban', 'hakim', 'ibnkhuzaymah', 'daraqutni', 'bayhaqi_kubra', 'nasai_kubra', 'abdurrazzaq', 'ibnabishaybah', 'tabarani_kabir', 'tabarani_awsat', 'abuyala', 'shuab_iman'] },

  // Four Imams, Tafsir & Sufism
  { id: 'four_imams', firqah: 'classical_all', name: 'Four Imams & Classical Hanafi', era: '2nd–13th c. AH', tradition: 'sunni', tag: 'USOOL & FIQH', bookIds: ['fiqhakbar', 'kitabalathar', 'alrisala_shafii', 'alumm_shafii', 'alhidayah', 'fatawashami', 'fatawaalamgiri', 'almabsut', 'nuralanwar'] },
  { id: 'classical_tafsir', firqah: 'classical_all', name: 'Classical & Subcontinent Tafsirs', era: '3rd–20th c.', tradition: 'sunni', tag: 'LIVE FULL TEXT', bookIds: ['tafsiribnkathir', 'tafsirtabari', 'tafsirqurtubi', 'tafsirbaghawi', 'tafsirrazi', 'tafsirjalalayn', 'tafsir_durr', 'tafhimulquran', 'jalandhry', 'ahmedali_ur'] },
  { id: 'history_rijal', firqah: 'classical_all', name: 'Sirah, History, Aqidah & Rijal', era: '2nd–20th c.', tradition: 'sunni', tag: 'PRIMARY AUDIT', bookIds: ['tarikhtabari', 'sirahibnhisham', 'bidayah', 'al_isabah', 'taqreeb', 'mizanalitidal', 'tahawiyyah', 'khilafat_maududi'] },
  { id: 'sufi_masters', firqah: 'classical_all', name: 'Ghazali, Jilani, Hujwiri, Rumi & Sirhindi', era: '5th–17th c.', tradition: 'sunni', tag: 'TAZKIYAH & AUDIT', bookIds: ['ihya', 'ghunyat', 'kashfulmahjub', 'maktubatsirhindi', 'masnavirumi', 'fususalhikam'] },

  // Shia
  { id: 'kulayni', firqah: 'shia_all', name: 'Shaykh al-Kulayni (Al-Kafi Vol 1–8)', era: 'd. 329 AH', tradition: 'shia', tag: 'LIVE THAQALAYN', bookIds: [
    'Al-Kafi-Volume-1-Kulayni', 'Al-Kafi-Volume-2-Kulayni', 'Al-Kafi-Volume-3-Kulayni', 'Al-Kafi-Volume-4-Kulayni',
    'Al-Kafi-Volume-5-Kulayni', 'Al-Kafi-Volume-6-Kulayni', 'Al-Kafi-Volume-7-Kulayni', 'Al-Kafi-Volume-8-Kulayni'
  ]},
  { id: 'saduq', firqah: 'shia_all', name: 'Shaykh as-Saduq', era: 'd. 381 AH', tradition: 'shia', tag: 'FAQIH & USOOL', bookIds: ['Man-La-Yahduruhu-al-Faqih-Volume-1-Saduq', 'Al-Tawhid-Saduq', 'Uyun-Akhbar-al-Rida-Volume-1-Saduq', 'Al-Khisal-Saduq', 'Al-Amali-Saduq', 'Kamal-al-Din-Saduq', 'ilalshara', 'maaniakhbar', 'thawabamal'] },
  { id: 'mufid_tusi_radi', firqah: 'shia_all', name: 'Mufid, Tusi & Sharif Radi', era: '4th–5th c. AH', tradition: 'shia', tag: 'ARBA\'AH & NAHJ', bookIds: ['Tahdhib-al-Ahkam-Volume-1-Tusi', 'Al-Istibsar-Volume-1-Tusi', 'Nahj-al-Balagha-Radi', 'kitabalirshad', 'kitabaljamal', 'tibyan_tusi'] },
  { id: 'early_shia_history', firqah: 'shia_all', name: 'Early Classics, Sermons & History', era: '1st–7th c. AH', tradition: 'shia', tag: 'PRE-KULAYNI & KARBALA', bookIds: ['Kamil-al-Ziyarat-Qummi', 'Kitab-al-Ghayba-Numani', 'kitabsulaym', 'basair', 'mahasin', 'qurbisnad', 'tuhafuqul', 'ghurarhikam', 'tarikhyaqubi', 'murujdhahab', 'waqatsiffin', 'maqtalabimikhnaf', 'algharat', 'alluhuf', 'sahifasajjadiyya'] },
  { id: 'shia_tafsirs', firqah: 'shia_all', name: 'Shia Tafsirs (Qummi to Al-Mizan)', era: '4th–20th c.', tradition: 'shia', tag: 'LIVE + ARCHIVE', bookIds: ['anwarulquran_jawadi', 'tafsirqummi', 'tafsirayyashi', 'tibyan_tusi', 'majmaulbayan', 'nurthaqalayn', 'tafsirsafi', 'almizan', 'tafsirnamoona'] },
  { id: 'shia_fiqh_maraji', firqah: 'shia_all', name: 'Wasa\'il, Bihar & Modern Maraji\'', era: '7th–21st c.', tradition: 'shia', tag: 'FIQH & KALAM', bookIds: ['wasail', 'mustadrakwasail', 'biharanwar', 'alihtijaj', 'faslalkhitab', 'sharaialislam', 'jawahiralkalam', 'almakasib', 'sistani_tawzih', 'khomeini_tahrir', 'khamenei_ajwiba', 'falsafatuna', 'iqtisaduna', 'mutahhari_adal', 'subhani_sirah', 'fadlallah_minwahy'] },
  { id: 'shia_rijal_subcontinent', firqah: 'shia_all', name: 'Rijal, Polemics & Subcontinent Shia', era: '4th–21st c.', tradition: 'shia', tag: 'RIJAL & URDU', bookIds: ['alghadir_amini', 'almurajaat', 'peshawarnights', 'rijalnajashi', 'rijalkashshi', 'miratuluqul', 'mujamrijal_khui', 'alfiyan_naqqan', 'muhammadrasool_talib', 'majalis_shustari', 'farmanali_quran'] },

  // Branches & Modern Independent
  { id: 'zaydi_ismaili_ibadi', firqah: 'branches_modern', name: 'Zaydi, Ismaili & Ibadi Classics', era: '2nd–4th c. AH', tradition: 'branch', tag: 'PRIMARY CODICES', bookIds: ['musnadzayd', 'daaimulislam', 'musnad_rabi'] },
  { id: 'mutazili', firqah: 'branches_modern', name: 'Mu\'tazili & Independent Classics', era: '5th–7th c. AH', tradition: 'branch', tag: 'RATIONALIST AUDIT', bookIds: ['sharh_ibnabialhadid', 'alkashshaf', 'almughni_jabbar'] },
  { id: 'modern_ind', firqah: 'branches_modern', name: 'Iqbal, Azad, Islahi, Israr, Asad & Ghamidi', era: '19th–21st c.', tradition: 'branch', tag: 'MODERN THOUGHT', bookIds: ['reconstruction_iqbal', 'tarjumanulquran_azad', 'tadabburequran', 'bayanalquran_israr', 'mizan_ghamidi', 'messageofquran_asad', 'tafsirsirsyed'] }
];

// --- SHARED BADGE & ERROR BOUNDARY ---
const SemanticBadge = ({ tone = 'muted', children, className = '' }) => {
  const styles = {
    ok: { bg: 'var(--ok-bg)', text: 'var(--ok-text)', border: 'var(--ok-border)' },
    warn: { bg: 'var(--warn-bg)', text: 'var(--warn-text)', border: 'var(--warn-border)' },
    err: { bg: 'var(--err-bg)', text: 'var(--err-text)', border: 'var(--err-border)' },
    accent: { bg: 'var(--accent-soft)', text: 'var(--accent)', border: 'var(--accent-border)' },
    muted: { bg: 'var(--surface-2)', text: 'var(--text-2)', border: 'var(--border)' }
  }[tone] || { bg: 'var(--surface-2)', text: 'var(--text-2)', border: 'var(--border)' };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-bold uppercase tracking-wider whitespace-nowrap ${className}`}
      style={{ backgroundColor: styles.bg, color: styles.text, borderColor: styles.border }}
    >
      {children}
    </span>
  );
};

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }
  componentDidCatch(err) {
    // Keep silent in UI; fallback view lets user recover cleanly
    void err;
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center p-6 bg-[#09090b] text-[#f4f4f5]">
          <div className="max-w-md w-full rounded-2xl border border-amber-500/30 bg-[#121216] p-6 space-y-4 text-center">
            <h2 className="font-serif text-lg text-[#d4af37] tracking-wider uppercase">Recoverable Error</h2>
            <p className="text-xs text-zinc-400 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-5 py-2.5 rounded-xl bg-[#d4af37] text-[#09090b] text-xs font-bold uppercase tracking-wider"
            >
              Retry App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// --- HORIZONTAL CATEGORY CHIP BAR (Arrows + Mouse-Wheel + Wrap Toggle) ---
const CategoryChipBar = ({ options, value, onChange }) => {
  const rowRef = useRef(null);
  const [expanded, setExpanded] = useState(false);

  const handleWheel = (e) => {
    if (expanded || !rowRef.current) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      rowRef.current.scrollLeft += e.deltaY;
    }
  };

  const scrollBy = (dx) => {
    rowRef.current?.scrollBy({ left: dx, behavior: 'smooth' });
  };

  return (
    <div className="flex items-start gap-2">
      {!expanded && (
        <button
          type="button"
          onClick={() => scrollBy(-240)}
          className="shrink-0 w-7 h-7 rounded-full border ui-border ui-surface ui-btn-ghost flex items-center justify-center"
          title="Scroll left"
        >
          <Icon name="chevronLeft" className="w-3.5 h-3.5" />
        </button>
      )}
      <div
        ref={rowRef}
        onWheel={handleWheel}
        className={`flex-1 min-w-0 flex gap-1.5 pb-1 ${expanded ? 'flex-wrap' : 'overflow-x-auto h-scroll'}`}
      >
        {options.map(opt => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className="shrink-0 px-3 py-1.5 rounded-full border text-[11px] font-semibold transition-all whitespace-nowrap"
              style={active
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                : { backgroundColor: 'var(--surface)', color: 'var(--text-2)', borderColor: 'var(--border)' }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
      {!expanded && (
        <button
          type="button"
          onClick={() => scrollBy(240)}
          className="shrink-0 w-7 h-7 rounded-full border ui-border ui-surface ui-btn-ghost flex items-center justify-center"
          title="Scroll right"
        >
          <Icon name="chevronRight" className="w-3.5 h-3.5" />
        </button>
      )}
      <button
        type="button"
        onClick={() => setExpanded(e => !e)}
        className="shrink-0 px-2.5 py-1 rounded-full border ui-border ui-surface ui-btn-ghost text-[10px] font-semibold whitespace-nowrap"
      >
        {expanded ? 'Collapse' : 'Show All'}
      </button>
    </div>
  );
};

// --- REPORT SUB-COMPONENTS ---
const QuranRefCard = ({ item, verifiedInfo, onVerify, onOpenSurah }) => {
  const displayArabic = verifiedInfo?.status === 'ok' ? verifiedInfo.text : item.arabic;
  return (
    <div className="rounded-xl border ui-border ui-surface-2 p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-bold uppercase tracking-wider ui-accent">
            {item.surahName} {item.surahNum}:{item.ayahNum}
          </span>
          {verifiedInfo?.status === 'ok' && <SemanticBadge tone="ok"><Icon name="check" className="w-2.5 h-2.5" /> Verified Text</SemanticBadge>}
          {verifiedInfo?.status === 'loading' && <span className="text-[10px] ui-muted animate-pulse">Verifying...</span>}
        </div>
        <div className="flex items-center gap-2">
          {verifiedInfo?.status !== 'ok' && (
            <button type="button" onClick={() => onVerify(item.surahNum, item.ayahNum)} className="text-[10px] font-semibold ui-accent hover:underline">
              Verify
            </button>
          )}
          {item.surahNum >= 1 && item.surahNum <= 114 && (
            <button type="button" onClick={() => onOpenSurah(item.surahNum, item.ayahNum)} className="text-[10px] font-semibold ui-text-2 hover:underline">
              Open
            </button>
          )}
          {item.surahNum >= 1 && item.surahNum <= 114 && item.ayahNum >= 1 && (
            <a href={`https://quran.com/${item.surahNum}/${item.ayahNum}`} target="_blank" rel="noopener noreferrer" className="ui-muted hover:opacity-100 opacity-75" title="Quran.com">
              <Icon name="external" className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>
      {displayArabic && <p dir="rtl" className="font-arabic-sm text-xl text-right ui-text">{displayArabic}</p>}
      <p className="text-xs leading-relaxed ui-text-2">{item.romanHindi}</p>
      {item.bariqi && (
        <div className="pt-2 border-t ui-border text-[11px] leading-relaxed ui-muted">
          <strong className="ui-accent">Bariqi & Context: </strong>{item.bariqi}
        </div>
      )}
    </div>
  );
};

const HadithProofCard = ({ h, defaultExpanded = false }) => {
  const [open, setOpen] = useState(defaultExpanded);
  const meta = STATUS_META[h.status] || STATUS_META.UNVERIFIED;
  const searchQuery = encodeURIComponent(h.bookQuery || h.reference || h.romanHindi?.slice(0, 60) || '');
  return (
    <div className="rounded-xl border ui-border ui-surface-2 p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SemanticBadge tone={meta.tone}>{meta.label}</SemanticBadge>
        <a href={`https://sunnah.com/search?q=${searchQuery}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[10px] ui-muted hover:underline">
          Sunnah.com <Icon name="external" className="w-2.5 h-2.5" />
        </a>
      </div>
      <div className="text-[11px] font-semibold ui-accent">{h.reference}</div>
      {h.arabic && <p dir="rtl" className="font-arabic-sm text-lg text-right ui-text">{h.arabic}</p>}
      <p className="text-xs leading-relaxed italic ui-text-2">"{h.romanHindi}"</p>
      <div className="rounded-lg ui-surface border ui-border p-2.5 text-[11px] leading-relaxed ui-text-2">
        <strong className="ui-accent">Kyu {meta.label}: </strong>{h.whyStatus}
      </div>
      <button type="button" onClick={() => setOpen(o => !o)} className="w-full flex items-center justify-between text-[10.5px] font-semibold ui-accent pt-1">
        <span>{open ? 'Hide' : 'Show'} 5-Point Sanad & Rawi Check</span>
        <Icon name={open ? 'chevronUp' : 'chevronDown'} className="w-3.5 h-3.5" />
      </button>
      {open && (
        <div className="pt-2 border-t ui-border space-y-1.5 text-[11px] leading-relaxed ui-text-2">
          <div><strong className="ui-text">1. Sanad: </strong>{h.sanadCheck}</div>
          <div><strong className="ui-text">2. Rawi: </strong>{h.rawiCheck}</div>
          <div><strong className="ui-text">3. Shuzooz & Illat: </strong>{h.illatShuzooz}</div>
          {h.supportingChains && <div><strong className="ui-text">4. Mutaba'at / Takhreej: </strong>{h.supportingChains}</div>}
          <div><strong className="ui-text">5. Muhadditheen: </strong><span className="ui-accent">{h.scholarsVerdict}</span></div>
        </div>
      )}
    </div>
  );
};

const CrossQuestionCard = ({ item, idx, onDrillDown }) => (
  <div className="rounded-xl border ui-border ui-surface-2 p-3.5 space-y-2.5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <SemanticBadge tone="accent">Jirah {idx + 1} • {item.lens}</SemanticBadge>
      <button type="button" onClick={() => onDrillDown(`Is jirah sawal ka aur gehra cross-examination aur faisla dein: "${item.question}"`)} className="text-[10px] font-semibold ui-accent hover:underline inline-flex items-center gap-1">
        Aur Gahri Jirah <Icon name="arrowRight" className="w-3 h-3" />
      </button>
    </div>
    <p className="text-xs font-semibold ui-text leading-relaxed">{item.question}</p>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
      <div className="rounded-lg border ui-border ui-surface p-2.5 text-[11px] leading-relaxed">
        <span className="block text-[9.5px] font-bold uppercase tracking-wider ui-muted mb-1">Samne Wala Kya Bol Sakta Hai</span>
        <span className="ui-text-2">{item.defenseAttempt}</span>
      </div>
      <div className="rounded-lg border p-2.5 text-[11px] leading-relaxed" style={{ backgroundColor: 'var(--err-bg)', borderColor: 'var(--err-border)' }}>
        <span className="block text-[9.5px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--err-text)' }}>Is Jawab Ki Kamzori / Khala</span>
        <span className="ui-text">{item.defenseFlaw}</span>
      </div>
    </div>
  </div>
);

const TahqeeqReportCard = ({
  data,
  groundingLinks,
  verifiedAyahs,
  onVerifyAyah,
  onOpenSurah,
  onFollowUp,
  onCopy,
  onSaveVerdict,
  isSaved,
  isCopied,
  compact = false
}) => {
  const [tab, setTab] = useState('overview');
  const ruling = FINAL_RULING_META[data.finalRuling] || { label: data.finalRuling || 'VERDICT', tone: 'warn' };
  const conf = CONFIDENCE_META[data.confidence] || CONFIDENCE_META.MEDIUM;

  const tabs = [
    { id: 'overview', label: 'Overview' },
    ...(data.quranRefs?.length ? [{ id: 'quran', label: `Quran (${data.quranRefs.length})` }] : []),
    ...((data.sunniEvidence?.length || data.shiaEvidence?.length || data.hadithChecks?.length) ? [{ id: 'sources', label: 'Sources' }] : []),
    ...(data.crossQuestions?.length ? [{ id: 'jirah', label: `Jirah (${data.crossQuestions.length})` }] : []),
    ...(data.lughat?.length ? [{ id: 'lughat', label: 'Lughat' }] : []),
    { id: 'full', label: 'Full Report' }
  ];

  const showFaisla = tab === 'overview' || tab === 'full';
  const showQuran = tab === 'quran' || tab === 'full';
  const showSources = tab === 'sources' || tab === 'full';
  const showJirah = tab === 'jirah' || tab === 'full';
  const showLughat = tab === 'lughat' || tab === 'full';

  return (
    <div className={`rounded-2xl border ui-border ui-surface ${compact ? 'p-3.5' : 'p-4 sm:p-5'} space-y-3.5 fade-in`}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b ui-border">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <SemanticBadge tone={ruling.tone}>{ruling.label}</SemanticBadge>
            <span className="text-[10px] font-medium" style={{ color: conf.color }}>● {conf.label}</span>
          </div>
          <h4 className={`${compact ? 'text-sm' : 'text-base'} font-bold ui-text leading-snug`}>{data.topic}</h4>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button type="button" onClick={onSaveVerdict} className="px-2.5 py-1 rounded-lg border ui-border ui-btn-ghost text-[10px] font-semibold inline-flex items-center gap-1" style={isSaved ? { color: 'var(--accent)', borderColor: 'var(--accent-border)', backgroundColor: 'var(--accent-soft)' } : undefined}>
            <Icon name={isSaved ? 'bookmarkFill' : 'bookmark'} className="w-3 h-3" /> {isSaved ? 'Saved' : 'Save'}
          </button>
          <button type="button" onClick={onCopy} className="px-2.5 py-1 rounded-lg border ui-border ui-btn-ghost text-[10px] font-semibold inline-flex items-center gap-1">
            <Icon name={isCopied ? 'check' : 'copy'} className="w-3 h-3" /> {isCopied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {/* Tab Strip */}
      <div className="flex flex-wrap gap-1">
        {tabs.map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className="px-2.5 py-1 rounded-lg text-[10.5px] font-semibold transition-all border"
            style={tab === t.id
              ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)', borderColor: 'var(--accent-border)' }
              : { backgroundColor: 'transparent', color: 'var(--muted)', borderColor: 'transparent' }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && (
        <div className="space-y-3">
          <p className="text-[13px] leading-relaxed ui-text-2">{data.summaryLead}</p>
          {data.criticalAudit && (
            <div className="rounded-xl border ui-border ui-surface-2 p-3 text-xs leading-relaxed ui-text-2">
              <span className="block text-[9.5px] font-bold uppercase tracking-wider ui-accent mb-1">Sidha Tajziya (Critical Audit)</span>
              {data.criticalAudit}
            </div>
          )}
        </div>
      )}

      {/* Quranic Dalail */}
      {showQuran && data.quranRefs?.length > 0 && (
        <div className="space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-widest ui-accent">Quranic Dalail</div>
          {data.quranRefs.map((q, idx) => (
            <QuranRefCard key={idx} item={q} verifiedInfo={verifiedAyahs[`${q.surahNum}:${q.ayahNum}`]} onVerify={onVerifyAyah} onOpenSurah={onOpenSurah} />
          ))}
        </div>
      )}

      {/* Sources */}
      {showSources && (
        <div className="space-y-3">
          {(data.sunniEvidence?.length > 0 || data.shiaEvidence?.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.sunniEvidence?.length > 0 && (
                <div className="rounded-xl border ui-border ui-surface-2 p-3 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider ui-accent">Kutub al-Sittah & Sunan</div>
                  {data.sunniEvidence.map((e, i) => (
                    <div key={i} className="pt-2 first:pt-0 border-t first:border-t-0 ui-border text-[11px] space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold ui-text">{e.reference}</span>
                        <SemanticBadge tone="muted">{e.grading}</SemanticBadge>
                      </div>
                      <p className="ui-text-2 leading-relaxed">{e.romanHindi}</p>
                      {e.auditNote && <p className="ui-muted italic">Audit: {e.auditNote}</p>}
                    </div>
                  ))}
                </div>
              )}
              {data.shiaEvidence?.length > 0 && (
                <div className="rounded-xl border ui-border ui-surface-2 p-3 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider ui-accent">Kutub al-Arba'ah & Classics</div>
                  {data.shiaEvidence.map((e, i) => (
                    <div key={i} className="pt-2 first:pt-0 border-t first:border-t-0 ui-border text-[11px] space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold ui-text">{e.reference}</span>
                        <SemanticBadge tone="muted">{e.grading}</SemanticBadge>
                      </div>
                      <p className="ui-text-2 leading-relaxed">{e.romanHindi}</p>
                      {e.auditNote && <p className="ui-muted italic">Audit: {e.auditNote}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {data.hadithChecks?.length > 0 && (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-widest ui-accent">Hadith Sanad & Rawi Verification</div>
              {data.hadithChecks.map((h, idx) => <HadithProofCard key={idx} h={h} defaultExpanded={idx === 0 && tab === 'sources'} />)}
            </div>
          )}
        </div>
      )}

      {/* Jirah */}
      {showJirah && data.crossQuestions?.length > 0 && (
        <div className="space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-widest ui-accent">Aqli & Jirah Sawalat</div>
          {data.crossQuestions.map((item, idx) => <CrossQuestionCard key={idx} item={item} idx={idx} onDrillDown={onFollowUp} />)}
        </div>
      )}

      {/* Lughat */}
      {showLughat && data.lughat?.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {data.lughat.map((l, idx) => (
            <div key={idx} className="rounded-xl border ui-border ui-surface-2 p-3 text-[11px] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span dir="rtl" className="font-arabic-sm text-lg ui-accent">{l.word}</span>
                <span className="text-[9.5px] font-mono ui-muted">Root: {l.root}</span>
              </div>
              <div className="font-semibold ui-text">{l.meaning}</div>
              <p className="ui-muted leading-relaxed">{l.nuance}</p>
            </div>
          ))}
        </div>
      )}

      {/* Full report critical audit */}
      {tab === 'full' && data.criticalAudit && (
        <div className="rounded-xl border ui-border ui-surface-2 p-3 text-xs leading-relaxed ui-text-2">
          <span className="block text-[9.5px] font-bold uppercase tracking-wider ui-accent mb-1">Sidha Tajziya</span>
          {data.criticalAudit}
        </div>
      )}

      {/* Decisive Aakhiri Faisla */}
      {showFaisla && (
        <div
          className="rounded-xl border p-3.5 space-y-2"
          style={{
            backgroundColor: ruling.tone === 'ok' ? 'var(--ok-bg)' : ruling.tone === 'err' ? 'var(--err-bg)' : 'var(--warn-bg)',
            borderColor: ruling.tone === 'ok' ? 'var(--ok-border)' : ruling.tone === 'err' ? 'var(--err-border)' : 'var(--warn-border)'
          }}
        >
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: ruling.tone === 'ok' ? 'var(--ok-text)' : ruling.tone === 'err' ? 'var(--err-text)' : 'var(--warn-text)' }}>
              Aakhiri Faisla • {ruling.label}
            </span>
          </div>
          <p className="text-[12.5px] font-semibold leading-relaxed ui-text">{data.finalFaisla}</p>
          {data.whoOrWhatIsWrong && (
            <div className="text-[11px] leading-relaxed ui-text-2"><strong>Seedha Nishana: </strong>{data.whoOrWhatIsWrong}</div>
          )}
          {data.quranTakravCheck && (
            <div className="text-[11px] leading-relaxed ui-text-2"><strong>Quran Takrav Check: </strong>{data.quranTakravCheck}</div>
          )}
          {data.decisiveReason && (
            <div className="text-[11px] leading-relaxed ui-text-2"><strong>Faisle Ki Wajah: </strong>{data.decisiveReason}</div>
          )}
          {data.amal && (
            <div className="pt-2 border-t ui-border text-[11px] leading-relaxed ui-text-2"><strong>Amal: </strong>{data.amal}</div>
          )}
        </div>
      )}

      {/* Web Grounding Sources */}
      {groundingLinks?.length > 0 && (
        <div className="pt-2 border-t ui-border space-y-1.5">
          <div className="text-[9.5px] font-bold uppercase tracking-widest ui-muted inline-flex items-center gap-1">
            <Icon name="globe" className="w-3 h-3" /> Web Sources
          </div>
          <div className="flex flex-wrap gap-1.5">
            {groundingLinks.map((lnk, i) => (
              <a key={i} href={lnk.uri} target="_blank" rel="noopener noreferrer" className="text-[10px] px-2 py-0.5 rounded-full border ui-border ui-surface-2 ui-text-2 hover:underline max-w-[220px] truncate">
                {lnk.title}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Follow-up prompts */}
      {data.followUps?.length > 0 && (
        <div className="pt-2 border-t ui-border space-y-1.5">
          <div className="text-[9.5px] font-bold uppercase tracking-widest ui-muted">Aage Puchein</div>
          <div className="flex flex-wrap gap-1.5">
            {data.followUps.slice(0, 4).map((fu, i) => (
              <button key={i} type="button" onClick={() => onFollowUp(fu)} className="text-left px-2.5 py-1.5 rounded-lg border ui-border ui-surface-2 ui-btn-ghost text-[10.5px] leading-snug">
                {fu}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// --- UNLIMITED SMART-CHUNKED HINGLISH TRANSLATOR ---
const BookHinglishBox = ({ bookTitle, userApiKey, notify, cacheKeyPrefix = 'passage' }) => {
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [errMsg, setErrMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const abortRef = useRef(null);

  useEffect(() => () => { abortRef.current?.abort(); }, []);

  const handleFileLoad = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setInputText(String(reader.result || ''));
      notify(`Loaded: ${file.name}`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const runTranslate = async () => {
    const clean = inputText.trim();
    if (!clean || busy) return;
    const key = (userApiKey || '').trim();
    if (!key) { setErrMsg('Gemini API key set karein (Preferences mein).'); return; }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const chunks = chunkTextSmart(clean, 1800);
    setBusy(true);
    setErrMsg('');
    setOutputText('');
    setProgress({ done: 0, total: chunks.length });

    let assembled = '';
    try {
      for (let i = 0; i < chunks.length; i++) {
        if (controller.signal.aborted) break;
        const prompt = `Translate the following text from "${bookTitle || 'Islamic Text'}" COMPLETELY and accurately into easy, clear Hinglish (Roman Hindi/Urdu in Latin script). Keep Arabic terms/citations intact. Do NOT summarize, skip, or shorten even a single sentence. Output ONLY the Hinglish translation.\n\nPart ${i + 1} of ${chunks.length}:\n${chunks[i]}`;
        const res = await fetchWithRetry(
          `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: { maxOutputTokens: 8192 }
            }),
            signal: controller.signal
          },
          { retries: 2, timeoutMs: 42000, backoffMs: 1100 }
        );
        if (!res.ok) {
          const e = await res.json().catch(() => null);
          throw new Error(e?.error?.message || `HTTP ${res.status}`);
        }
        const json = await res.json();
        const part = extractGeminiResult(json).text;
        assembled = assembled ? `${assembled}\n\n${part}` : part;
        setOutputText(assembled);
        setProgress({ done: i + 1, total: chunks.length });
        if (i < chunks.length - 1) await new Promise(r => setTimeout(r, 220));
      }
      if (!controller.signal.aborted && assembled) {
        notify(`Poora Hinglish tarjuma ready (${chunks.length} chunks)!`);
      }
    } catch (e) {
      if (e?.name !== 'AbortError') setErrMsg(e?.message || 'Translation failed');
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setBusy(false);
    }
  };

  const handleDownload = () => {
    if (!outputText) return;
    const blob = new Blob([outputText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(cacheKeyPrefix || 'hinglish').replace(/[^a-z0-9_-]/gi, '_')}_hinglish.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="rounded-2xl border ui-border ui-surface p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-widest ui-accent">
          <Icon name="translate" className="w-3.5 h-3.5" /> Unlimited Passage → Hinglish
        </div>
        <label className="px-2.5 py-1 rounded-lg border ui-border ui-surface-2 ui-btn-ghost text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer">
          <Icon name="upload" className="w-3 h-3" /> Load .txt
          <input type="file" accept=".txt,.md,text/plain" onChange={handleFileLoad} className="hidden" />
        </label>
      </div>
      <textarea
        rows={4}
        value={inputText}
        onChange={e => setInputText(e.target.value)}
        placeholder={`${bookTitle || 'Kisi bhi kitab'} se jitna bhi bada ayat, hadith, fatwa ya chapter ho yahan paste karein — bina kate pura Hinglish mein translate hoga...`}
        className="w-full rounded-xl border ui-border ui-surface-2 p-3 text-xs ui-text outline-none resize-y min-h-[96px]"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] ui-muted">{inputText.length.toLocaleString()} chars • Smart chunked (zero limit)</span>
        <div className="flex items-center gap-2">
          {busy ? (
            <button type="button" onClick={() => abortRef.current?.abort()} className="px-3.5 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5" style={{ backgroundColor: 'var(--err-bg)', borderColor: 'var(--err-border)', color: 'var(--err-text)' }}>
              <Icon name="stop" className="w-3 h-3" /> Stop ({pct}%)
            </button>
          ) : (
            <button type="button" onClick={runTranslate} disabled={!inputText.trim()} className="px-4 py-1.5 rounded-xl text-[11px] font-bold disabled:opacity-40" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
              Translate Full → Hinglish
            </button>
          )}
        </div>
      </div>
      {busy && progress.total > 0 && (
        <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-2)' }}>
          <div className="h-full transition-all duration-300" style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }} />
        </div>
      )}
      {errMsg && <div className="text-[11px]" style={{ color: 'var(--err-text)' }}>{errMsg}</div>}
      {outputText && (
        <div className="rounded-xl border ui-border ui-surface-2 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider ui-accent">Hinglish Output</span>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={async () => { const ok = await safeCopyText(outputText); if (ok) { setCopied(true); setTimeout(() => setCopied(false), 1600); } }} className="px-2 py-1 rounded-lg border ui-border ui-btn-ghost text-[10px] inline-flex items-center gap-1">
                <Icon name={copied ? 'check' : 'copy'} className="w-3 h-3" /> {copied ? 'Copied' : 'Copy'}
              </button>
              <button type="button" onClick={handleDownload} className="px-2 py-1 rounded-lg border ui-border ui-btn-ghost text-[10px] inline-flex items-center gap-1">
                <Icon name="download" className="w-3 h-3" /> .txt
              </button>
            </div>
          </div>
          <p className="text-xs leading-relaxed whitespace-pre-wrap ui-text">{outputText}</p>
        </div>
      )}
    </div>
  );
};

// --- LIVE FULL-TEXT QURAN TRANSLATION / TAFSIR READER ---
const LiveQuranBookReader = ({ bookId, meta, surahs, hinglishCache, onTranslateSingle, userApiKey, notify }) => {
  const cfg = LIVE_QURAN_BOOKS[bookId];
  const [selectedSurahNum, setSelectedSurahNum] = useState(1);
  const [useAltUrdu, setUseAltUrdu] = useState(false);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [visibleCount, setVisibleCount] = useState(25);
  const fetchAbortRef = useRef(null);
  const fetchReqIdRef = useRef(0);

  const activeEdition = useMemo(() => {
    if (!cfg) return null;
    if (useAltUrdu && cfg.altId) return { source: cfg.source, id: cfg.altId, label: cfg.altLabel || cfg.label, lang: 'ur' };
    return cfg;
  }, [cfg, useAltUrdu]);

  const fetchSurahText = useCallback(async () => {
    if (!activeEdition) return;
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;
    const reqId = ++fetchReqIdRef.current;

    setLoading(true);
    setError('');
    setEntries([]);
    setVisibleCount(25);

    try {
      const arPromise = fetchWithRetry(
        `https://api.alquran.cloud/v1/surah/${selectedSurahNum}/quran-uthmani`,
        { signal: controller.signal },
        { retries: 2, timeoutMs: 22000 }
      ).then(r => {
        if (!r.ok) throw new Error(`Arabic HTTP ${r.status}`);
        return r.json();
      });

      const bodyPromise = activeEdition.source === 'alquran'
        ? fetchWithRetry(
            `https://api.alquran.cloud/v1/surah/${selectedSurahNum}/${activeEdition.id}`,
            { signal: controller.signal },
            { retries: 2, timeoutMs: 22000 }
          ).then(r => {
            if (!r.ok) throw new Error(`${activeEdition.id} HTTP ${r.status}`);
            return r.json();
          })
        : (async () => {
            const url1 = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${activeEdition.id}/${selectedSurahNum}.json`;
            try {
              const r1 = await fetchWithRetry(url1, { signal: controller.signal }, { retries: 1, timeoutMs: 22000 });
              if (r1.ok) return r1.json();
            } catch {}
            const url2 = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@v1.2.3/tafsir/${activeEdition.id}/${selectedSurahNum}.json`;
            const r2 = await fetchWithRetry(url2, { signal: controller.signal }, { retries: 1, timeoutMs: 24000 });
            if (!r2.ok) throw new Error(`Tafsir ${activeEdition.id} HTTP ${r2.status}`);
            return r2.json();
          })();

      const [arJson, bodyJson] = await Promise.all([arPromise, bodyPromise]);
      if (reqId !== fetchReqIdRef.current) return;

      const arAyahs = arJson?.data?.ayahs || [];
      if (activeEdition.source === 'alquran') {
        const trAyahs = bodyJson?.data?.ayahs || [];
        setEntries(arAyahs.map((a, i) => ({
          num: a.numberInSurah,
          arabic: a.text,
          body: cleanText(trAyahs[i]?.text || '')
        })));
      } else {
        const list = Array.isArray(bodyJson?.ayahs) ? bodyJson.ayahs : (Array.isArray(bodyJson) ? bodyJson : []);
        const byNum = new Map(list.map(x => [Number(x.ayah), cleanText(x.text || '')]));
        setEntries(arAyahs.map(a => ({
          num: a.numberInSurah,
          arabic: a.text,
          body: byNum.get(Number(a.numberInSurah)) || ''
        })));
      }
    } catch (e) {
      if (e?.name === 'AbortError' || reqId !== fetchReqIdRef.current) return;
      setError(e?.message || 'Live text load nahi hua.');
    } finally {
      if (reqId === fetchReqIdRef.current) setLoading(false);
    }
  }, [activeEdition, selectedSurahNum]);

  useEffect(() => {
    fetchSurahText();
    return () => { fetchAbortRef.current?.abort(); };
  }, [fetchSurahText]);

  if (!cfg) return null;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border ui-border ui-surface p-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <SemanticBadge tone="ok">Live Verbatim Text</SemanticBadge>
          <select
            value={selectedSurahNum}
            onChange={e => setSelectedSurahNum(Number(e.target.value))}
            className="rounded-xl border ui-border ui-surface-2 px-3 py-1.5 text-xs ui-text outline-none max-w-[240px]"
          >
            {(surahs.length > 0 ? surahs : [{ number: 1, englishName: 'Al-Faatiha', numberOfAyahs: 7 }]).map(s => (
              <option key={s.number} value={s.number}>{s.number}. {s.englishName} ({s.numberOfAyahs})</option>
            ))}
          </select>
          {cfg.altId && (
            <button
              type="button"
              onClick={() => setUseAltUrdu(v => !v)}
              className="px-3 py-1.5 rounded-xl border text-[11px] font-semibold"
              style={useAltUrdu ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : { borderColor: 'var(--border)', color: 'var(--text-2)' }}
            >
              {useAltUrdu ? 'Urdu Active → Switch EN' : 'Switch to Urdu'}
            </button>
          )}
        </div>
        <button type="button" onClick={fetchSurahText} className="px-3 py-1.5 rounded-xl border ui-border ui-btn-ghost text-[11px] font-semibold inline-flex items-center gap-1.5">
          <Icon name="refresh" className="w-3.5 h-3.5" /> Reload
        </button>
      </div>

      {loading && (
        <div className="rounded-2xl border ui-border ui-surface p-10 text-center space-y-2">
          <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin mx-auto" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
          <p className="text-xs ui-muted">Loading {activeEdition.label} — Surah {selectedSurahNum}...</p>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border p-5 text-xs space-y-2" style={{ backgroundColor: 'var(--err-bg)', borderColor: 'var(--err-border)', color: 'var(--err-text)' }}>
          <p>{error}</p>
          <button type="button" onClick={fetchSurahText} className="px-3 py-1 rounded-lg border ui-border ui-surface ui-text font-semibold">Retry</button>
        </div>
      )}

      {!loading && !error && entries.slice(0, visibleCount).map(item => {
        const hiKey = `livebk:${bookId}:${activeEdition.id}:${selectedSurahNum}:${item.num}`;
        const hi = hinglishCache[hiKey];
        const isRtl = activeEdition.lang === 'ur' || activeEdition.lang === 'ar';
        return (
          <div key={item.num} className="rounded-2xl border ui-border ui-surface p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SemanticBadge tone="accent">Surah {selectedSurahNum}:{item.num}</SemanticBadge>
              <button
                type="button"
                onClick={() => onTranslateSingle(hiKey, item.body || item.arabic, `${meta.title} ${selectedSurahNum}:${item.num}`)}
                className="px-2.5 py-1 rounded-lg border ui-border ui-btn-ghost text-[10.5px] font-semibold inline-flex items-center gap-1"
              >
                <Icon name="translate" className="w-3 h-3" /> {hi ? 'Hinglish Ready' : 'Hinglish'}
              </button>
            </div>
            <p dir="rtl" className="font-arabic-sm text-2xl text-right ui-text leading-[2.3]">{item.arabic}</p>
            {item.body && (
              <p dir={isRtl ? 'rtl' : 'ltr'} className={`${activeEdition.lang === 'ur' ? 'font-urdu text-lg text-right leading-[2.3]' : activeEdition.lang === 'ar' ? 'font-arabic-sm text-lg text-right' : 'text-[13px] leading-relaxed'} ui-text-2`}>
                {item.body}
              </p>
            )}
            {hi && (
              <div className="rounded-xl border ui-border ui-surface-2 p-3 text-xs leading-relaxed ui-text">
                <span className="block text-[9.5px] font-bold uppercase tracking-wider ui-accent mb-1">Hinglish</span>
                {hi}
              </div>
            )}
          </div>
        );
      })}

      {!loading && !error && entries.length > visibleCount && (
        <div className="flex justify-center gap-2 pt-2">
          <button type="button" onClick={() => setVisibleCount(c => c + 30)} className="px-4 py-2 rounded-xl border ui-border ui-surface ui-btn-ghost text-xs font-semibold">
            Load 30 More ({entries.length - visibleCount} left)
          </button>
          <button type="button" onClick={() => setVisibleCount(entries.length)} className="px-4 py-2 rounded-xl text-xs font-bold" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
            Show All ({entries.length})
          </button>
        </div>
      )}

      <BookHinglishBox key={`hl_${bookId}`} bookTitle={meta.title} userApiKey={userApiKey} notify={notify} cacheKeyPrefix={bookId} />
    </div>
  );
};

// --- IN-BOOK AI FIHRIST & CHAPTER STUDY READER (Race-Guard Safe!) ---
const AiBookReader = ({ bookKey, meta, externalUrl, bookReaderCache, setBookReaderCache, userApiKey, onLaunchAudit, notify }) => {
  const cached = bookReaderCache[bookKey];
  const [selectedChapterIdx, setSelectedChapterIdx] = useState(0);
  const [tocLoading, setTocLoading] = useState(false);
  const [chapterLoading, setChapterLoading] = useState(false);
  const [readerError, setReaderError] = useState('');
  const [customTopic, setCustomTopic] = useState('');
  const activeBookKeyRef = useRef(bookKey);
  const tocAbortRef = useRef(null);
  const chAbortRef = useRef(null);
  const tocReqIdRef = useRef(0);
  const chReqIdRef = useRef(0);

  useEffect(() => {
    activeBookKeyRef.current = bookKey;
    setSelectedChapterIdx(0);
    setReaderError('');
    return () => {
      tocAbortRef.current?.abort();
      chAbortRef.current?.abort();
    };
  }, [bookKey]);

  const callJsonGemini = async (promptText, signal) => {
    const key = (userApiKey || '').trim();
    if (!key) throw new Error('Gemini API key set karein (Preferences mein)');
    const res = await fetchWithRetry(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: promptText }] }],
          generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 8192 }
        }),
        signal
      },
      { retries: 2, timeoutMs: 40000, backoffMs: 1100 }
    );
    if (!res.ok) {
      const e = await res.json().catch(() => null);
      throw new Error(e?.error?.message || `HTTP ${res.status}`);
    }
    const json = await res.json();
    return extractJsonSafely(extractGeminiResult(json).text);
  };

  const loadChapterContent = useCallback(async (chapterObj, idx, targetBookKey = bookKey, forceRefresh = false) => {
    if (!chapterObj?.title) return;
    if (!forceRefresh && bookReaderCache[targetBookKey]?.content?.[chapterObj.id]) return;

    chAbortRef.current?.abort();
    const controller = new AbortController();
    chAbortRef.current = controller;
    const reqId = ++chReqIdRef.current;

    setChapterLoading(true);
    setReaderError('');
    try {
      const prompt = `You are a neutral Islamic scholar. Generate a rich, honest, well-structured Hinglish (Roman Hindi/Urdu) study chapter for the book "${meta.title}" by ${meta.author || 'Classical Scholar'}, specifically covering chapter/topic: "${chapterObj.title}".
Return STRICT JSON matching:
{
  "heading": "...",
  "arabicHeading": "...",
  "intro": "2-3 sentence Hinglish intro",
  "sections": [{"title":"...","arabicQuote":"optional short quote or empty string","body":"detailed Hinglish explanation with authentic context and real references if certain (never invent numbers)"}],
  "keyTakeaways": ["...","...","..."],
  "criticalNote": "Honest neutral audit note pointing out strong proofs, weak reports, or cross-tradition disagreements"
}`;
      const parsed = await callJsonGemini(prompt, controller.signal);
      if (reqId !== chReqIdRef.current || activeBookKeyRef.current !== targetBookKey) return;
      setBookReaderCache(prev => ({
        ...prev,
        [targetBookKey]: {
          ...(prev[targetBookKey] || {}),
          content: {
            ...(prev[targetBookKey]?.content || {}),
            [chapterObj.id]: parsed
          }
        }
      }));
      setSelectedChapterIdx(idx);
    } catch (e) {
      if (e?.name === 'AbortError' || reqId !== chReqIdRef.current) return;
      setReaderError(e?.message || 'Chapter load nahi hua');
    } finally {
      if (reqId === chReqIdRef.current && activeBookKeyRef.current === targetBookKey) setChapterLoading(false);
    }
  }, [bookKey, bookReaderCache, meta.author, meta.title, setBookReaderCache, userApiKey]);

  const loadBookToc = useCallback(async (forceRefresh = false) => {
    const targetBookKey = bookKey;
    if (!forceRefresh && bookReaderCache[targetBookKey]?.chapters?.length) {
      const first = bookReaderCache[targetBookKey].chapters[0];
      if (first && !bookReaderCache[targetBookKey]?.content?.[first.id]) {
        await loadChapterContent(first, 0, targetBookKey);
      }
      return;
    }

    tocAbortRef.current?.abort();
    const controller = new AbortController();
    tocAbortRef.current = controller;
    const reqId = ++tocReqIdRef.current;

    setTocLoading(true);
    setReaderError('');
    try {
      const prompt = `Build an authentic Table of Contents (Fihrist) in Hinglish for the Islamic book "${meta.title}" by ${meta.author || 'Classical Scholar'} (${meta.era || ''}).
Return STRICT JSON:
{
  "overview": "Crisp 3-line Hinglish overview of the book's exact scope, historical importance, and neutral note",
  "chapters": [
    {"id": "ch1", "title": "Authentic chapter title", "summary": "1 short line summary"}
  ]
}
Include 8 to 10 real, accurate chapters reflecting the book's actual structure.`;
      const parsed = await callJsonGemini(prompt, controller.signal);
      if (reqId !== tocReqIdRef.current || activeBookKeyRef.current !== targetBookKey) return;
      const list = Array.isArray(parsed?.chapters) && parsed.chapters.length > 0
        ? parsed.chapters.map((c, idx) => ({ id: c.id || `ch${idx + 1}`, title: c.title || `Chapter ${idx + 1}`, summary: c.summary || '' }))
        : (meta.sampleTopics || ['Overview', 'Core Concepts', 'Key Proofs', 'Critical Audit']).map((t, idx) => ({ id: `ch${idx + 1}`, title: t, summary: '' }));
      setBookReaderCache(prev => ({
        ...prev,
        [targetBookKey]: {
          overview: parsed?.overview || meta.uniqueDetail || '',
          chapters: list,
          content: forceRefresh ? {} : (prev[targetBookKey]?.content || {})
        }
      }));
      setSelectedChapterIdx(0);
      await new Promise(r => setTimeout(r, 300));
      if (reqId !== tocReqIdRef.current || activeBookKeyRef.current !== targetBookKey || controller.signal.aborted) return;
      await loadChapterContent(list[0], 0, targetBookKey);
    } catch (e) {
      if (e?.name === 'AbortError' || reqId !== tocReqIdRef.current) return;
      setReaderError(e?.message || 'Fihrist load nahi ho saki');
    } finally {
      if (reqId === tocReqIdRef.current && activeBookKeyRef.current === targetBookKey) setTocLoading(false);
    }
  }, [bookKey, bookReaderCache, loadChapterContent, meta, setBookReaderCache, userApiKey]);

  useEffect(() => {
    loadBookToc(false);
  }, [bookKey]);

  const chapters = cached?.chapters || [];
  const activeChapter = chapters[selectedChapterIdx] || chapters[0];
  const activeContent = activeChapter ? cached?.content?.[activeChapter.id] : null;

  const handleCustomTopic = async () => {
    const t = customTopic.trim();
    if (!t) return;
    const customId = `custom_${t.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24)}_${Date.now().toString(36)}`;
    const chObj = { id: customId, title: t, summary: 'Custom study chapter' };
    const nextIdx = chapters.length;
    setBookReaderCache(prev => ({
      ...prev,
      [bookKey]: {
        overview: prev[bookKey]?.overview || meta.uniqueDetail || '',
        chapters: [...(prev[bookKey]?.chapters || []), chObj],
        content: prev[bookKey]?.content || {}
      }
    }));
    setCustomTopic('');
    setSelectedChapterIdx(nextIdx);
    await loadChapterContent(chObj, nextIdx, bookKey, true);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border ui-border ui-surface p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <SemanticBadge tone="accent">In-Book Study Reader (Hinglish)</SemanticBadge>
            <SemanticBadge tone="muted">{chapters.length || 0} Chapters</SemanticBadge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a href={externalUrl} target="_blank" rel="noopener noreferrer" className="px-2.5 py-1 rounded-lg border ui-border ui-btn-ghost text-[10.5px] font-semibold inline-flex items-center gap-1">
              Archive / PDF <Icon name="external" className="w-3 h-3" />
            </a>
            <button type="button" onClick={() => loadBookToc(true)} disabled={tocLoading} className="px-2.5 py-1 rounded-lg border ui-border ui-btn-ghost text-[10.5px] font-semibold inline-flex items-center gap-1 disabled:opacity-40">
              <Icon name="refresh" className="w-3 h-3" /> Refresh Fihrist
            </button>
          </div>
        </div>
        <p className="text-[11.5px] leading-relaxed ui-muted">
          {cached?.overview || meta.uniqueDetail}
        </p>
      </div>

      {readerError && (
        <div className="rounded-xl border p-3 text-xs flex items-center justify-between gap-2" style={{ backgroundColor: 'var(--err-bg)', borderColor: 'var(--err-border)', color: 'var(--err-text)' }}>
          <span>{readerError}</span>
          <button type="button" onClick={() => loadBookToc(true)} className="px-2.5 py-1 rounded-lg border ui-border ui-surface ui-text font-semibold shrink-0">Retry</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-4 items-start">
        {/* Sticky Fihrist */}
        <aside className="rounded-2xl border ui-border ui-surface p-3 space-y-2.5 lg:sticky lg:top-4 max-h-[70vh] flex flex-col">
          <div className="text-[10px] font-bold uppercase tracking-widest ui-accent px-1">Fihrist (Chapters)</div>
          <div className="flex-1 overflow-y-auto space-y-1 custom-scroll pr-1">
            {tocLoading && chapters.length === 0 && (
              <div className="p-6 text-center space-y-2">
                <div className="w-5 h-5 border-2 border-t-transparent rounded-full animate-spin mx-auto" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
                <div className="text-[11px] ui-muted">Opening {meta.title}...</div>
              </div>
            )}
            {chapters.map((ch, idx) => {
              const active = idx === selectedChapterIdx;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => { setSelectedChapterIdx(idx); loadChapterContent(ch, idx, bookKey); }}
                  className="w-full text-left px-3 py-2 rounded-xl border transition-all"
                  style={active
                    ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--text)' }
                    : { borderColor: 'transparent', color: 'var(--text-2)' }}
                >
                  <div className="text-[11.5px] font-semibold leading-snug">{idx + 1}. {ch.title}</div>
                  {ch.summary && <div className="text-[10px] ui-muted line-clamp-2 mt-0.5">{ch.summary}</div>}
                </button>
              );
            })}
          </div>
          <div className="pt-2 border-t ui-border flex gap-1.5">
            <input
              value={customTopic}
              onChange={e => setCustomTopic(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleCustomTopic()}
              placeholder="Read any custom topic..."
              className="flex-1 min-w-0 rounded-lg border ui-border ui-surface-2 px-2.5 py-1.5 text-[11px] ui-text outline-none"
            />
            <button type="button" onClick={handleCustomTopic} disabled={!customTopic.trim()} className="px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold disabled:opacity-40" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
              Read
            </button>
          </div>
        </aside>

        {/* Chapter Reading Pane */}
        <div className="rounded-2xl border ui-border ui-surface p-5 sm:p-6 space-y-4 min-h-[280px]">
          {(chapterLoading || (tocLoading && !activeContent)) ? (
            <div className="py-16 text-center space-y-2.5">
              <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin mx-auto" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
              <div className="text-xs ui-muted">Reading chapter: {activeChapter?.title || meta.title}...</div>
            </div>
          ) : activeContent ? (
            <div className="space-y-4 fade-in">
              <div className="border-b ui-border pb-3 space-y-1">
                {activeContent.arabicHeading && <p dir="rtl" className="font-arabic-sm text-2xl ui-accent text-right">{activeContent.arabicHeading}</p>}
                <h3 className="text-lg font-bold ui-text">{activeContent.heading || activeChapter?.title}</h3>
                {activeContent.intro && <p className="text-xs leading-relaxed ui-text-2">{activeContent.intro}</p>}
              </div>

              {(activeContent.sections || []).map((sec, sIdx) => (
                <div key={sIdx} className="space-y-2">
                  <h4 className="text-sm font-bold ui-accent">{sec.title}</h4>
                  {sec.arabicQuote && <p dir="rtl" className="font-arabic-sm text-lg text-right ui-text rounded-xl border ui-border ui-surface-2 p-3">{sec.arabicQuote}</p>}
                  <p className="text-[13px] leading-[1.85] ui-text-2 whitespace-pre-wrap">{sec.body}</p>
                </div>
              ))}

              {activeContent.keyTakeaways?.length > 0 && (
                <div className="rounded-xl border ui-border ui-surface-2 p-3.5 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-widest ui-accent">Ahem Nukaat</div>
                  <ul className="list-disc pl-4 space-y-1 text-xs ui-text-2">
                    {activeContent.keyTakeaways.map((kt, kIdx) => <li key={kIdx}>{kt}</li>)}
                  </ul>
                </div>
              )}

              {activeContent.criticalNote && (
                <div className="rounded-xl border p-3.5 text-xs leading-relaxed" style={{ backgroundColor: 'var(--warn-bg)', borderColor: 'var(--warn-border)' }}>
                  <span className="block text-[9.5px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--warn-text)' }}>Neutral Audit Note</span>
                  <span className="ui-text">{activeContent.criticalNote}</span>
                </div>
              )}

              <div className="pt-3 border-t ui-border flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={selectedChapterIdx <= 0}
                  onClick={() => { const n = selectedChapterIdx - 1; setSelectedChapterIdx(n); loadChapterContent(chapters[n], n, bookKey); }}
                  className="px-3 py-1.5 rounded-xl border ui-border ui-btn-ghost text-xs font-semibold disabled:opacity-35 inline-flex items-center gap-1"
                >
                  <Icon name="arrowLeft" className="w-3.5 h-3.5" /> Prev Chapter
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchAudit(`"${meta.title}" (${meta.author}) ke bab "${activeChapter?.title}" par Quran aur Sahih Hadith ke mutabiq neutral audit aur faisla dein.`)}
                  className="px-3 py-1.5 rounded-xl border ui-border ui-btn-ghost text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  <Icon name="sparkle" className="w-3 h-3" /> Audit in Tahqeeq Lab
                </button>
                <button
                  type="button"
                  disabled={selectedChapterIdx >= chapters.length - 1}
                  onClick={() => { const n = selectedChapterIdx + 1; setSelectedChapterIdx(n); loadChapterContent(chapters[n], n, bookKey); }}
                  className="px-3 py-1.5 rounded-xl border ui-border ui-btn-ghost text-xs font-semibold disabled:opacity-35 inline-flex items-center gap-1"
                >
                  Next Chapter <Icon name="arrowRight" className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="py-16 text-center space-y-3">
              <p className="text-xs ui-muted">{activeChapter?.title || 'Chapter choose karein.'}</p>
              <button type="button" onClick={() => activeChapter && loadChapterContent(activeChapter, selectedChapterIdx, bookKey, true)} className="px-4 py-2 rounded-xl text-xs font-bold" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
                Load Chapter Content
              </button>
            </div>
          )}
        </div>
      </div>

      <BookHinglishBox key={`h_${bookKey}`} bookTitle={meta.title} userApiKey={userApiKey} notify={notify} cacheKeyPrefix={bookKey} />
    </div>
  );
};

// --- MAIN APPLICATION ---
function AlMuallimApp() {
  // Navigation
  const [view, setView] = useState('overview'); // 'overview' | 'quran' | 'hadith' | 'tahqeeq' | 'saved'
  const [savedTab, setSavedTab] = useState('quran');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [quickAiOpen, setQuickAiOpen] = useState(false); // Starts CLOSED
  const [mobileChatListOpen, setMobileChatListOpen] = useState(false);
  const [toast, setToast] = useState('');

  const notify = useCallback((msg) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Settings (persisted)
  const [settings, setSettings] = useState(() => readJsonStorage(STORAGE_KEYS.settings, {
    theme: 'obsidian',
    script: 'uthmani',
    fontSize: 38,
    quranLayout: 'cards',
    showUrdu: true,
    showRoman: false,
    autoScroll: false,
    noorMode: false,
    reciterId: RECITERS[0].id,
    playbackRate: 1,
    hifzLoop: false,
    useAiTts: true,
    ttsVoice: TTS_VOICES[0].id
  }));
  const [userApiKey, setUserApiKey] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEYS.apiKey) || DEFAULT_API_KEY; } catch { return DEFAULT_API_KEY; }
  });
  const [apiKeyDraft, setApiKeyDraft] = useState(userApiKey);
  const [clearCacheArmed, setClearCacheArmed] = useState(false);

  // Reciters & Audio Dock
  const [recitersList, setRecitersList] = useState(RECITERS);
  const [showAudioDock, setShowAudioDock] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioStatus, setAudioStatus] = useState('idle');
  const [audioTime, setAudioTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioProgress, setAudioProgress] = useState(0);
  const audioRef = useRef(null);
  const audioUrlsRef = useRef([]);
  const audioAttemptIdxRef = useRef(0);
  const audioPlayingWantedRef = useRef(false);
  const hifzLoopRef = useRef(Boolean(settings.hifzLoop));

  // Bookmarks & Caches
  const [bookmarks, setBookmarks] = useState(() => readJsonStorage(STORAGE_KEYS.bookmarks, { quran: [], sunni: [], shia: [], verdicts: [] }));
  const [hinglishCache, setHinglishCache] = useState(() => readJsonStorage(STORAGE_KEYS.hinglish, {}));
  const [bookReaderCache, setBookReaderCache] = useState(() => readJsonStorage(STORAGE_KEYS.bookReader, {}));
  const [verifiedAyahs, setVerifiedAyahs] = useState(() => readJsonStorage(STORAGE_KEYS.verifiedAyahs, {}));

  // Quran Studio
  const [surahs, setSurahs] = useState([]);
  const [surahSearch, setSurahSearch] = useState('');
  const [surahFilter, setSurahFilter] = useState('all');
  const [activeSurah, setActiveSurah] = useState(null);
  const [quranData, setQuranData] = useState(null);
  const [quranLoading, setQuranLoading] = useState(false);
  const [quranError, setQuranError] = useState('');
  const [ayahJump, setAyahJump] = useState('');
  const [readProgress, setReadProgress] = useState(0);
  const [surahIndexOpen, setSurahIndexOpen] = useState(false);
  const [translatingKey, setTranslatingKey] = useState(null);
  const [fullSurahBusy, setFullSurahBusy] = useState(false);
  const [fullSurahPct, setFullSurahPct] = useState(0);
  const quranScrollRef = useRef(null);
  const surahAbortRef = useRef(null);
  const surahReqIdRef = useRef(0);
  const translateAbortRef = useRef(null);

  // Hadith & Firqah Archive
  const [hadithTab, setHadithTab] = useState('hierarchy'); // 'hierarchy' | 'sunni' | 'shia' | 'branches' | 'translator'
  const [selectedFirqahId, setSelectedFirqahId] = useState(null);
  const [selectedScholarId, setSelectedScholarId] = useState(null);
  const [returnScholarId, setReturnScholarId] = useState(null);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('all');
  const [catalogVisible, setCatalogVisible] = useState(30);

  // Sunni Live Reader
  const [activeSunniBook, setActiveSunniBook] = useState(null);
  const [sunniCache, setSunniCache] = useState({});
  const [sunniLoading, setSunniLoading] = useState(false);
  const [sunniError, setSunniError] = useState('');
  const [sunniSection, setSunniSection] = useState('all');
  const [sunniLookup, setSunniLookup] = useState('');
  const [sunniVisible, setSunniVisible] = useState(25);
  const [sunniLangs, setSunniLangs] = useState({ ar: true, ur: true, en: true });
  const sunniReqIdRef = useRef(0);

  // Shia Live Reader (Thaqalayn merged with curated catalog)
  const [shiaCatalog, setShiaCatalog] = useState(DEFAULT_SHIA_BOOKS);
  const [activeShiaBook, setActiveShiaBook] = useState(null);
  const [shiaCache, setShiaCache] = useState({});
  const [shiaLoading, setShiaLoading] = useState(false);
  const [shiaError, setShiaError] = useState('');
  const [shiaChapter, setShiaChapter] = useState('all');
  const [shiaLookup, setShiaLookup] = useState('');
  const [shiaVisible, setShiaVisible] = useState(25);
  const [shiaLangs, setShiaLangs] = useState({ ar: true, en: true });
  const shiaReqIdRef = useRef(0);

  // Branch/Modern Active Book
  const [activeBranchBook, setActiveBranchBook] = useState(null);

  // AI Sessions & Controls
  const createSession = () => ({ id: `s_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, title: 'New Tahqeeq', pinned: false, updatedAt: Date.now(), messages: [] });
  const [sessions, setSessions] = useState(() => {
    const saved = readJsonStorage(STORAGE_KEYS.sessions, null);
    return Array.isArray(saved) && saved.length > 0 ? saved : [createSession()];
  });
  const [activeSessionId, setActiveSessionId] = useState(() => sessions[0]?.id || '');
  const [sessionSearch, setSessionSearch] = useState('');
  const [renamingId, setRenamingId] = useState(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [deleteArmedId, setDeleteArmedId] = useState(null);

  const [aiMode, setAiMode] = useState('audit');
  const [aiDepth, setAiDepth] = useState('deep');
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [aiQuery, setAiQuery] = useState('');
  const [aiImage, setAiImage] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiElapsed, setAiElapsed] = useState(0);
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editDraft, setEditDraft] = useState('');
  const [copiedKey, setCopiedKey] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const [ttsLoadingId, setTtsLoadingId] = useState(null);
  const [ttsSourceLabel, setTtsSourceLabel] = useState('');

  const aiAbortRef = useRef(null);
  const aiEndRef = useRef(null);
  const quickEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const verifiedAyahsRef = useRef(verifiedAyahs);
  const ayahVerifyQueueRef = useRef([]);
  const ayahQueueBusyRef = useRef(false);
  const ttsAudioRef = useRef(null);
  const ttsCacheRef = useRef(new Map());
  const ttsAbortRef = useRef(null);
  const devanagariCacheRef = useRef(new Map());

  // Derived collections
  const activeThemeVars = THEMES[settings.theme] || THEMES.obsidian;
  const activeReciter = recitersList.find(r => r.id === settings.reciterId) || recitersList[0] || RECITERS[0];
  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0];
  const activeMessages = activeSession?.messages || [];

  const allBooksMap = useMemo(() => {
    const map = new Map();
    SUNNI_BOOKS.forEach(b => map.set(b.id, { ...b, tradition: 'sunni' }));
    shiaCatalog.forEach(b => map.set(b.id, { ...b, tradition: 'shia' }));
    BRANCH_MODERN_BOOKS.forEach(b => map.set(b.id, { ...b, tradition: 'branch' }));
    return map;
  }, [shiaCatalog]);

  const activeBookIsOpen = Boolean(activeSunniBook || activeShiaBook || activeBranchBook);

  // Sync refs & persist to localStorage
  useEffect(() => { verifiedAyahsRef.current = verifiedAyahs; }, [verifiedAyahs]);
  useEffect(() => { hifzLoopRef.current = Boolean(settings.hifzLoop); }, [settings.hifzLoop]);
  useEffect(() => { writeJsonStorage(STORAGE_KEYS.settings, settings); }, [settings]);
  useEffect(() => { writeJsonStorage(STORAGE_KEYS.bookmarks, bookmarks); }, [bookmarks]);
  useEffect(() => { writeJsonStorage(STORAGE_KEYS.sessions, sanitizeSessionsForStorage(sessions)); }, [sessions]);
  useEffect(() => { writeJsonStorage(STORAGE_KEYS.hinglish, hinglishCache); }, [hinglishCache]);
  useEffect(() => { writeJsonStorage(STORAGE_KEYS.bookReader, bookReaderCache); }, [bookReaderCache]);
  useEffect(() => {
    const onlyOk = {};
    Object.entries(verifiedAyahs).forEach(([k, v]) => {
      if (v?.status === 'ok' && v.text) onlyOk[k] = v;
    });
    writeJsonStorage(STORAGE_KEYS.verifiedAyahs, onlyOk);
  }, [verifiedAyahs]);

  // Mount: Load Surah list, Live MP3Quran Reciters, Live Thaqalayn Shia Catalog & Audio Player
  useEffect(() => {
    fetchWithRetry('https://api.alquran.cloud/v1/surah', {}, { retries: 2, timeoutMs: 20000 })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(d => { if (Array.isArray(d?.data)) setSurahs(d.data); })
      .catch(() => {});

    fetchWithRetry('https://www.mp3quran.net/api/v3/reciters?language=eng', {}, { retries: 1, timeoutMs: 18000 })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(data => {
        const raw = Array.isArray(data?.reciters) ? data.reciters : [];
        if (raw.length === 0) return;
        setRecitersList(prev => {
          const seenServers = new Set(prev.map(x => String(x.server || '').replace(/\/+$/, '').toLowerCase()));
          const extras = [];
          raw.forEach(item => {
            const moshaf = (item?.moshaf || []).find(m => Number(m?.surah_total) >= 114 && String(m?.server || '').startsWith('https://'));
            if (!moshaf || !item?.name) return;
            const norm = String(moshaf.server).replace(/\/+$/, '').toLowerCase();
            if (seenServers.has(norm)) return;
            seenServers.add(norm);
            extras.push({
              id: `mp3q_${item.id}_${moshaf.id || 0}`,
              group: 'More Live Qaris',
              name: moshaf.name ? `${item.name} (${String(moshaf.name).split('-')[0].trim().slice(0, 22)})` : item.name,
              server: `${String(moshaf.server).replace(/\/+$/, '')}/`
            });
          });
          return extras.length > 0 ? [...prev, ...extras.sort((a, b) => a.name.localeCompare(b.name))] : prev;
        });
      })
      .catch(() => {});

    fetchWithRetry('https://www.thaqalayn-api.net/api/v2/allbooks', {}, { retries: 2, timeoutMs: 20000 })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(list => {
        if (!Array.isArray(list) || list.length === 0) return;
        setShiaCatalog(prev => {
          const byId = new Map(prev.map(b => [b.id, b]));
          list.forEach(item => {
            const bId = item?.bookId || item?.id;
            if (!bId) return;
            const existing = byId.get(bId);
            if (existing) {
              byId.set(bId, { ...existing, isLive: true, thaqalaynId: bId });
            } else {
              byId.set(bId, {
                id: bId,
                thaqalaynId: bId,
                title: item.BookName || item.bookName || bId.replace(/-/g, ' '),
                author: item.author || 'Classical Shia Scholar',
                category: 'Live Thaqalayn',
                countLabel: item.idRangeMax ? `~${item.idRangeMax}` : 'Live',
                uniqueTag: 'LIVE THAQALAYN API',
                uniqueDetail: `${item.BookName || bId} — live Thaqalayn API par Arabic + English + Rijal grading ke sath.`,
                numberingSystem: 'Thaqalayn #',
                era: 'Classical',
                traditionGroup: 'Shia',
                isLive: true,
                sampleTopics: ['Muqaddimah', 'Core Narrations', 'Rijal Audit']
              });
            }
          });
          return Array.from(byId.values());
        });
      })
      .catch(() => {});

    const audio = new Audio();
    audio.playbackRate = 1;
    audioRef.current = audio;

    const onLoadStart = () => { if (audio.src) setAudioStatus('loading'); };
    const onCanPlay = () => setAudioStatus(audio.paused ? 'idle' : 'playing');
    const onPlay = () => setAudioStatus('playing');
    const onPause = () => { if (!audio.ended) setAudioStatus('idle'); };
    const onTime = () => {
      const t = audio.currentTime || 0;
      const d = audio.duration || 0;
      setAudioTime(t);
      setAudioProgress(d > 0 ? (t / d) * 100 : 0);
    };
    const onMeta = () => setAudioDuration(audio.duration || 0);
    const onEnd = () => {
      if (hifzLoopRef.current) {
        audio.currentTime = 0;
        audio.play().catch(() => { setIsPlaying(false); setAudioStatus('idle'); });
      } else {
        setIsPlaying(false);
        setAudioStatus('idle');
      }
    };
    const onErr = () => {
      const nextIdx = audioAttemptIdxRef.current + 1;
      const fallbackUrl = audioUrlsRef.current[nextIdx];
      if (fallbackUrl) {
        audioAttemptIdxRef.current = nextIdx;
        audio.src = fallbackUrl;
        audio.load();
        if (audioPlayingWantedRef.current) {
          audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
        }
        return;
      }
      setIsPlaying(false);
      setAudioStatus('error');
    };

    audio.addEventListener('loadstart', onLoadStart);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('ended', onEnd);
    audio.addEventListener('error', onErr);

    const cachedTts = ttsCacheRef.current;
    return () => {
      audio.pause();
      audio.removeEventListener('loadstart', onLoadStart);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('ended', onEnd);
      audio.removeEventListener('error', onErr);
      if (ttsAudioRef.current) ttsAudioRef.current.pause();
      ttsAbortRef.current?.abort();
      aiAbortRef.current?.abort();
      surahAbortRef.current?.abort();
      translateAbortRef.current?.abort();
      cachedTts.forEach(url => { try { URL.revokeObjectURL(url); } catch {} });
    };
  }, []);

  // Live elapsed timer during AI generation
  useEffect(() => {
    if (!aiLoading) { setAiElapsed(0); return; }
    const start = Date.now();
    const id = setInterval(() => setAiElapsed(Math.floor((Date.now() - start) / 1000)), 500);
    return () => clearInterval(id);
  }, [aiLoading]);

  // Smooth auto-scroll on Quran reading when enabled
  useEffect(() => {
    if (!settings.autoScroll || !isPlaying || view !== 'quran') return;
    const t = setInterval(() => {
      if (quranScrollRef.current) quranScrollRef.current.scrollTop += 1;
    }, 55);
    return () => clearInterval(t);
  }, [settings.autoScroll, isPlaying, view]);

  // Auto-scroll AI chat
  useEffect(() => {
    if (view === 'tahqeeq' && aiEndRef.current) aiEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    if (quickAiOpen && quickEndRef.current) quickEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeMessages.length, aiLoading, view, quickAiOpen]);

  // Keyboard shortcuts (Ctrl+K / Cmd+K & Escape)
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen(o => !o);
        setCmdQuery('');
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setSettingsOpen(false);
        setQuickAiOpen(false);
        setSurahIndexOpen(false);
        setMobileChatListOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // --- QURAN LOADER & CONTROLS ---
  const handleQuranScroll = () => {
    const el = quranScrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    setReadProgress(max > 0 ? Math.min(100, Math.max(0, (el.scrollTop / max) * 100)) : 0);
  };

  const loadSurah = useCallback(async (surahObj, targetAyah = null) => {
    if (!surahObj?.number) return;
    translateAbortRef.current?.abort();
    surahAbortRef.current?.abort();
    const controller = new AbortController();
    surahAbortRef.current = controller;
    const reqId = ++surahReqIdRef.current;

    setView('quran');
    setActiveSurah(surahObj);
    setShowAudioDock(true);
    setSurahIndexOpen(false);
    setQuranLoading(true);
    setQuranError('');
    setQuranData(null);
    setReadProgress(0);

    if (audioRef.current) {
      const urls = getSurahAudioUrls(activeReciter, surahObj.number);
      audioUrlsRef.current = urls;
      audioAttemptIdxRef.current = 0;
      audioPlayingWantedRef.current = false;
      audioRef.current.pause();
      audioRef.current.src = urls[0] || '';
      audioRef.current.playbackRate = settings.playbackRate || 1;
      setIsPlaying(false);
      setAudioStatus('idle');
      setAudioTime(0);
      setAudioDuration(0);
      setAudioProgress(0);
    }

    try {
      const res = await fetchWithRetry(
        `https://api.alquran.cloud/v1/surah/${surahObj.number}/editions/quran-uthmani,ur.maududi,en.transliteration`,
        { signal: controller.signal },
        { retries: 2, timeoutMs: 25000 }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      if (reqId !== surahReqIdRef.current) return;
      if (!Array.isArray(d?.data) || !d.data[0]?.ayahs) throw new Error('Invalid Surah response');
      setQuranData({
        ar: d.data[0].ayahs,
        ur: d.data[1]?.ayahs || [],
        en: d.data[2]?.ayahs || []
      });
      setTimeout(() => {
        if (reqId !== surahReqIdRef.current) return;
        if (targetAyah) {
          const el = document.getElementById(`ayah-card-${targetAyah}`);
          if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
        }
        if (quranScrollRef.current) quranScrollRef.current.scrollTop = 0;
      }, 120);
    } catch (e) {
      if (e?.name === 'AbortError' || reqId !== surahReqIdRef.current) return;
      setQuranError(`Surah load nahi ho saki (${e?.message || 'network error'}).`);
    } finally {
      if (reqId === surahReqIdRef.current) {
        surahAbortRef.current = null;
        setQuranLoading(false);
      }
    }
  }, [activeReciter, settings.playbackRate]);

  const openSurahByNumber = useCallback((surahNum, targetAyah = null) => {
    const sNum = Number(surahNum);
    const match = surahs.find(s => s.number === sNum);
    if (match) {
      loadSurah(match, targetAyah);
      setQuickAiOpen(false);
    } else if (sNum >= 1 && sNum <= 114) {
      loadSurah({ number: sNum, englishName: `Surah ${sNum}`, name: `سورة ${sNum}`, numberOfAyahs: 0, revelationType: '' }, targetAyah);
      setQuickAiOpen(false);
    }
  }, [surahs, loadSurah]);

  const handleReciterChange = (reciterId) => {
    const rec = recitersList.find(r => r.id === reciterId) || recitersList[0] || RECITERS[0];
    setSettings(prev => ({ ...prev, reciterId: rec.id }));
    if (activeSurah && audioRef.current) {
      const wasPlaying = isPlaying;
      const t = audioRef.current.currentTime || 0;
      const urls = getSurahAudioUrls(rec, activeSurah.number);
      audioUrlsRef.current = urls;
      audioAttemptIdxRef.current = 0;
      audioPlayingWantedRef.current = wasPlaying;
      audioRef.current.src = urls[0] || '';
      audioRef.current.currentTime = t;
      audioRef.current.playbackRate = settings.playbackRate || 1;
      setAudioStatus(wasPlaying ? 'loading' : 'idle');
      if (wasPlaying) {
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => { setIsPlaying(false); setAudioStatus('error'); });
      }
      notify(`Qari: ${rec.name}`);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current || !activeSurah) return;
    if (!audioRef.current.src) {
      const urls = getSurahAudioUrls(activeReciter, activeSurah.number);
      audioUrlsRef.current = urls;
      audioAttemptIdxRef.current = 0;
      audioRef.current.src = urls[0] || '';
    }
    if (isPlaying) {
      audioPlayingWantedRef.current = false;
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioPlayingWantedRef.current = true;
      setAudioStatus('loading');
      audioRef.current.play()
        .then(() => { setIsPlaying(true); setAudioStatus('playing'); })
        .catch(() => {
          setIsPlaying(false);
          notify('Audio load nahi hua — doosra Qari try karein');
        });
    }
  };

  const handleSpeedChange = (rate) => {
    setSettings(p => ({ ...p, playbackRate: rate }));
    if (audioRef.current) audioRef.current.playbackRate = rate;
  };

  // --- HINGLISH TRANSLATION ENGINE ---
  const callSimpleGeminiText = async (promptText, signal = undefined) => {
    const key = (userApiKey || '').trim();
    if (!key) throw new Error('API key missing');
    const res = await fetchWithRetry(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: promptText }] }],
          generationConfig: { maxOutputTokens: 8192 }
        }),
        signal
      },
      { retries: 2, timeoutMs: 38000, backoffMs: 1100 }
    );
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.error?.message || `HTTP ${res.status}`);
    }
    const json = await res.json();
    return extractGeminiResult(json).text;
  };

  const translateSingleHinglish = async (cacheKey, text, label = '') => {
    if (!text) return;
    if (hinglishCache[cacheKey]) { notify('Already translated (cached)'); return; }
    setTranslatingKey(cacheKey);
    try {
      const chunks = chunkTextSmart(text, 1800);
      const parts = [];
      for (let i = 0; i < chunks.length; i++) {
        const prompt = `Translate "${label}" COMPLETELY (no skipping, no shortening) into clear, natural Hinglish (Roman Hindi/Urdu in Latin script). Output ONLY the Hinglish translation:\n\n${chunks[i]}`;
        parts.push(await callSimpleGeminiText(prompt));
      }
      setHinglishCache(prev => ({ ...prev, [cacheKey]: parts.join('\n\n') }));
      notify('Hinglish tarjuma saved!');
    } catch (e) {
      notify(e?.message || 'Translation failed');
    } finally {
      setTranslatingKey(null);
    }
  };

  const translateFullSurahHinglish = async () => {
    if (!activeSurah || !quranData?.ar?.length) return;
    if (fullSurahBusy) {
      translateAbortRef.current?.abort();
      setFullSurahBusy(false);
      return;
    }
    const key = (userApiKey || '').trim();
    if (!key) { notify('API key set karein'); return; }

    const items = quranData.ar.map((a, idx) => ({
      id: `q:${activeSurah.number}:${a.numberInSurah}`,
      label: `${activeSurah.englishName} ${a.numberInSurah}`,
      arabic: a.text,
      refText: quranData.ur?.[idx]?.text || a.text
    })).filter(it => !hinglishCache[it.id]);

    if (items.length === 0) { notify('Poori Surah pehle se Hinglish mein cached hai!'); return; }

    const controller = new AbortController();
    translateAbortRef.current = controller;
    setFullSurahBusy(true);
    setFullSurahPct(0);

    let done = 0;
    try {
      for (let start = 0; start < items.length; start += 10) {
        if (controller.signal.aborted) break;
        const wave = items.slice(start, start + 10);
        const longOnes = wave.filter(w => w.refText.length > 900);
        const normalWave = wave.filter(w => w.refText.length <= 900);

        const batchUpdates = {};
        if (normalWave.length > 0) {
          const payload = normalWave.map(it => ({ id: it.id, label: it.label, text: it.refText || it.arabic }));
          const res = await fetchWithRetry(
            `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
              body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: `Translate every Ayat COMPLETELY into clear Hinglish (Roman Hindi/Urdu in Latin script). Return STRICT JSON array: [{"id":"...","hinglish":"..."}].\n${JSON.stringify(payload)}` }] }],
                generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 8192 }
              }),
              signal: controller.signal
            },
            { retries: 2, timeoutMs: 42000, backoffMs: 1100 }
          );
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const json = await res.json();
          const arr = extractJsonSafely(extractGeminiResult(json).text);
          if (Array.isArray(arr)) {
            arr.forEach(o => { if (o?.id && o?.hinglish) batchUpdates[o.id] = o.hinglish; });
          }
        }
        for (const longItem of longOnes) {
          if (controller.signal.aborted) break;
          const chunks = chunkTextSmart(longItem.refText, 1600);
          const out = [];
          for (const ch of chunks) {
            out.push(await callSimpleGeminiText(`Translate completely into clear Hinglish:\n\n${ch}`, controller.signal));
          }
          batchUpdates[longItem.id] = out.join(' ');
        }
        if (Object.keys(batchUpdates).length > 0) {
          setHinglishCache(prev => ({ ...prev, ...batchUpdates }));
        }
        done += wave.length;
        setFullSurahPct(Math.round((done / items.length) * 100));
        if (start + 10 < items.length) await new Promise(r => setTimeout(r, 250));
      }
      if (!controller.signal.aborted) notify(`${activeSurah.englishName} Hinglish mein save ho gayi!`);
    } catch (e) {
      if (e?.name !== 'AbortError') notify(`Batch stop hua: ${e?.message || 'error'}`);
    } finally {
      if (translateAbortRef.current === controller) translateAbortRef.current = null;
      setFullSurahBusy(false);
    }
  };

  // --- LIVE SUNNI & SHIA HADITH LOADERS ---
  const loadSunniBook = async (meta) => {
    setActiveShiaBook(null);
    setActiveBranchBook(null);
    setActiveSunniBook(meta);
    setSunniSection('all');
    setSunniLookup('');
    setSunniVisible(25);
    setSunniError('');

    if (!meta.isLive || !meta.editions) return;
    if (sunniCache[meta.id]?.hadiths?.length) return;

    const reqId = ++sunniReqIdRef.current;
    const fetchEdition = async (ed) => {
      const base = `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${ed}`;
      try {
        const r1 = await fetchWithRetry(`${base}.min.json`, {}, { retries: 2, timeoutMs: 32000 });
        if (r1.ok) return r1.json();
      } catch {}
      const r2 = await fetchWithRetry(`${base}.json`, {}, { retries: 2, timeoutMs: 35000 });
      if (!r2.ok) throw new Error(`Edition ${ed} unavailable`);
      return r2.json();
    };

    setSunniLoading(true);
    try {
      const [arJson, enJson, urJson] = await Promise.all([
        fetchEdition(meta.editions.ar),
        fetchEdition(meta.editions.en).catch(() => null),
        fetchEdition(meta.editions.ur).catch(() => null)
      ]);
      if (reqId !== sunniReqIdRef.current) return;

      const enMap = new Map((enJson?.hadiths || []).map(h => [String(h.hadithnumber), h]));
      const urMap = new Map((urJson?.hadiths || []).map(h => [String(h.hadithnumber), h]));
      const rawSections = enJson?.metadata?.sections || arJson?.metadata?.sections || {};
      const sections = Object.entries(rawSections)
        .filter(([, name]) => Boolean(String(name || '').trim()))
        .map(([num, name]) => ({ num: String(num), name: String(name) }));

      const merged = (arJson?.hadiths || []).map(h => {
        const num = String(h.hadithnumber);
        const enH = enMap.get(num);
        const urH = urMap.get(num);
        const grades = enH?.grades || h.grades || [];
        return {
          hadithnumber: num,
          arabicnumber: h.arabicnumber ? String(h.arabicnumber) : '',
          bookNum: String(h.reference?.book ?? enH?.reference?.book ?? ''),
          inBookNum: String(h.reference?.hadith ?? enH?.reference?.hadith ?? ''),
          arabic: cleanText(h.text),
          english: cleanText(enH?.text || ''),
          urdu: cleanText(urH?.text || ''),
          grades
        };
      });
      setSunniCache(prev => ({ ...prev, [meta.id]: { sections, hadiths: merged } }));
    } catch (e) {
      if (reqId === sunniReqIdRef.current) setSunniError(`${meta.title} CDN se load nahi ho saki (${e?.message || 'network'}).`);
    } finally {
      if (reqId === sunniReqIdRef.current) setSunniLoading(false);
    }
  };

  const loadShiaBook = async (meta) => {
    setActiveSunniBook(null);
    setActiveBranchBook(null);
    setActiveShiaBook(meta);
    setShiaChapter('all');
    setShiaLookup('');
    setShiaVisible(25);
    setShiaError('');

    const bookId = meta.thaqalaynId || meta.id;
    if (!meta.isLive) return;
    if (shiaCache[bookId]?.hadiths?.length) return;

    const reqId = ++shiaReqIdRef.current;
    setShiaLoading(true);
    try {
      let arr = [];
      const rV2 = await fetchWithRetry(`https://www.thaqalayn-api.net/api/v2/${encodeURIComponent(bookId)}`, {}, { retries: 2, timeoutMs: 26000 });
      if (rV2.ok) {
        const json = await rV2.json();
        arr = Array.isArray(json) ? json : (Array.isArray(json?.data) ? json.data : []);
      } else {
        const rV3 = await fetchWithRetry(`https://www.thaqalayn-api.net/api/v3/${encodeURIComponent(bookId)}?page=1&limit=100`, {}, { retries: 1, timeoutMs: 24000 });
        if (!rV3.ok) throw new Error(`HTTP ${rV3.status}`);
        const json = await rV3.json();
        arr = Array.isArray(json?.data) ? json.data : (Array.isArray(json) ? json : []);
      }
      if (reqId !== shiaReqIdRef.current) return;

      const chaptersSet = new Set();
      const normalized = arr.map((h, i) => {
        const ch = h.chapter || h.category || 'General';
        chaptersSet.add(ch);
        return {
          id: String(h.id || i + 1),
          chapter: ch,
          arabic: cleanText(h.arabicText || h.arabic || ''),
          english: cleanText(h.englishText || h.english || ''),
          majlisiGrading: h.majlisiGrading || '',
          mohseniGrading: h.mohseniGrading || '',
          url: h.URL || ''
        };
      });
      setShiaCache(prev => ({ ...prev, [bookId]: { chapters: Array.from(chaptersSet), hadiths: normalized } }));
    } catch (e) {
      if (reqId === shiaReqIdRef.current) setShiaError(`Live Thaqalayn fetch fail (${e?.message || 'CORS/network'}). Neeche In-Book Study Reader se padh sakte hain.`);
    } finally {
      if (reqId === shiaReqIdRef.current) setShiaLoading(false);
    }
  };

  const openAnyBook = (meta, fromScholarId = null) => {
    setReturnScholarId(fromScholarId);
    setView('hadith');
    if (meta.tradition === 'shia' || meta.traditionGroup === 'Shia') {
      setHadithTab('shia');
      loadShiaBook(meta);
    } else if (meta.tradition === 'branch' || meta.traditionGroup === 'Branch') {
      setHadithTab('branches');
      setActiveSunniBook(null);
      setActiveShiaBook(null);
      setActiveBranchBook(meta);
    } else {
      setHadithTab('sunni');
      loadSunniBook(meta);
    }
  };

  const closeActiveBook = () => {
    setActiveSunniBook(null);
    setActiveShiaBook(null);
    setActiveBranchBook(null);
    if (returnScholarId) {
      setHadithTab('hierarchy');
      setSelectedScholarId(returnScholarId);
      setReturnScholarId(null);
    }
  };

  // --- LIVE AYAH VERIFICATION QUEUE ---
  const processAyahVerifyQueue = useCallback(async () => {
    if (ayahQueueBusyRef.current) return;
    ayahQueueBusyRef.current = true;
    while (ayahVerifyQueueRef.current.length > 0) {
      const { sNum, aNum, key } = ayahVerifyQueueRef.current.shift();
      if (verifiedAyahsRef.current[key]?.status === 'ok') continue;
      setVerifiedAyahs(prev => ({ ...prev, [key]: { status: 'loading' } }));
      try {
        const res = await fetchWithRetry(`https://api.alquran.cloud/v1/ayah/${sNum}:${aNum}/quran-uthmani`, {}, { retries: 2, timeoutMs: 18000, backoffMs: 650 });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const text = json?.data?.text;
        if (!text) throw new Error('Empty verse');
        setVerifiedAyahs(prev => ({ ...prev, [key]: { status: 'ok', text } }));
      } catch {
        setVerifiedAyahs(prev => ({ ...prev, [key]: { status: 'error' } }));
      }
      await new Promise(r => setTimeout(r, 140));
    }
    ayahQueueBusyRef.current = false;
  }, []);

  const verifyAyahLive = useCallback((surahNum, ayahNum) => {
    const sNum = Number(surahNum);
    const aNum = Number(ayahNum);
    if (!Number.isInteger(sNum) || !Number.isInteger(aNum) || sNum < 1 || sNum > 114 || aNum < 1) return;
    const key = `${sNum}:${aNum}`;
    if (verifiedAyahsRef.current[key]?.status === 'ok' || verifiedAyahsRef.current[key]?.status === 'loading') return;
    if (ayahVerifyQueueRef.current.some(item => item.key === key)) return;
    ayahVerifyQueueRef.current.push({ sNum, aNum, key });
    processAyahVerifyQueue();
  }, [processAyahVerifyQueue]);

  // --- GEMINI TAHQEEQ AI ENGINE ---
  const updateSessionMessages = (sessionId, updater) => {
    setSessions(prev => prev.map(s => (s.id === sessionId ? { ...s, messages: updater(s.messages), updatedAt: Date.now() } : s)));
  };

  const runGeminiTurn = async ({ sessionId, historyForApi, promptText, imageObj, modeOverride, targetAiMsgId = null, modifyInstruction = '' }) => {
    const key = (userApiKey || '').trim();
    if (!key) {
      updateSessionMessages(sessionId, msgs => [...msgs, { id: `a_${Date.now()}`, role: 'ai', activeVersion: 0, versions: [{ isError: true, text: 'API key set nahi hai — Preferences mein jaakar Gemini API key add karein.' }] }]);
      return;
    }

    aiAbortRef.current?.abort();
    const controller = new AbortController();
    aiAbortRef.current = controller;
    setAiLoading(true);

    const activeMode = modeOverride || aiMode;
    const finalPrompt = modifyInstruction ? `${promptText}\n\n[MODIFICATION INSTRUCTION]: ${modifyInstruction}` : promptText;
    const contentsPayload = buildGeminiContents(historyForApi, finalPrompt, imageObj);
    const fullSystemPrompt = `${SYSTEM_PROMPT_BASE}\n${MODE_PROMPTS[activeMode] || MODE_PROMPTS.audit}`;

    const sendReq = async (useSchema, useThinking, useSearchTool) => {
      const generationConfig = { maxOutputTokens: 16384 };
      if (useSchema) {
        generationConfig.responseMimeType = 'application/json';
        generationConfig.responseSchema = TAHQEEQ_SCHEMA;
      }
      if (useThinking) {
        generationConfig.thinkingConfig = { thinkingLevel: aiDepth === 'deep' ? 'HIGH' : 'MEDIUM' };
      }
      const body = {
        contents: contentsPayload,
        systemInstruction: { parts: [{ text: fullSystemPrompt }] },
        generationConfig
      };
      if (useSearchTool) body.tools = [{ googleSearch: {} }];
      return fetchWithRetry(
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify(body),
          signal: controller.signal
        },
        { retries: 2, timeoutMs: 65000, backoffMs: 1300 }
      );
    };

    try {
      let res = await sendReq(true, true, useWebSearch);
      if (res.status === 400) {
        const errJ = await res.clone().json().catch(() => null);
        const em = (errJ?.error?.message || '').toLowerCase();
        if (em.includes('tool') || em.includes('search') || em.includes('grounding')) {
          res = await sendReq(true, true, false);
        } else if (em.includes('thinking')) {
          res = await sendReq(true, false, useWebSearch);
        } else if (em.includes('schema') || em.includes('response') || em.includes('token')) {
          res = await sendReq(false, false, false);
        }
      }

      if (!res.ok) {
        const errPayload = await res.json().catch(() => null);
        const detail = errPayload?.error?.message || `HTTP ${res.status}`;
        let msg = `API error (${res.status}): ${detail}`;
        if (res.status === 401 || res.status === 403) msg += '\n\nGoogle AI Studio mein API key restrictions aur verification check karein.';
        else if (res.status === 429) msg = `Rate limit (429): ${detail}. Kuch second baad Retry karein.`;
        const errVer = { isError: true, text: msg, mode: activeMode };
        if (targetAiMsgId) {
          updateSessionMessages(sessionId, msgs => msgs.map(m => m.id === targetAiMsgId ? { ...m, versions: [...m.versions, errVer], activeVersion: m.versions.length } : m));
        } else {
          updateSessionMessages(sessionId, msgs => [...msgs, { id: `a_${Date.now()}`, role: 'ai', activeVersion: 0, versions: [errVer] }]);
        }
        return;
      }

      const json = await res.json();
      const { text: rawText, groundingLinks } = extractGeminiResult(json);
      const parsed = parseTahqeeqJson(rawText);
      const newVer = parsed
        ? { data: parsed, rawText, groundingLinks, mode: activeMode, isError: false }
        : { text: rawText || 'Jawab nahi mila — dubara try karein.', rawText, groundingLinks, mode: activeMode, isError: !rawText };

      if (targetAiMsgId) {
        updateSessionMessages(sessionId, msgs => msgs.map(m => m.id === targetAiMsgId ? { ...m, versions: [...m.versions, newVer], activeVersion: m.versions.length } : m));
      } else {
        updateSessionMessages(sessionId, msgs => [...msgs, { id: `a_${Date.now()}`, role: 'ai', activeVersion: 0, versions: [newVer] }]);
      }

      if (parsed?.quranRefs?.length) {
        parsed.quranRefs.slice(0, 8).forEach(qr => verifyAyahLive(qr.surahNum, qr.ayahNum));
      }
    } catch (e) {
      if (e?.name === 'AbortError') {
        notify('Generation stopped');
      } else {
        const errVer = { isError: true, text: `Network error: ${e?.message || 'Dobara koshish karein'}`, mode: activeMode };
        if (targetAiMsgId) {
          updateSessionMessages(sessionId, msgs => msgs.map(m => m.id === targetAiMsgId ? { ...m, versions: [...m.versions, errVer], activeVersion: m.versions.length } : m));
        } else {
          updateSessionMessages(sessionId, msgs => [...msgs, { id: `a_${Date.now()}`, role: 'ai', activeVersion: 0, versions: [errVer] }]);
        }
      }
    } finally {
      if (aiAbortRef.current === controller) aiAbortRef.current = null;
      setAiLoading(false);
    }
  };

  const askAI = async (overrideText = null, modeOverride = null, openLab = false) => {
    const q = (typeof overrideText === 'string' ? overrideText : aiQuery).trim();
    if (!q || aiLoading) return;
    if (openLab) { setView('tahqeeq'); setQuickAiOpen(false); }

    const sId = activeSession?.id;
    if (!sId) return;

    const historySnapshot = activeSession.messages || [];
    const imgSnapshot = typeof overrideText === 'string' ? null : aiImage;
    if (typeof overrideText !== 'string') { setAiQuery(''); setAiImage(null); }

    const userMsg = { id: `u_${Date.now()}`, role: 'user', text: q, ...(imgSnapshot ? { image: imgSnapshot } : {}) };
    setSessions(prev => prev.map(s => {
      if (s.id !== sId) return s;
      const newTitle = s.messages.length === 0 ? q.slice(0, 42) : s.title;
      return { ...s, title: newTitle, messages: [...s.messages, userMsg], updatedAt: Date.now() };
    }));

    await runGeminiTurn({ sessionId: sId, historyForApi: historySnapshot, promptText: q, imageObj: imgSnapshot, modeOverride });
  };

  const handleEditSaveRun = async (msgIdx) => {
    const newText = editDraft.trim();
    if (!newText || !activeSession || aiLoading) return;
    const historyBefore = activeSession.messages.slice(0, msgIdx);
    const updatedUser = { ...activeSession.messages[msgIdx], text: newText };
    setEditingMsgId(null);
    setEditDraft('');
    updateSessionMessages(activeSession.id, () => [...historyBefore, updatedUser]);
    await runGeminiTurn({ sessionId: activeSession.id, historyForApi: historyBefore, promptText: newText });
  };

  const handleRegenerate = async (aiMsgIdx, modifyInstruction = '') => {
    if (!activeSession || aiLoading) return;
    const aiMsg = activeSession.messages[aiMsgIdx];
    const prevUser = [...activeSession.messages.slice(0, aiMsgIdx)].reverse().find(m => m.role === 'user');
    if (!aiMsg || !prevUser) return;
    const historyBefore = activeSession.messages.slice(0, Math.max(0, aiMsgIdx - 1));
    await runGeminiTurn({
      sessionId: activeSession.id,
      historyForApi: historyBefore,
      promptText: prevUser.text,
      imageObj: prevUser.image || null,
      targetAiMsgId: aiMsg.id,
      modifyInstruction
    });
  };

  const switchAiVersion = (msgId, delta) => {
    if (!activeSession) return;
    updateSessionMessages(activeSession.id, msgs => msgs.map(m => {
      if (m.id !== msgId) return m;
      const next = Math.max(0, Math.min((m.versions?.length || 1) - 1, (m.activeVersion || 0) + delta));
      return { ...m, activeVersion: next };
    }));
  };

  const handleNewChat = () => {
    const ns = createSession();
    setSessions(prev => [ns, ...prev]);
    setActiveSessionId(ns.id);
    setMobileChatListOpen(false);
  };

  const handleExportSessionMd = () => {
    if (!activeSession || activeSession.messages.length === 0) return;
    const md = activeSession.messages.map(m => {
      if (m.role === 'user') return `## User\n${m.text}`;
      const ver = m.versions?.[m.activeVersion || 0] || {};
      return formatReportMarkdown(ver.data, ver.rawText || ver.text || '');
    }).join('\n\n---\n\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeSession.title.replace(/[^a-z0-9]/gi, '_').slice(0, 32) || 'tahqeeq'}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.split(',')[1] || '';
      setAiImage({ name: file.name, mimeType: file.type || 'image/jpeg', base64, dataUrl });
      notify(`Attached: ${file.name}`);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleMic = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { notify('Voice mic is browser mein supported nahi'); return; }
    if (isListening) { recognitionRef.current?.stop(); setIsListening(false); return; }
    const rec = new SR();
    rec.lang = 'hi-IN';
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const txt = ev.results?.[0]?.[0]?.transcript || '';
      if (txt) setAiQuery(prev => (prev ? `${prev} ${txt}` : txt));
    };
    rec.onend = () => setIsListening(false);
    rec.onerror = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  // --- CLEAR HINGLISH AI AUDIO (Devanagari -> Gemini 3.8 Flash-Lite TTS / 3.8 Flash TTS -> hi-IN fallback) ---
  const stopAllSpeech = () => {
    ttsAbortRef.current?.abort();
    ttsAbortRef.current = null;
    if (ttsAudioRef.current) { ttsAudioRef.current.pause(); ttsAudioRef.current = null; }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setTtsLoadingId(null);
    setSpeakingMsgId(null);
    setTtsSourceLabel('');
  };

  const pickHindiBrowserVoice = () => new Promise((resolve) => {
    if (!window.speechSynthesis) { resolve(null); return; }
    const findVoice = (list) => list.find(v => /hi[-_]?in/i.test(v.lang))
      || list.find(v => /^hi\b/i.test(v.lang) || /hindi|हिन्दी/i.test(v.name))
      || list.find(v => /^ur\b/i.test(v.lang) || /urdu/i.test(v.name))
      || null;
    const immediate = window.speechSynthesis.getVoices();
    if (immediate.length > 0) { resolve(findVoice(immediate)); return; }
    const timer = setTimeout(() => resolve(null), 900);
    window.speechSynthesis.onvoiceschanged = () => {
      clearTimeout(timer);
      resolve(findVoice(window.speechSynthesis.getVoices()));
    };
  });

  const toSpokenDevanagari = async (msgId, rawText, signal) => {
    if (devanagariCacheRef.current.has(msgId)) return devanagariCacheRef.current.get(msgId);
    const clean = cleanTextForSpeech(rawText).slice(0, 950);
    if (!clean) return '';
    if ((clean.match(/[\u0900-\u097F]/g) || []).length > clean.length * 0.35) {
      devanagariCacheRef.current.set(msgId, clean);
      return clean;
    }
    const prompt = `Convert this Hinglish (Roman Hindi/Urdu) Islamic explanation into natural, smooth, easy-to-speak DEVANAGARI HINDI script for Text-to-Speech narration so an Indian speaker pronounces every word accurately (e.g., "sahi" -> "सही", "galat" -> "गलत", "faisla" -> "फ़ैसला", "hadith" -> "हदीस", "Surah" -> "सूरह", "Quran" -> "क़ुरआन", "kyunki" -> "क्योंकि"). Output ONLY the plain Devanagari text (no notes, no quotes, no headings, no instructions).\n\nText:\n${clean}`;
    const devText = (await callSimpleGeminiText(prompt, signal)).trim();
    const finalText = cleanTextForSpeech(devText) || clean;
    devanagariCacheRef.current.set(msgId, finalText);
    return finalText;
  };

  const requestGeminiTtsUrl = async (spokenText, voiceName, signal) => {
    const key = (userApiKey || '').trim();
    if (!key) throw new Error('API key missing');
    const tryModel = async (modelId) => {
      const res = await fetchWithRetry(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: spokenText }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
            }
          }),
          signal
        },
        { retries: 1, timeoutMs: 32000, backoffMs: 900 }
      );
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.error?.message || `TTS HTTP ${res.status}`);
      }
      const payload = await res.json();
      const audioPart = (payload?.candidates?.[0]?.content?.parts || []).find(p => p?.inlineData?.data);
      if (!audioPart) throw new Error('No audio returned');
      return base64AudioToWavBlobUrl(audioPart.inlineData.data, audioPart.inlineData.mimeType || 'audio/wav');
    };
    try {
      return await tryModel(TTS_MODEL);
    } catch (e) {
      if (e?.name === 'AbortError') throw e;
      return await tryModel(TTS_FALLBACK_MODEL);
    }
  };

  const toggleSpeak = async (msgId, text) => {
    if (speakingMsgId === msgId || ttsLoadingId === msgId) { stopAllSpeech(); return; }
    stopAllSpeech();
    const cleaned = cleanTextForSpeech(text);
    if (!cleaned) return;

    const voiceName = settings.ttsVoice || TTS_VOICES[0].id;
    const cacheKey = `${msgId}:${voiceName}`;

    if (ttsCacheRef.current.has(cacheKey)) {
      const a = new Audio(ttsCacheRef.current.get(cacheKey));
      ttsAudioRef.current = a;
      setSpeakingMsgId(msgId);
      setTtsSourceLabel('AI Hindi Voice');
      a.onended = () => { setSpeakingMsgId(null); setTtsSourceLabel(''); };
      a.onerror = () => { setSpeakingMsgId(null); setTtsSourceLabel(''); };
      a.play().catch(() => { setSpeakingMsgId(null); setTtsSourceLabel(''); notify('Audio play blocked — dubara click karein'); });
      return;
    }

    const controller = new AbortController();
    ttsAbortRef.current = controller;
    setTtsLoadingId(msgId);

    let spokenDevanagari = cleaned.slice(0, 900);
    try {
      spokenDevanagari = await toSpokenDevanagari(msgId, cleaned, controller.signal);
      if (settings.useAiTts !== false) {
        const blobUrl = await requestGeminiTtsUrl(spokenDevanagari, voiceName, controller.signal);
        if (controller.signal.aborted) { URL.revokeObjectURL(blobUrl); return; }
        ttsCacheRef.current.set(cacheKey, blobUrl);
        const a = new Audio(blobUrl);
        ttsAudioRef.current = a;
        setTtsLoadingId(null);
        setSpeakingMsgId(msgId);
        setTtsSourceLabel(`AI Voice (${voiceName})`);
        a.onended = () => { setSpeakingMsgId(null); setTtsSourceLabel(''); };
        a.onerror = () => { setSpeakingMsgId(null); setTtsSourceLabel(''); };
        await a.play();
        return;
      }
    } catch (e) {
      if (e?.name === 'AbortError') return;
    } finally {
      if (ttsAbortRef.current === controller) {
        ttsAbortRef.current = null;
        setTtsLoadingId(null);
      }
    }

    if (!window.speechSynthesis) { notify('Audio TTS is browser mein supported nahi'); return; }
    const hiVoice = await pickHindiBrowserVoice();
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(spokenDevanagari);
    if (hiVoice) { utter.voice = hiVoice; utter.lang = hiVoice.lang; setTtsSourceLabel('Hindi Voice'); }
    else { utter.lang = 'hi-IN'; setTtsSourceLabel('hi-IN Fallback'); notify('Device mein Hindi voice install nahi — AI TTS key check karein'); }
    utter.rate = 0.96;
    utter.onend = () => { setSpeakingMsgId(null); setTtsSourceLabel(''); };
    utter.onerror = () => { setSpeakingMsgId(null); setTtsSourceLabel(''); };
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utter);
  };

  // --- BOOKMARKS ---
  const toggleQuranBookmark = (surahNum, ayahNum, arabic, urdu) => {
    const id = `${surahNum}:${ayahNum}`;
    setBookmarks(p => {
      const exists = p.quran.some(x => x.id === id);
      notify(exists ? 'Bookmark removed' : 'Ayah saved');
      return { ...p, quran: exists ? p.quran.filter(x => x.id !== id) : [{ id, surahNum, ayahNum, arabic, urdu }, ...p.quran] };
    });
  };

  const toggleHadithBookmark = (type, item) => {
    setBookmarks(p => {
      const arr = p[type] || [];
      const exists = arr.some(x => x.id === item.id);
      notify(exists ? 'Bookmark removed' : 'Hadith saved');
      return { ...p, [type]: exists ? arr.filter(x => x.id !== item.id) : [item, ...arr] };
    });
  };

  const toggleVerdictBookmark = (data) => {
    if (!data?.topic) return;
    const id = data.topic.toLowerCase().slice(0, 60);
    setBookmarks(p => {
      const exists = p.verdicts.some(x => x.id === id);
      notify(exists ? 'Verdict removed' : 'Verdict saved');
      return { ...p, verdicts: exists ? p.verdicts.filter(x => x.id !== id) : [{ id, topic: data.topic, finalRuling: data.finalRuling, finalFaisla: data.finalFaisla, savedAt: Date.now() }, ...p.verdicts] };
    });
  };

  // --- FILTERED MEMOS ---
  const filteredSurahs = useMemo(() => {
    const q = surahSearch.trim().toLowerCase();
    return surahs.filter(s => {
      if (surahFilter !== 'all' && s.revelationType !== surahFilter) return false;
      if (!q) return true;
      return s.englishName.toLowerCase().includes(q) || s.englishNameTranslation.toLowerCase().includes(q) || String(s.number) === q;
    });
  }, [surahs, surahSearch, surahFilter]);

  const activeListSource = useMemo(() => {
    if (hadithTab === 'shia') return shiaCatalog.map(b => ({ ...b, tradition: 'shia' }));
    if (hadithTab === 'branches') return BRANCH_MODERN_BOOKS.map(b => ({ ...b, tradition: 'branch' }));
    return SUNNI_BOOKS.map(b => ({ ...b, tradition: 'sunni' }));
  }, [hadithTab, shiaCatalog]);

  const categoryOptions = useMemo(() => {
    const counts = new Map();
    let liveCount = 0;
    activeListSource.forEach(b => {
      counts.set(b.category, (counts.get(b.category) || 0) + 1);
      if (b.isLive || LIVE_QURAN_BOOKS[b.id]) liveCount++;
    });
    const opts = [{ id: 'all', label: `All (${activeListSource.length})` }];
    if (liveCount > 0) opts.push({ id: '__live__', label: `Live Full Text (${liveCount})` });
    counts.forEach((cnt, cat) => opts.push({ id: cat, label: `${cat} (${cnt})` }));
    return opts;
  }, [activeListSource]);

  const filteredCatalogBooks = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return activeListSource.filter(b => {
      if (catalogCategory === '__live__' && !(b.isLive || LIVE_QURAN_BOOKS[b.id])) return false;
      if (catalogCategory !== 'all' && catalogCategory !== '__live__' && b.category !== catalogCategory) return false;
      if (!q) return true;
      return b.title.toLowerCase().includes(q) || (b.author || '').toLowerCase().includes(q) || (b.uniqueTag || '').toLowerCase().includes(q) || (b.category || '').toLowerCase().includes(q);
    });
  }, [activeListSource, catalogCategory, catalogSearch]);

  const filteredSunniHadiths = useMemo(() => {
    if (!activeSunniBook) return [];
    const list = sunniCache[activeSunniBook.id]?.hadiths || [];
    const q = sunniLookup.trim().toLowerCase();
    return list.filter(h => {
      if (sunniSection !== 'all' && h.bookNum !== sunniSection) return false;
      if (!q) return true;
      if (q.includes(':')) {
        const [bk, hd] = q.split(':').map(x => x.trim());
        return h.bookNum === bk && (!hd || h.inBookNum === hd);
      }
      if (/^\d+$/.test(q)) {
        return h.hadithnumber === q || h.arabicnumber === q || h.inBookNum === q;
      }
      return h.english.toLowerCase().includes(q) || h.urdu.toLowerCase().includes(q) || h.arabic.includes(q);
    });
  }, [activeSunniBook, sunniCache, sunniSection, sunniLookup]);

  const filteredShiaHadiths = useMemo(() => {
    if (!activeShiaBook) return [];
    const bookId = activeShiaBook.thaqalaynId || activeShiaBook.id;
    const list = shiaCache[bookId]?.hadiths || [];
    const q = shiaLookup.trim().toLowerCase();
    return list.filter(h => {
      if (shiaChapter !== 'all' && h.chapter !== shiaChapter) return false;
      if (!q) return true;
      if (/^\d+$/.test(q)) return h.id === q;
      return h.english.toLowerCase().includes(q) || h.arabic.includes(q) || h.chapter.toLowerCase().includes(q);
    });
  }, [activeShiaBook, shiaCache, shiaChapter, shiaLookup]);

  const filteredSessions = useMemo(() => {
    const q = sessionSearch.trim().toLowerCase();
    return [...sessions]
      .filter(s => !q || s.title.toLowerCase().includes(q))
      .sort((a, b) => (Number(b.pinned) - Number(a.pinned)) || ((b.updatedAt || 0) - (a.updatedAt || 0)));
  }, [sessions, sessionSearch]);

  const commandResults = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const out = [];
    if (/^\d{1,3}:\d{1,3}$/.test(q)) {
      const [s, a] = q.split(':').map(Number);
      if (s >= 1 && s <= 114 && a >= 1) {
        out.push({ id: `jump_${q}`, type: 'Ayah Jump', label: `Open Surah ${s}, Ayah ${a}`, action: () => openSurahByNumber(s, a) });
      }
    }
    surahs.filter(s => !q || s.englishName.toLowerCase().includes(q) || String(s.number) === q).slice(0, q ? 6 : 3).forEach(s => {
      out.push({ id: `s_${s.number}`, type: 'Surah', label: `${s.number}. ${s.englishName}`, action: () => loadSurah(s) });
    });
    const allB = Array.from(allBooksMap.values());
    allB.filter(b => !q || b.title.toLowerCase().includes(q) || (b.author || '').toLowerCase().includes(q)).slice(0, q ? 6 : 4).forEach(b => {
      out.push({ id: `b_${b.id}`, type: 'Book', label: `${b.title}${b.author ? ` — ${b.author}` : ''}`, action: () => openAnyBook(b) });
    });
    if (q) {
      out.push({ id: 'ai_ask', type: 'Tahqeeq AI', label: `Audit: "${cmdQuery.trim()}"`, action: () => askAI(cmdQuery.trim(), 'audit', true) });
    }
    return out.slice(0, 14);
  }, [cmdQuery, surahs, allBooksMap, openSurahByNumber, loadSurah]);

  // --- REUSABLE RENDER HELPERS ---
  const renderReciterOptions = () => {
    const groups = ['Haramayn', 'Famous', 'More Live Qaris'];
    const labels = {
      Haramayn: 'Imam-e-Kaba & Haramayn',
      Famous: 'World-Famous Qaris',
      'More Live Qaris': 'More Live Qaris (MP3Quran)'
    };
    return groups.map(g => {
      const list = recitersList.filter(r => (r.group || 'More Live Qaris') === g);
      if (list.length === 0) return null;
      return <optgroup key={g} label={labels[g]}>{list.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</optgroup>;
    });
  };

  const renderUniqueBookHeader = (meta, externalUrl) => (
    <div className="rounded-2xl border ui-border ui-surface p-4 sm:p-5 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 space-y-2 max-w-2xl">
        <div className="flex flex-wrap items-center gap-1.5">
          <SemanticBadge tone="accent">{meta.uniqueTag}</SemanticBadge>
          {(meta.isLive || LIVE_QURAN_BOOKS[meta.id]) && <SemanticBadge tone="ok">Live Text</SemanticBadge>}
          <SemanticBadge tone="muted">{meta.numberingSystem}</SemanticBadge>
          {meta.era && <span className="text-[10.5px] ui-muted">{meta.era}</span>}
        </div>
        <h2 className="text-lg sm:text-xl font-bold ui-text">{meta.title}</h2>
        {meta.author && <p className="text-xs font-medium ui-accent">{meta.author}</p>}
        <p className="text-xs ui-text-2 leading-relaxed">{meta.uniqueDetail}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => askAI(`"${meta.title}" (${meta.author || ''}) ki ahem khasiyat, sanad/riwayat ka mayar aur isme mojud kisi kamzori ya ikhtilaf par neutral audit dein.`, 'audit', true)}
          className="px-3.5 py-2 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
        >
          <Icon name="sparkle" className="w-3.5 h-3.5" /> Book Audit
        </button>
        <a href={externalUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-2 rounded-xl border ui-border ui-btn-ghost text-[11px] font-semibold inline-flex items-center gap-1">
          Verify <Icon name="external" className="w-3 h-3" />
        </a>
        <button type="button" onClick={closeActiveBook} className="px-3 py-2 rounded-xl border ui-border ui-btn-ghost text-[11px] font-semibold inline-flex items-center gap-1">
          <Icon name="chevronLeft" className="w-3.5 h-3.5" /> {returnScholarId ? 'Back to Scholar' : 'All Books'}
        </button>
      </div>
    </div>
  );

  const renderAiBookExplorer = (meta, tradition) => {
    const extUrl = getExternalBookUrl(meta, tradition);
    return (
      <div className="space-y-4">
        {renderUniqueBookHeader(meta, extUrl)}
        {LIVE_QURAN_BOOKS[meta.id] ? (
          <LiveQuranBookReader
            bookId={meta.id}
            meta={meta}
            surahs={surahs}
            hinglishCache={hinglishCache}
            onTranslateSingle={translateSingleHinglish}
            userApiKey={userApiKey}
            notify={notify}
          />
        ) : (
          <AiBookReader
            key={`${tradition}:${meta.id}`}
            bookKey={`${tradition}:${meta.id}`}
            meta={meta}
            externalUrl={extUrl}
            bookReaderCache={bookReaderCache}
            setBookReaderCache={setBookReaderCache}
            userApiKey={userApiKey}
            onLaunchAudit={(prompt) => askAI(prompt, 'audit', true)}
            notify={notify}
          />
        )}
      </div>
    );
  };

  const renderConversationStream = (compact = false) => (
    <div className={`space-y-4 ${compact ? 'px-3 py-4' : 'px-4 sm:px-8 py-6 max-w-4xl mx-auto w-full'}`}>
      {activeMessages.length === 0 && (
        <div className={`${compact ? 'py-8' : 'py-14'} text-center space-y-5`}>
          <div className="w-12 h-12 rounded-2xl border ui-border ui-surface flex items-center justify-center mx-auto ui-accent">
            <Icon name="scale" className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className={`${compact ? 'text-sm' : 'text-lg'} font-serif font-bold tracking-wider uppercase ui-text`}>
              Al-Muallim Tahqeeq & Dalail Audit
            </h3>
            <p className="text-xs ui-muted leading-relaxed">
              Zero favoritism. Har claim par Quran, Sunni & Shia primary sources, 5-point Hadith verification, Jirah cross-questions, aur aakhir mein seedha <strong>SAHI / GALAT / SABIT NAHI</strong> faisla.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2 max-w-lg mx-auto text-left">
            {(STARTER_PROMPTS[aiMode] || STARTER_PROMPTS.audit).map((p, i) => (
              <button key={i} type="button" onClick={() => askAI(p)} className="px-3.5 py-2.5 rounded-xl border ui-border ui-surface ui-btn-ghost text-xs flex items-center justify-between gap-2">
                <span>{p}</span>
                <Icon name="arrowRight" className="w-3.5 h-3.5 shrink-0 ui-accent" />
              </button>
            ))}
          </div>
        </div>
      )}

      {activeMessages.map((msg, idx) => {
        if (msg.role === 'user') {
          const isEditing = editingMsgId === msg.id;
          return (
            <div key={msg.id} className="flex justify-end">
              <div className={`max-w-[88%] rounded-2xl border ui-border ui-surface-2 px-4 py-3 space-y-2 ${isEditing ? 'w-full' : ''}`}>
                {msg.image?.dataUrl && <img src={msg.image.dataUrl} alt="uploaded" className="max-h-40 rounded-lg border ui-border" />}
                {!msg.image?.dataUrl && msg.imageMeta?.name && <span className="text-[10px] ui-muted inline-flex items-center gap-1"><Icon name="image" className="w-3 h-3" /> {msg.imageMeta.name}</span>}
                {isEditing ? (
                  <div className="space-y-2">
                    <textarea rows={3} value={editDraft} onChange={e => setEditDraft(e.target.value)} className="w-full rounded-xl border ui-border ui-surface p-2.5 text-xs ui-text outline-none resize-y" />
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => { setEditingMsgId(null); setEditDraft(''); }} className="px-2.5 py-1 rounded-lg border ui-border ui-btn-ghost text-[10.5px]">Cancel</button>
                      <button type="button" onClick={() => handleEditSaveRun(idx)} className="px-3 py-1 rounded-lg text-[10.5px] font-bold" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>Save & Run</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-[13px] ui-text whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                    <div className="flex justify-end">
                      <button type="button" onClick={() => { setEditingMsgId(msg.id); setEditDraft(msg.text); }} className="text-[10px] ui-muted hover:underline inline-flex items-center gap-1">
                        <Icon name="edit" className="w-2.5 h-2.5" /> Edit
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        }

        const verIdx = msg.activeVersion || 0;
        const ver = msg.versions?.[verIdx] || {};
        const verCount = msg.versions?.length || 1;
        const plainSpeech = ver.data
          ? `${ver.data.topic}. ${ver.data.summaryLead || ''} Aakhiri faisla: ${ver.data.finalFaisla || ''}`
          : (ver.rawText || ver.text || '');

        return (
          <div key={msg.id} className="space-y-1.5">
            {ver.data ? (
              <TahqeeqReportCard
                data={ver.data}
                groundingLinks={ver.groundingLinks}
                verifiedAyahs={verifiedAyahs}
                onVerifyAyah={verifyAyahLive}
                onOpenSurah={openSurahByNumber}
                onFollowUp={(p) => askAI(p)}
                onCopy={async () => {
                  const ok = await safeCopyText(formatReportMarkdown(ver.data, ver.rawText));
                  if (ok) { setCopiedKey(msg.id); setTimeout(() => setCopiedKey(null), 1600); notify('Report copied!'); }
                }}
                onSaveVerdict={() => toggleVerdictBookmark(ver.data)}
                isSaved={bookmarks.verdicts.some(x => x.id === ver.data.topic?.toLowerCase().slice(0, 60))}
                isCopied={copiedKey === msg.id}
                compact={compact}
              />
            ) : (
              <div className="rounded-2xl border p-4 text-[13px] leading-relaxed whitespace-pre-wrap" style={ver.isError ? { backgroundColor: 'var(--err-bg)', borderColor: 'var(--err-border)', color: 'var(--err-text)' } : { backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-2)' }}>
                {ver.text}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5 pl-1">
              {verCount > 1 && (
                <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg border ui-border ui-surface text-[10px] ui-muted">
                  <button type="button" disabled={verIdx === 0} onClick={() => switchAiVersion(msg.id, -1)} className="disabled:opacity-30"><Icon name="chevronLeft" className="w-3 h-3" /></button>
                  <span>{verIdx + 1}/{verCount}</span>
                  <button type="button" disabled={verIdx >= verCount - 1} onClick={() => switchAiVersion(msg.id, 1)} className="disabled:opacity-30"><Icon name="chevronRight" className="w-3 h-3" /></button>
                </div>
              )}
              <button type="button" disabled={aiLoading} onClick={() => handleRegenerate(idx)} className="px-2 py-1 rounded-lg border ui-border ui-btn-ghost text-[10px] inline-flex items-center gap-1 disabled:opacity-40">
                <Icon name="refresh" className="w-3 h-3" /> Retry
              </button>
              <button
                type="button"
                onClick={() => toggleSpeak(msg.id, plainSpeech)}
                className="px-2.5 py-1 rounded-lg border text-[10px] inline-flex items-center gap-1"
                style={(speakingMsgId === msg.id || ttsLoadingId === msg.id) ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : { borderColor: 'var(--border)', color: 'var(--text-2)' }}
              >
                <Icon name={speakingMsgId === msg.id ? 'stop' : 'volume'} className="w-3 h-3" />
                {ttsLoadingId === msg.id ? 'Preparing Hindi...' : speakingMsgId === msg.id ? `Stop${ttsSourceLabel ? ` • ${ttsSourceLabel}` : ''}` : 'Listen (Hindi)'}
              </button>
              {!compact && (
                <div className="flex flex-wrap items-center gap-1 ml-1">
                  {[
                    { label: 'Shorter', dir: 'Give a crisp, much shorter summary without losing the direct verdict.' },
                    { label: 'Simple Hinglish', dir: 'Explain in ultra-simple everyday Hinglish suitable for a beginner.' },
                    { label: 'Deeper Proof', dir: 'Go much deeper into chains, narrator critics, and historical context.' },
                    { label: 'Harder Jirah', dir: 'Raise even tougher logical cross-questions and test every defense ruthlessly.' }
                  ].map(chip => (
                    <button key={chip.label} type="button" disabled={aiLoading} onClick={() => handleRegenerate(idx, chip.dir)} className="px-2 py-0.5 rounded-full border ui-border ui-surface-2 ui-btn-ghost text-[9.5px] disabled:opacity-40">
                      {chip.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}

      {aiLoading && (
        <div className="rounded-2xl border ui-border ui-surface px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin shrink-0" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
            <span className="text-xs ui-text-2">Quran, Sunni/Shia sources aur Jirah audit ho raha hai... <strong className="ui-accent font-mono">{aiElapsed}s</strong></span>
          </div>
          <button type="button" onClick={() => aiAbortRef.current?.abort()} className="px-2.5 py-1 rounded-lg border text-[10px] font-bold" style={{ backgroundColor: 'var(--err-bg)', borderColor: 'var(--err-border)', color: 'var(--err-text)' }}>
            Stop
          </button>
        </div>
      )}
      <div ref={compact ? quickEndRef : aiEndRef} />
    </div>
  );

  const renderComposer = (compact = false) => (
    <div className={`border-t ui-border ui-surface ${compact ? 'p-3' : 'p-3 sm:p-4'}`}>
      <div className={`${compact ? '' : 'max-w-4xl mx-auto'} space-y-2`}>
        {aiImage && (
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border ui-border ui-surface-2 text-[10.5px] ui-text-2">
            <Icon name="image" className="w-3.5 h-3.5 ui-accent" />
            <span className="truncate max-w-[180px]">{aiImage.name}</span>
            <button type="button" onClick={() => setAiImage(null)} className="ui-muted hover:opacity-100"><Icon name="x" className="w-3 h-3" /></button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <div className="flex-1 rounded-2xl border ui-border ui-surface-2 flex items-end gap-1 px-2 py-1.5">
            <label className="w-8 h-8 rounded-xl ui-btn-ghost flex items-center justify-center cursor-pointer shrink-0" title="Upload Hadith/Ayat screenshot">
              <Icon name="image" className="w-4 h-4" />
              <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
            </label>
            <button type="button" onClick={toggleMic} className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={isListening ? { backgroundColor: 'var(--err-bg)', color: 'var(--err-text)' } : { color: 'var(--muted)' }} title="Voice input (hi-IN)">
              <Icon name="mic" className="w-4 h-4" />
            </button>
            <textarea
              rows={1}
              value={aiQuery}
              onChange={e => setAiQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); askAI(); } }}
              placeholder="Sawal, Hadith #, ya Surah:Ayah likhein..."
              className="flex-1 min-w-0 bg-transparent text-[13px] ui-text outline-none resize-none max-h-28 py-1.5 px-1"
            />
          </div>
          {aiLoading ? (
            <button type="button" onClick={() => aiAbortRef.current?.abort()} className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--err-bg)', borderColor: 'var(--err-border)', color: 'var(--err-text)' }} title="Stop">
              <Icon name="stop" className="w-4 h-4" />
            </button>
          ) : (
            <button type="button" onClick={() => askAI()} disabled={!aiQuery.trim()} className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 disabled:opacity-40" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }} title="Send">
              <Icon name="send" className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 text-[10px] ui-muted px-1">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setAiDepth(d => (d === 'deep' ? 'quick' : 'deep'))} className="px-2 py-0.5 rounded border" style={aiDepth === 'deep' ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : { borderColor: 'var(--border)', color: 'var(--muted)' }}>
              {aiDepth === 'deep' ? 'Deep Tahqeeq' : 'Quick'}
            </button>
            <button type="button" onClick={() => setUseWebSearch(w => !w)} className="px-2 py-0.5 rounded border inline-flex items-center gap-1" style={useWebSearch ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : { borderColor: 'var(--border)', color: 'var(--muted)' }}>
              <Icon name="globe" className="w-2.5 h-2.5" /> Web {useWebSearch ? 'ON' : 'OFF'}
            </button>
          </div>
          <span className="hidden sm:inline">Enter to send • Shift+Enter new line</span>
        </div>
      </div>
    </div>
  );

  const navItems = [
    { id: 'overview', label: 'Overview', icon: 'home' },
    { id: 'quran', label: 'Quran', icon: 'quran' },
    { id: 'hadith', label: 'Hadith', icon: 'library' },
    { id: 'tahqeeq', label: 'Tahqeeq Lab', icon: 'scale' },
    { id: 'saved', label: 'Saved', icon: 'bookmark' }
  ];

  const totalBookmarks = bookmarks.quran.length + bookmarks.sunni.length + bookmarks.shia.length + bookmarks.verdicts.length;
  const activeFirqah = FIRQAHS.find(f => f.id === selectedFirqahId) || null;
  const activeScholar = SCHOLARS.find(s => s.id === selectedScholarId) || null;
  const selectedScholarBooks = useMemo(() => (activeScholar ? activeScholar.bookIds.map(id => allBooksMap.get(id)).filter(Boolean) : []), [activeScholar, allBooksMap]);

  return (
    <div style={activeThemeVars} className="h-screen w-full flex overflow-hidden ui-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Amiri:wght@400;700&family=Lateef&family=Noto+Nastaliq+Urdu:wght@400;700&family=Inter:wght@400;500;600;700&display=swap');
        .ui-root { background: var(--bg); color: var(--text); font-family: 'Inter', sans-serif; }
        .ui-surface { background: var(--surface); }
        .ui-surface-2 { background: var(--surface-2); }
        .ui-border { border-color: var(--border); }
        .ui-text { color: var(--text); }
        .ui-text-2 { color: var(--text-2); }
        .ui-muted { color: var(--muted); }
        .ui-accent { color: var(--accent); }
        .ui-btn-ghost { color: var(--text-2); transition: all 0.15s ease; }
        .ui-btn-ghost:hover { background: var(--surface-hover); color: var(--text); }
        .font-serif { font-family: 'Cinzel', serif; }
        .font-uthmani { font-family: 'Amiri', serif; line-height: 2.35; }
        .font-indopak { font-family: 'Lateef', serif; line-height: 1.95; }
        .font-arabic-sm { font-family: 'Amiri', serif; line-height: 2.05; }
        .font-urdu { font-family: 'Noto Nastaliq Urdu', serif; line-height: 2.3; }
        .custom-scroll::-webkit-scrollbar { width: 5px; height: 5px; }
        .custom-scroll::-webkit-scrollbar-track { background: transparent; }
        .custom-scroll::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 99px; }
        .h-scroll::-webkit-scrollbar { height: 7px; }
        .h-scroll::-webkit-scrollbar-track { background: var(--surface); border-radius: 99px; }
        .h-scroll::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 99px; }
        .h-scroll::-webkit-scrollbar-thumb:hover { background: var(--accent); }
        .fade-in { animation: muiFade 0.25s ease-out; }
        @keyframes muiFade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>

      {/* --- DESKTOP LEFT SIDEBAR RAIL --- */}
      <aside className="hidden md:flex w-[224px] shrink-0 flex-col border-r ui-border ui-surface">
        <div className="p-4 border-b ui-border flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center font-serif font-bold text-xs shrink-0" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>AM</div>
          <div className="min-w-0">
            <div className="font-serif text-xs font-bold tracking-[0.2em] ui-text truncate">AL-MUALLIM</div>
            <div className="text-[9px] uppercase tracking-[0.25em] ui-muted truncate">Tahqeeq Studio</div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(item => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all"
                style={active
                  ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' }
                  : { borderColor: 'transparent', color: 'var(--text-2)' }}
              >
                <span className="flex items-center gap-2.5">
                  <Icon name={item.icon} className="w-4 h-4" />
                  {item.label}
                </span>
                {item.id === 'saved' && totalBookmarks > 0 && <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded-md ui-surface-2 ui-muted">{totalBookmarks}</span>}
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t ui-border space-y-2.5">
          <button type="button" onClick={() => { setCmdOpen(true); setCmdQuery(''); }} className="w-full px-3 py-2 rounded-xl border ui-border ui-surface-2 ui-btn-ghost text-[11px] flex items-center justify-between">
            <span className="inline-flex items-center gap-2 ui-muted"><Icon name="search" className="w-3.5 h-3.5" /> Quick Jump</span>
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded border ui-border ui-muted">Ctrl K</span>
          </button>
          <div className="grid grid-cols-3 gap-1">
            {Object.values(THEMES).map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSettings(p => ({ ...p, theme: t.id }))}
                className="py-1.5 rounded-lg border text-[9.5px] font-semibold"
                style={settings.theme === t.id
                  ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' }
                  : { borderColor: 'var(--border)', color: 'var(--muted)' }}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => { setApiKeyDraft(userApiKey); setClearCacheArmed(false); setSettingsOpen(true); }} className="w-full px-3 py-2 rounded-xl border ui-border ui-btn-ghost text-xs font-semibold flex items-center gap-2">
            <Icon name="settings" className="w-4 h-4" /> Preferences
          </button>
        </div>
      </aside>

      {/* --- MAIN CONTENT SHELL --- */}
      <div className="flex-1 min-w-0 flex flex-col relative">
        {/* Top Bar */}
        <header className="h-14 shrink-0 border-b ui-border ui-surface flex items-center justify-between px-4 sm:px-6 gap-3 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="md:hidden w-8 h-8 rounded-lg flex items-center justify-center font-serif font-bold text-[10px] shrink-0" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>AM</span>
            <h1 className="font-serif text-xs sm:text-sm font-bold tracking-[0.2em] uppercase ui-text truncate">
              {view === 'overview' && 'Overview'}
              {view === 'quran' && (activeSurah ? `${activeSurah.number}. ${activeSurah.englishName}` : 'Quran Studio')}
              {view === 'hadith' && (hadithTab === 'hierarchy' ? 'Firqe & Ulama Library' : hadithTab === 'sunni' ? `Sunni Archive (${SUNNI_BOOKS.length})` : hadithTab === 'shia' ? `Shia Archive (${shiaCatalog.length})` : hadithTab === 'branches' ? `Branches & Modern (${BRANCH_MODERN_BOOKS.length})` : 'Universal Hinglish Translator')}
              {view === 'tahqeeq' && 'Tahqeeq Lab'}
              {view === 'saved' && 'Saved Library'}
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={() => { setCmdOpen(true); setCmdQuery(''); }} className="px-2.5 py-1.5 rounded-xl border ui-border ui-surface-2 ui-btn-ghost text-[11px] inline-flex items-center gap-1.5">
              <Icon name="search" className="w-3.5 h-3.5" />
              <span className="hidden sm:inline ui-muted">Search / 2:255</span>
            </button>
            <button type="button" onClick={() => setSettings(p => ({ ...p, noorMode: !p.noorMode }))} className="w-8 h-8 rounded-xl border flex items-center justify-center" style={settings.noorMode ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : { borderColor: 'var(--border)', color: 'var(--muted)' }} title="Focus / Noor Mode">
              <Icon name="eye" className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => { setApiKeyDraft(userApiKey); setClearCacheArmed(false); setSettingsOpen(true); }} className="md:hidden w-8 h-8 rounded-xl border ui-border ui-btn-ghost flex items-center justify-center" title="Preferences">
              <Icon name="settings" className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => setQuickAiOpen(o => !o)} className="px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
              <Icon name="sparkle" className="w-3.5 h-3.5" /> Quick AI
            </button>
          </div>
        </header>

        {/* --- VIEW 1: OVERVIEW --- */}
        {view === 'overview' && (
          <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 pb-28 custom-scroll">
            <div className="max-w-5xl mx-auto space-y-6 fade-in">
              <div className="rounded-3xl border ui-border ui-surface p-6 sm:p-8 space-y-4">
                <SemanticBadge tone="accent">Assalamu Alaikum</SemanticBadge>
                <h2 className="font-serif text-2xl sm:text-4xl font-bold tracking-wider ui-text leading-tight">
                  {SUNNI_BOOKS.length + shiaCatalog.length + BRANCH_MODERN_BOOKS.length}+ ESSENTIAL BOOKS. INTL NUMBERS. ZERO BIAS.
                </h2>
                <p className="text-xs sm:text-sm ui-text-2 max-w-2xl leading-relaxed">
                  Quran full diacritics & {recitersList.length}+ live Qaris, Ala Hazrat ke poore 36 works, Deobandi, Salafi, Kutub al-Sittah, Shia Thaqalayn, Branches, unlimited Hinglish translator aur decisive Tahqeeq AI.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button type="button" onClick={() => openSurahByNumber(activeSurah?.number || 1)} className="px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
                    <Icon name="quran" className="w-4 h-4" /> {activeSurah ? `Continue ${activeSurah.englishName}` : 'Open Surah Al-Faatiha'}
                  </button>
                  <button type="button" onClick={() => setView('tahqeeq')} className="px-5 py-2.5 rounded-xl border ui-border ui-btn-ghost text-xs font-semibold inline-flex items-center gap-2">
                    <Icon name="scale" className="w-4 h-4" /> Launch Dalail Audit
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  { title: 'Quran Studio', desc: '114 Surahs, Uthmani & Indo-Pak, audio & Full Surah Hinglish.', stat: `${recitersList.length} Live Qaris`, icon: 'quran', onClick: () => setView('quran') },
                  { title: 'Sunni Archive', desc: 'Bukhari, Muslim, Ala Hazrat (36), Deobandi, Salafi & Tafsirs.', stat: `${SUNNI_BOOKS.length} Books`, icon: 'library', onClick: () => { setHadithTab('sunni'); setCatalogCategory('all'); setView('hadith'); } },
                  { title: 'Shia Archive', desc: 'Al-Kafi 1–8, Faqih, Nahj al-Balagha, Tafsirs & Maraji\'.', stat: `${shiaCatalog.length} Books`, icon: 'library', onClick: () => { setHadithTab('shia'); setCatalogCategory('all'); setView('hadith'); } },
                  { title: 'Saved Library', desc: 'Bookmarked ayahs, hadiths and decisive AI verdicts.', stat: `${totalBookmarks} Saved`, icon: 'bookmark', onClick: () => setView('saved') }
                ].map(card => (
                  <button key={card.title} type="button" onClick={card.onClick} className="text-left rounded-2xl border ui-border ui-surface p-5 space-y-3 hover:opacity-95 transition-all ui-btn-ghost">
                    <div className="flex items-center justify-between">
                      <Icon name={card.icon} className="w-5 h-5 ui-accent" />
                      <span className="text-[10px] font-mono ui-muted">{card.stat}</span>
                    </div>
                    <div>
                      <div className="text-sm font-bold ui-text">{card.title}</div>
                      <p className="text-[11px] ui-muted mt-1 leading-relaxed">{card.desc}</p>
                    </div>
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border ui-border ui-surface p-5 space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-widest ui-muted">Quick Launch Firqe, Ulama & Books</div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '★ Ala Hazrat (36)', action: () => { setView('hadith'); setHadithTab('hierarchy'); setSelectedFirqahId('barelvi'); setSelectedScholarId('alahazrat'); } },
                    { label: 'Barelvi Ulama', action: () => { setView('hadith'); setHadithTab('hierarchy'); setSelectedFirqahId('barelvi'); setSelectedScholarId(null); } },
                    { label: 'Deobandi Akabir', action: () => { setView('hadith'); setHadithTab('hierarchy'); setSelectedFirqahId('deobandi'); setSelectedScholarId(null); } },
                    { label: 'Ahl-e-Hadith / Salafi', action: () => { setView('hadith'); setHadithTab('hierarchy'); setSelectedFirqahId('ahlhadith'); setSelectedScholarId(null); } },
                    { label: 'Sahih al-Bukhari', action: () => openAnyBook(SUNNI_BOOKS[0]) },
                    { label: 'Sahih Muslim', action: () => openAnyBook(SUNNI_BOOKS[1]) },
                    { label: 'Al-Kafi Vol. 1', action: () => openAnyBook(shiaCatalog[0]) },
                    { label: 'Kanzul Iman (Live)', action: () => { const b = allBooksMap.get('kanzuliman'); if (b) openAnyBook(b); } },
                    { label: 'Any Text → Hinglish', action: () => { setView('hadith'); setHadithTab('translator'); } }
                  ].map(chip => (
                    <button key={chip.label} type="button" onClick={chip.action} className="px-3 py-1.5 rounded-full border ui-border ui-surface-2 ui-btn-ghost text-[11px] font-semibold">
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- VIEW 2: QURAN STUDIO --- */}
        {view === 'quran' && (
          <div className="flex-1 flex overflow-hidden relative">
            {/* Surah Index Rail */}
            {surahIndexOpen && <div className="fixed inset-0 bg-black/60 z-30 lg:hidden" onClick={() => setSurahIndexOpen(false)} />}
            <aside className={`${surahIndexOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} fixed lg:relative inset-y-0 left-0 z-40 lg:z-0 w-72 shrink-0 border-r ui-border ui-surface flex flex-col transition-transform duration-200`}>
              <div className="p-3 border-b ui-border space-y-2">
                <div className="flex items-center justify-between lg:hidden">
                  <span className="text-xs font-bold ui-accent uppercase tracking-widest">Surahs</span>
                  <button type="button" onClick={() => setSurahIndexOpen(false)}><Icon name="x" className="w-4 h-4 ui-muted" /></button>
                </div>
                <input value={surahSearch} onChange={e => setSurahSearch(e.target.value)} placeholder="Search Surah or #..." className="w-full rounded-xl border ui-border ui-surface-2 px-3 py-2 text-xs ui-text outline-none" />
                <div className="grid grid-cols-3 gap-1">
                  {['all', 'Meccan', 'Medinan'].map(f => (
                    <button key={f} type="button" onClick={() => setSurahFilter(f)} className="py-1 rounded-lg border text-[10px] font-semibold" style={surahFilter === f ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : { borderColor: 'var(--border)', color: 'var(--muted)' }}>
                      {f === 'all' ? 'All' : f}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scroll">
                {filteredSurahs.map(s => (
                  <button
                    key={s.number}
                    type="button"
                    onClick={() => loadSurah(s)}
                    className="w-full text-left px-3 py-2 rounded-xl border flex items-center gap-3 transition-all"
                    style={activeSurah?.number === s.number
                      ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)' }
                      : { borderColor: 'transparent' }}
                  >
                    <span className="w-7 text-[10.5px] font-mono ui-accent">{s.number}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold ui-text truncate">{s.englishName}</div>
                      <div className="text-[9.5px] ui-muted">{s.revelationType} • {s.numberOfAyahs} Ayahs</div>
                    </div>
                    <span dir="rtl" className="font-arabic-sm text-base ui-muted">{s.name.replace('سُورَةُ ', '')}</span>
                  </button>
                ))}
              </div>
            </aside>

            {/* Quran Reader Column */}
            <div className="flex-1 min-w-0 flex flex-col">
              {/* Progress Line */}
              <div className="h-[2px] w-full ui-surface-2">
                <div className="h-full transition-all duration-150" style={{ width: `${readProgress}%`, backgroundColor: 'var(--accent)' }} />
              </div>

              {/* Toolbar */}
              <div className="px-4 py-2.5 border-b ui-border ui-surface flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => setSurahIndexOpen(true)} className="lg:hidden px-2.5 py-1 rounded-lg border ui-border ui-btn-ghost text-[11px] font-semibold inline-flex items-center gap-1">
                    <Icon name="menu" className="w-3.5 h-3.5" /> Surahs
                  </button>
                  <div className="flex border ui-border rounded-lg overflow-hidden">
                    {['cards', 'mushaf'].map(ly => (
                      <button key={ly} type="button" onClick={() => setSettings(p => ({ ...p, quranLayout: ly }))} className="px-2.5 py-1 text-[10.5px] font-semibold" style={settings.quranLayout === ly ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' } : { color: 'var(--muted)' }}>
                        {ly === 'cards' ? 'Cards' : 'Mushaf'}
                      </button>
                    ))}
                  </div>
                  <div className="flex border ui-border rounded-lg overflow-hidden">
                    {['uthmani', 'indopak'].map(sc => (
                      <button key={sc} type="button" onClick={() => setSettings(p => ({ ...p, script: sc }))} className="px-2.5 py-1 text-[10.5px] font-semibold" style={settings.script === sc ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' } : { color: 'var(--muted)' }}>
                        {sc === 'uthmani' ? 'Uthmani' : 'Indo-Pak'}
                      </button>
                    ))}
                  </div>
                  <select
                    value={activeReciter.id}
                    onChange={e => handleReciterChange(e.target.value)}
                    className="rounded-lg border ui-border ui-surface-2 px-2.5 py-1 text-[10.5px] ui-text outline-none max-w-[195px]"
                    title="Choose Quran Reciter"
                  >
                    {renderReciterOptions()}
                  </select>
                </div>

                {activeSurah && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="flex items-center border ui-border rounded-lg overflow-hidden">
                      <input value={ayahJump} onChange={e => setAyahJump(e.target.value.replace(/[^0-9]/g, ''))} onKeyDown={e => { if (e.key === 'Enter' && ayahJump) { document.getElementById(`ayah-card-${ayahJump}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }} placeholder="Ayah #" className="w-16 px-2 py-1 text-[10.5px] bg-transparent ui-text outline-none" />
                      <button type="button" onClick={() => { if (ayahJump) document.getElementById(`ayah-card-${ayahJump}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }} className="px-2 py-1 text-[10px] ui-accent font-bold">Go</button>
                    </div>
                    <button type="button" onClick={translateFullSurahHinglish} className="px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold inline-flex items-center gap-1" style={fullSurahBusy ? { backgroundColor: 'var(--err-bg)', borderColor: 'var(--err-border)', color: 'var(--err-text)' } : { borderColor: 'var(--accent-border)', backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}>
                      <Icon name="translate" className="w-3 h-3" /> {fullSurahBusy ? `Stop (${fullSurahPct}%)` : 'Full Surah → HI'}
                    </button>
                    <button type="button" onClick={() => setSettings(p => ({ ...p, showRoman: !p.showRoman }))} className="px-2 py-1 rounded-lg border text-[10.5px] font-semibold" style={settings.showRoman ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : { borderColor: 'var(--border)', color: 'var(--muted)' }}>Roman</button>
                    <button type="button" onClick={() => setSettings(p => ({ ...p, showUrdu: !p.showUrdu }))} className="px-2 py-1 rounded-lg border text-[10.5px] font-semibold" style={settings.showUrdu ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : { borderColor: 'var(--border)', color: 'var(--muted)' }}>Urdu</button>
                  </div>
                )}
              </div>

              {/* Scrollable Quran View */}
              <div ref={quranScrollRef} onScroll={handleQuranScroll} className={`flex-1 overflow-y-auto px-4 sm:px-8 py-6 pb-32 custom-scroll ${settings.noorMode ? 'brightness-90 contrast-110' : ''}`}>
                {!activeSurah ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-16 h-16 rounded-2xl border ui-border ui-surface flex items-center justify-center ui-accent"><Icon name="quran" className="w-8 h-8" /></div>
                    <div>
                      <h2 className="font-serif text-xl font-bold tracking-[0.2em] ui-text">QURAN STUDIO</h2>
                      <p className="text-xs ui-muted mt-1 max-w-sm">Full Uthmani diacritics (zabar, zer, pesh), Indo-Pak / Uthmani toggle, Cards & Mushaf modes, audio & unlimited Hinglish.</p>
                    </div>
                    <button type="button" onClick={() => openSurahByNumber(1)} className="px-5 py-2.5 rounded-xl text-xs font-bold" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
                      Open Al-Faatiha
                    </button>
                  </div>
                ) : (
                  <div className="max-w-4xl mx-auto space-y-6">
                    <div className="text-center py-6 border-b ui-border space-y-2">
                      <span className="text-[10px] font-mono uppercase tracking-[0.3em] ui-muted">Surah {activeSurah.number} • {activeSurah.revelationType} • {activeSurah.numberOfAyahs} Ayahs</span>
                      <h2 dir="rtl" className="font-arabic-sm text-5xl sm:text-6xl ui-accent">{activeSurah.name}</h2>
                      <p className="font-serif text-sm tracking-[0.3em] uppercase ui-text-2">{activeSurah.englishName}</p>
                      {activeSurah.number !== 1 && activeSurah.number !== 9 && (
                        <p dir="rtl" className="font-arabic-sm text-3xl ui-text pt-3">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>
                      )}
                    </div>

                    {quranLoading && (
                      <div className="py-16 text-center space-y-2">
                        <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin mx-auto" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
                        <p className="text-xs ui-muted">Loading {activeSurah.englishName}...</p>
                      </div>
                    )}

                    {!quranLoading && quranError && (
                      <div className="rounded-2xl border p-5 text-center text-xs space-y-3" style={{ backgroundColor: 'var(--err-bg)', borderColor: 'var(--err-border)', color: 'var(--err-text)' }}>
                        <p>{quranError}</p>
                        <button type="button" onClick={() => loadSurah(activeSurah)} className="px-4 py-1.5 rounded-xl border ui-border ui-surface ui-text font-semibold">Retry Surah</button>
                      </div>
                    )}

                    {!quranLoading && !quranError && quranData && settings.quranLayout === 'mushaf' && (
                      <div className="rounded-3xl border ui-border ui-surface p-6 sm:p-10">
                        <p dir="rtl" className={`${settings.script === 'indopak' ? 'font-indopak' : 'font-uthmani'} text-justify ui-text`} style={{ fontSize: `${settings.fontSize}px` }}>
                          {quranData.ar.map((a, idx) => (
                            <span key={a.numberInSurah} id={`ayah-card-${a.numberInSurah}`} className="inline">
                              {a.text}{' '}
                              <button type="button" onClick={() => askAI(`Surah ${activeSurah.englishName} (${activeSurah.number}:${a.numberInSurah}) ki bariq tafseer, lughat aur sahih hadith se tashreeh dein: ${quranData.ur[idx]?.text || ''}`, 'tafseer', true)} className="inline-flex items-center justify-center w-7 h-7 rounded-full border text-[10px] font-mono align-middle mx-1 ui-accent" style={{ borderColor: 'var(--accent-border)' }}>
                                {a.numberInSurah}
                              </button>{' '}
                            </span>
                          ))}
                        </p>
                      </div>
                    )}

                    {!quranLoading && !quranError && quranData && settings.quranLayout === 'cards' && (
                      <div className="space-y-4">
                        {quranData.ar.map((a, idx) => {
                          const urdu = quranData.ur[idx]?.text || '';
                          const roman = quranData.en[idx]?.text || '';
                          const hiKey = `q:${activeSurah.number}:${a.numberInSurah}`;
                          const hi = hinglishCache[hiKey];
                          const saved = bookmarks.quran.some(x => x.id === `${activeSurah.number}:${a.numberInSurah}`);
                          return (
                            <div key={a.numberInSurah} id={`ayah-card-${a.numberInSurah}`} className="rounded-2xl border ui-border ui-surface p-5 sm:p-6 space-y-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <SemanticBadge tone="accent">{activeSurah.number}:{a.numberInSurah}</SemanticBadge>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button type="button" onClick={() => translateSingleHinglish(hiKey, urdu || a.text, `${activeSurah.englishName} ${a.numberInSurah}`)} disabled={translatingKey === hiKey} className="px-2.5 py-1 rounded-lg border ui-border ui-btn-ghost text-[10px] font-semibold inline-flex items-center gap-1 disabled:opacity-50">
                                    <Icon name="translate" className="w-3 h-3" /> {translatingKey === hiKey ? '...' : hi ? 'HI Ready' : 'Hinglish'}
                                  </button>
                                  <button type="button" onClick={() => askAI(`Surah ${activeSurah.englishName} (${activeSurah.number}:${a.numberInSurah}) ki bariq tafseer, lughat, Shan-e-Nuzool aur sahih dalail dein.`, 'tafseer', true)} className="px-2.5 py-1 rounded-lg border ui-border ui-btn-ghost text-[10px] font-semibold inline-flex items-center gap-1">
                                    <Icon name="sparkle" className="w-3 h-3" /> AI Tafseer
                                  </button>
                                  <button type="button" onClick={() => toggleQuranBookmark(activeSurah.number, a.numberInSurah, a.text, urdu)} className="p-1.5 rounded-lg border ui-border ui-btn-ghost" style={saved ? { color: 'var(--accent)' } : undefined} title="Bookmark">
                                    <Icon name={saved ? 'bookmarkFill' : 'bookmark'} className="w-3.5 h-3.5" />
                                  </button>
                                  <button type="button" onClick={async () => { const ok = await safeCopyText(`${a.text}\n${urdu}\n[${activeSurah.englishName} ${activeSurah.number}:${a.numberInSurah}]`); if (ok) notify('Ayah copied!'); }} className="p-1.5 rounded-lg border ui-border ui-btn-ghost" title="Copy">
                                    <Icon name="copy" className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                              <p dir="rtl" className={`text-right ${settings.script === 'indopak' ? 'font-indopak' : 'font-uthmani'} ui-text`} style={{ fontSize: `${settings.fontSize}px` }}>
                                {a.text}
                              </p>
                              {settings.showRoman && roman && <p className="text-xs italic ui-muted leading-relaxed">{roman}</p>}
                              {settings.showUrdu && urdu && <p dir="rtl" className="font-urdu text-lg sm:text-xl text-right ui-text-2 pt-3 border-t ui-border">{urdu}</p>}
                              {hi && (
                                <div className="rounded-xl border ui-border ui-surface-2 p-3 text-xs leading-relaxed ui-text">
                                  <span className="block text-[9.5px] font-bold uppercase tracking-wider ui-accent mb-1">Hinglish</span>
                                  {hi}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {!quranLoading && !quranError && quranData && (
                      <div className="flex items-center justify-between pt-4 border-t ui-border">
                        <button type="button" disabled={activeSurah.number <= 1} onClick={() => openSurahByNumber(activeSurah.number - 1)} className="px-4 py-2 rounded-xl border ui-border ui-btn-ghost text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-35">
                          <Icon name="arrowLeft" className="w-3.5 h-3.5" /> Previous Surah
                        </button>
                        <button type="button" disabled={activeSurah.number >= 114} onClick={() => openSurahByNumber(activeSurah.number + 1)} className="px-4 py-2 rounded-xl border ui-border ui-btn-ghost text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-35">
                          Next Surah <Icon name="arrowRight" className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* --- VIEW 3: HADITH & FIRQE / ULAMA ARCHIVE --- */}
        {view === 'hadith' && (
          <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-5 pb-32 custom-scroll">
            <div className="max-w-6xl mx-auto space-y-5 fade-in">
              {/* Top Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl border ui-border ui-surface w-fit">
                {[
                  { id: 'hierarchy', label: 'Firqe & Ulama', icon: 'users' },
                  { id: 'sunni', label: `Sunni (${SUNNI_BOOKS.length})` },
                  { id: 'shia', label: `Shia (${shiaCatalog.length})` },
                  { id: 'branches', label: `Branches (${BRANCH_MODERN_BOOKS.length})` },
                  { id: 'translator', label: 'Any Text → HI', icon: 'translate' }
                ].map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setHadithTab(t.id);
                      setActiveSunniBook(null);
                      setActiveShiaBook(null);
                      setActiveBranchBook(null);
                      setCatalogCategory('all');
                      setCatalogVisible(30);
                      setReturnScholarId(null);
                    }}
                    className="px-3.5 py-2 rounded-xl text-[11.5px] font-semibold inline-flex items-center gap-1.5 transition-all"
                    style={hadithTab === t.id ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)' } : { color: 'var(--text-2)' }}
                  >
                    {t.icon && <Icon name={t.icon} className="w-3.5 h-3.5" />}
                    {t.label}
                  </button>
                ))}
              </div>

              {/* TAB: UNIVERSAL TRANSLATOR */}
              {hadithTab === 'translator' && (
                <BookHinglishBox bookTitle="Universal Islamic Text" userApiKey={userApiKey} notify={notify} cacheKeyPrefix="universal" />
              )}

              {/* TAB: FIRQE -> ULAMA -> BOOKS */}
              {hadithTab === 'hierarchy' && !activeBookIsOpen && (
                <div className="space-y-4">
                  {/* Direct Quick Shelves */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { f: 'barelvi', s: 'alahazrat', label: '★ Ala Hazrat (36)' },
                      { f: 'barelvi', s: 'naimi', label: 'Ahmad Yar Khan Na\'imi' },
                      { f: 'deobandi', s: 'thanwi', label: 'Ashraf Ali Thanwi' },
                      { f: 'deobandi', s: 'usmani_family', label: 'Usmani Family' },
                      { f: 'deobandi', s: 'kashmiri', label: 'Anwar Shah Kashmiri' },
                      { f: 'ahlhadith', s: 'taymiyyah', label: 'Ibn Taymiyyah & Qayyim' },
                      { f: 'ahlhadith', s: 'najd_modern_salafi', label: 'Albani / Ibn Baz / Uthaymeen' },
                      { f: 'kutubsittah', s: 'sittah_live', label: 'Kutub al-Sittah Live' },
                      { f: 'shia_all', s: 'kulayni', label: 'Kulayni (Al-Kafi)' },
                      { f: 'shia_all', s: 'shia_fiqh_maraji', label: 'Wasa\'il, Bihar & Maraji\'' }
                    ].map(q => (
                      <button key={q.s} type="button" onClick={() => { setSelectedFirqahId(q.f); setSelectedScholarId(q.s); }} className="px-3 py-1.5 rounded-full border ui-border ui-surface ui-btn-ghost text-[10.5px] font-semibold">
                        {q.label}
                      </button>
                    ))}
                  </div>

                  {/* Breadcrumb */}
                  {(activeFirqah || activeScholar) && (
                    <div className="flex flex-wrap items-center gap-2 text-xs ui-muted">
                      <button type="button" onClick={() => { setSelectedFirqahId(null); setSelectedScholarId(null); }} className="ui-accent hover:underline font-semibold">All Firqe</button>
                      {activeFirqah && (
                        <>
                          <Icon name="chevronRight" className="w-3 h-3" />
                          <button type="button" onClick={() => setSelectedScholarId(null)} className={activeScholar ? 'ui-accent hover:underline font-semibold' : 'ui-text font-semibold'}>{activeFirqah.title}</button>
                        </>
                      )}
                      {activeScholar && (
                        <>
                          <Icon name="chevronRight" className="w-3 h-3" />
                          <span className="ui-text font-semibold">{activeScholar.name} ({selectedScholarBooks.length})</span>
                        </>
                      )}
                    </div>
                  )}

                  {/* LEVEL 1: FIRQAH GRID */}
                  {!activeFirqah && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {FIRQAHS.map(f => {
                        const groupScholars = SCHOLARS.filter(sc => sc.firqah === f.id);
                        const totalBooks = new Set(groupScholars.flatMap(sc => sc.bookIds.filter(id => allBooksMap.has(id)))).size;
                        return (
                          <button key={f.id} type="button" onClick={() => { setSelectedFirqahId(f.id); setSelectedScholarId(null); }} className="text-left rounded-2xl border ui-border ui-surface p-5 space-y-2.5 ui-btn-ghost">
                            <div className="flex items-center justify-between gap-2">
                              <SemanticBadge tone="accent">{f.badge}</SemanticBadge>
                              <span className="text-[10.5px] font-mono ui-muted">{totalBooks} Books</span>
                            </div>
                            <div>
                              <h3 className="font-serif text-base font-bold ui-text tracking-wide">{f.title}</h3>
                              <p className="text-[11px] font-medium ui-accent">{f.subtitle}</p>
                            </div>
                            <p className="text-xs ui-muted leading-relaxed">{f.desc}</p>
                            <div className="pt-1 flex items-center justify-between text-[10.5px] font-semibold ui-text-2">
                              <span>{groupScholars.length} Ulama Groups</span>
                              <span className="ui-accent inline-flex items-center gap-1">Explore <Icon name="arrowRight" className="w-3 h-3" /></span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* LEVEL 2: SCHOLARS INSIDE SELECTED FIRQAH */}
                  {activeFirqah && !activeScholar && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {SCHOLARS.filter(sc => sc.firqah === activeFirqah.id).map(sc => {
                        const count = sc.bookIds.filter(id => allBooksMap.has(id)).length;
                        return (
                          <button key={sc.id} type="button" onClick={() => setSelectedScholarId(sc.id)} className="text-left rounded-2xl border ui-border ui-surface p-5 space-y-2.5 ui-btn-ghost">
                            <div className="flex items-center justify-between gap-2">
                              <SemanticBadge tone="accent">{sc.tag}</SemanticBadge>
                              <span className="text-[10.5px] font-mono ui-muted">{count} Books</span>
                            </div>
                            <h3 className="text-sm font-bold ui-text leading-snug">{sc.name}</h3>
                            <p className="text-[11px] ui-muted">{sc.era}</p>
                            <div className="pt-1 text-[10.5px] font-semibold ui-accent inline-flex items-center gap-1">Open Books <Icon name="arrowRight" className="w-3 h-3" /></div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* LEVEL 3: BOOKS INSIDE SELECTED SCHOLAR */}
                  {activeScholar && (
                    <div className="space-y-4">
                      <div className="rounded-2xl border ui-border ui-surface p-5 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1">
                          <SemanticBadge tone="accent">{activeScholar.tag} • {activeScholar.era}</SemanticBadge>
                          <h2 className="font-serif text-xl font-bold ui-text">{activeScholar.name}</h2>
                          <p className="text-xs ui-muted">{selectedScholarBooks.length} authentic books & treatises indexed below.</p>
                        </div>
                        <button type="button" onClick={() => askAI(`${activeScholar.name} ke ahem fikri/fiqhi mauqif aur unki sabse mutanaza' ya mashhoor ibaraton par neutral, evidence-based audit aur faisla dein.`, 'audit', true)} className="px-4 py-2 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
                          <Icon name="sparkle" className="w-3.5 h-3.5" /> Scholar Audit
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {selectedScholarBooks.map(b => (
                          <button key={b.id} type="button" onClick={() => openAnyBook(b, activeScholar.id)} className="text-left rounded-2xl border ui-border ui-surface p-4 space-y-2.5 ui-btn-ghost flex flex-col justify-between">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <SemanticBadge tone={(b.isLive || LIVE_QURAN_BOOKS[b.id]) ? 'ok' : 'muted'}>{(b.isLive || LIVE_QURAN_BOOKS[b.id]) ? 'Live Text' : 'In-Book Reader'}</SemanticBadge>
                                <span className="text-[10px] font-mono ui-muted">{b.countLabel}</span>
                              </div>
                              <h3 className="text-sm font-bold ui-text leading-snug">{b.title}</h3>
                              <p className="text-[10px] font-bold uppercase tracking-wider ui-accent">{b.uniqueTag}</p>
                              <p className="text-[11px] ui-muted line-clamp-2 leading-relaxed">{b.uniqueDetail}</p>
                            </div>
                            <div className="pt-2 border-t ui-border flex items-center justify-between text-[10px] ui-muted">
                              <span className="truncate">{b.numberingSystem}</span>
                              <span className="ui-accent font-semibold shrink-0 ml-2">Open →</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* FLAT CATALOGS: SUNNI / SHIA / BRANCHES */}
              {(hadithTab === 'sunni' || hadithTab === 'shia' || hadithTab === 'branches') && !activeBookIsOpen && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[220px]">
                      <Icon name="search" className="w-3.5 h-3.5 ui-muted absolute left-3 top-1/2 -translate-y-1/2" />
                      <input value={catalogSearch} onChange={e => { setCatalogSearch(e.target.value); setCatalogVisible(30); }} placeholder="Search book, author or unique tag..." className="w-full rounded-xl border ui-border ui-surface pl-9 pr-3 py-2 text-xs ui-text outline-none" />
                    </div>
                  </div>
                  <CategoryChipBar options={categoryOptions} value={catalogCategory} onChange={(c) => { setCatalogCategory(c); setCatalogVisible(30); }} />
                  <div className="text-[11px] ui-muted">Showing {Math.min(catalogVisible, filteredCatalogBooks.length)} of {filteredCatalogBooks.length} books</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {filteredCatalogBooks.slice(0, catalogVisible).map(b => (
                      <button key={b.id} type="button" onClick={() => openAnyBook(b)} className="text-left rounded-2xl border ui-border ui-surface p-4 space-y-2.5 ui-btn-ghost flex flex-col justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <SemanticBadge tone={(b.isLive || LIVE_QURAN_BOOKS[b.id]) ? 'ok' : 'muted'}>{(b.isLive || LIVE_QURAN_BOOKS[b.id]) ? 'Live Text' : 'AI Reader'}</SemanticBadge>
                            <span className="text-[10px] font-mono ui-muted">{b.countLabel}</span>
                          </div>
                          <h3 className="text-sm font-bold ui-text leading-snug">{b.title}</h3>
                          {b.author && <p className="text-[10.5px] ui-muted">{b.author}</p>}
                          <p className="text-[9.5px] font-bold uppercase tracking-wider ui-accent">{b.uniqueTag}</p>
                          <p className="text-[11px] ui-muted line-clamp-2 leading-relaxed">{b.uniqueDetail}</p>
                        </div>
                        <div className="pt-2 border-t ui-border flex items-center justify-between text-[10px] ui-muted">
                          <span className="truncate">{b.numberingSystem}</span>
                          <span className="ui-accent font-semibold shrink-0 ml-2">Open →</span>
                        </div>
                      </button>
                    ))}
                  </div>
                  {filteredCatalogBooks.length > catalogVisible && (
                    <div className="flex justify-center gap-2 pt-2">
                      <button type="button" onClick={() => setCatalogVisible(v => v + 30)} className="px-4 py-2 rounded-xl border ui-border ui-surface ui-btn-ghost text-xs font-semibold">Show 30 More</button>
                      <button type="button" onClick={() => setCatalogVisible(filteredCatalogBooks.length)} className="px-4 py-2 rounded-xl text-xs font-bold" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>Show All ({filteredCatalogBooks.length})</button>
                    </div>
                  )}
                </div>
              )}

              {/* ACTIVE SUNNI BOOK READER */}
              {activeSunniBook && (
                activeSunniBook.isLive ? (
                  <div className="space-y-4">
                    {renderUniqueBookHeader(activeSunniBook, getExternalBookUrl(activeSunniBook, 'sunni'))}
                    <div className="rounded-2xl border ui-border ui-surface p-3.5 flex flex-wrap items-center gap-2">
                      <select value={sunniSection} onChange={e => { setSunniSection(e.target.value); setSunniVisible(25); }} className="rounded-xl border ui-border ui-surface-2 px-3 py-1.5 text-xs ui-text outline-none max-w-[230px]">
                        <option value="all">All Books / Sections</option>
                        {(sunniCache[activeSunniBook.id]?.sections || []).map(sec => <option key={sec.num} value={sec.num}>{sec.num}. {sec.name}</option>)}
                      </select>
                      <input value={sunniLookup} onChange={e => { setSunniLookup(e.target.value); setSunniVisible(25); }} placeholder="Intl #, Arabic #, 22:37, or word..." className="flex-1 min-w-[180px] rounded-xl border ui-border ui-surface-2 px-3 py-1.5 text-xs ui-text outline-none" />
                      {['ar', 'ur', 'en'].map(l => (
                        <button key={l} type="button" onClick={() => setSunniLangs(p => ({ ...p, [l]: !p[l] }))} className="px-2.5 py-1 rounded-lg border text-[10.5px] font-bold uppercase" style={sunniLangs[l] ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : { borderColor: 'var(--border)', color: 'var(--muted)' }}>
                          {l}
                        </button>
                      ))}
                    </div>

                    {sunniLoading && (
                      <div className="rounded-2xl border ui-border ui-surface p-12 text-center space-y-2">
                        <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin mx-auto" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
                        <p className="text-xs ui-muted">Loading {activeSunniBook.title} (Arabic + Urdu + English)...</p>
                      </div>
                    )}
                    {!sunniLoading && sunniError && (
                      <div className="rounded-2xl border p-5 text-xs space-y-2" style={{ backgroundColor: 'var(--err-bg)', borderColor: 'var(--err-border)', color: 'var(--err-text)' }}>
                        <p>{sunniError}</p>
                        <button type="button" onClick={() => loadSunniBook(activeSunniBook)} className="px-3 py-1 rounded-lg border ui-border ui-surface ui-text font-semibold">Retry</button>
                      </div>
                    )}
                    {!sunniLoading && !sunniError && (
                      <div className="space-y-3.5">
                        <div className="text-[11px] ui-muted">Showing {Math.min(sunniVisible, filteredSunniHadiths.length)} of {filteredSunniHadiths.length} narrations</div>
                        {filteredSunniHadiths.slice(0, sunniVisible).map(h => {
                          const hiKey = `sunni:${activeSunniBook.id}:${h.hadithnumber}`;
                          const hi = hinglishCache[hiKey];
                          const bId = `${activeSunniBook.id}:${h.hadithnumber}`;
                          const isSaved = bookmarks.sunni.some(x => x.id === bId);
                          const sunnahLink = activeSunniBook.sunnahSlug ? `https://sunnah.com/${activeSunniBook.sunnahSlug}:${h.hadithnumber}` : getExternalBookUrl(activeSunniBook, 'sunni');
                          return (
                            <div key={h.hadithnumber} className="rounded-2xl border ui-border ui-surface p-4 sm:p-5 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <SemanticBadge tone="accent">Intl #{h.hadithnumber}</SemanticBadge>
                                  {h.arabicnumber && h.arabicnumber !== h.hadithnumber && <SemanticBadge tone="muted">Arabic #{h.arabicnumber}</SemanticBadge>}
                                  {h.bookNum && h.inBookNum && <SemanticBadge tone="muted">Book {h.bookNum}:{h.inBookNum}</SemanticBadge>}
                                  {(h.grades || []).slice(0, 1).map((g, gi) => <SemanticBadge key={gi} tone={/sahih/i.test(g.grade) ? 'ok' : /hasan/i.test(g.grade) ? 'accent' : 'warn'}>{g.grade}</SemanticBadge>)}
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button type="button" onClick={() => translateSingleHinglish(hiKey, h.english || h.urdu || h.arabic, `${activeSunniBook.title} ${h.hadithnumber}`)} disabled={translatingKey === hiKey} className="px-2 py-1 rounded-lg border ui-border ui-btn-ghost text-[10px] font-semibold inline-flex items-center gap-1">
                                    <Icon name="translate" className="w-3 h-3" /> {translatingKey === hiKey ? '...' : hi ? 'HI Ready' : 'Hinglish'}
                                  </button>
                                  <button type="button" onClick={() => askAI(`${activeSunniBook.title} Intl #${h.hadithnumber} ki poori tahqeeq (sanad, rawi, sahih/zaeef aur kyu) aur Hinglish tashreeh dein:\n${h.english || h.arabic}`, 'hadith', true)} className="px-2 py-1 rounded-lg border ui-border ui-btn-ghost text-[10px] font-semibold inline-flex items-center gap-1">
                                    <Icon name="sparkle" className="w-3 h-3" /> AI Audit
                                  </button>
                                  <button type="button" onClick={() => toggleHadithBookmark('sunni', { id: bId, book: activeSunniBook.title, number: h.hadithnumber, arabic: h.arabic, english: h.english })} className="p-1.5 rounded-lg border ui-border ui-btn-ghost" style={isSaved ? { color: 'var(--accent)' } : undefined}>
                                    <Icon name={isSaved ? 'bookmarkFill' : 'bookmark'} className="w-3.5 h-3.5" />
                                  </button>
                                  <a href={sunnahLink} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg border ui-border ui-btn-ghost" title="Verify on Sunnah.com"><Icon name="external" className="w-3.5 h-3.5" /></a>
                                </div>
                              </div>
                              {sunniLangs.ar && h.arabic && <p dir="rtl" className="font-arabic-sm text-xl text-right ui-text leading-[2.2]">{h.arabic}</p>}
                              {sunniLangs.ur && h.urdu && <p dir="rtl" className="font-urdu text-lg text-right ui-text-2 pt-2 border-t ui-border">{h.urdu}</p>}
                              {sunniLangs.en && h.english && <p className="text-[12.5px] leading-relaxed ui-text-2 pt-2 border-t ui-border">{h.english}</p>}
                              {hi && <div className="rounded-xl border ui-border ui-surface-2 p-3 text-xs leading-relaxed ui-text"><span className="block text-[9.5px] font-bold uppercase tracking-wider ui-accent mb-1">Hinglish</span>{hi}</div>}
                            </div>
                          );
                        })}
                        {filteredSunniHadiths.length > sunniVisible && (
                          <div className="text-center pt-2">
                            <button type="button" onClick={() => setSunniVisible(v => v + 25)} className="px-5 py-2 rounded-xl border ui-border ui-surface ui-btn-ghost text-xs font-semibold">Load 25 More ({filteredSunniHadiths.length - sunniVisible} left)</button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : renderAiBookExplorer(activeSunniBook, 'sunni')
              )}

              {/* ACTIVE SHIA BOOK READER */}
              {activeShiaBook && (
                activeShiaBook.isLive ? (
                  <div className="space-y-4">
                    {renderUniqueBookHeader(activeShiaBook, getExternalBookUrl(activeShiaBook, 'shia'))}
                    {shiaError && (
                      <div className="rounded-2xl border p-4 text-xs space-y-2" style={{ backgroundColor: 'var(--warn-bg)', borderColor: 'var(--warn-border)', color: 'var(--warn-text)' }}>
                        <p>{shiaError}</p>
                        <button type="button" onClick={() => loadShiaBook(activeShiaBook)} className="px-3 py-1 rounded-lg border ui-border ui-surface ui-text font-semibold">Retry Live API</button>
                      </div>
                    )}
                    {!shiaError ? (
                      <>
                        <div className="rounded-2xl border ui-border ui-surface p-3.5 flex flex-wrap items-center gap-2">
                          <select value={shiaChapter} onChange={e => { setShiaChapter(e.target.value); setShiaVisible(25); }} className="rounded-xl border ui-border ui-surface-2 px-3 py-1.5 text-xs ui-text outline-none max-w-[230px]">
                            <option value="all">All Chapters</option>
                            {(shiaCache[activeShiaBook.thaqalaynId || activeShiaBook.id]?.chapters || []).map(ch => <option key={ch} value={ch}>{ch}</option>)}
                          </select>
                          <input value={shiaLookup} onChange={e => { setShiaLookup(e.target.value); setShiaVisible(25); }} placeholder="Hadith # or search word..." className="flex-1 min-w-[180px] rounded-xl border ui-border ui-surface-2 px-3 py-1.5 text-xs ui-text outline-none" />
                          {['ar', 'en'].map(l => (
                            <button key={l} type="button" onClick={() => setShiaLangs(p => ({ ...p, [l]: !p[l] }))} className="px-2.5 py-1 rounded-lg border text-[10.5px] font-bold uppercase" style={shiaLangs[l] ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : { borderColor: 'var(--border)', color: 'var(--muted)' }}>
                              {l}
                            </button>
                          ))}
                        </div>
                        {shiaLoading ? (
                          <div className="rounded-2xl border ui-border ui-surface p-12 text-center space-y-2">
                            <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin mx-auto" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
                            <p className="text-xs ui-muted">Loading {activeShiaBook.title} from Thaqalayn...</p>
                          </div>
                        ) : (
                          <div className="space-y-3.5">
                            <div className="text-[11px] ui-muted">Showing {Math.min(shiaVisible, filteredShiaHadiths.length)} of {filteredShiaHadiths.length} narrations</div>
                            {filteredShiaHadiths.slice(0, shiaVisible).map(h => {
                              const hiKey = `shia:${activeShiaBook.id}:${h.id}`;
                              const hi = hinglishCache[hiKey];
                              const bId = `${activeShiaBook.id}:${h.id}`;
                              const isSaved = bookmarks.shia.some(x => x.id === bId);
                              return (
                                <div key={h.id} className="rounded-2xl border ui-border ui-surface p-4 sm:p-5 space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <SemanticBadge tone="accent">#{h.id}</SemanticBadge>
                                      <SemanticBadge tone="muted">{h.chapter}</SemanticBadge>
                                      {h.majlisiGrading && <SemanticBadge tone={/sahih/i.test(h.majlisiGrading) ? 'ok' : /muwaththaq|hasan/i.test(h.majlisiGrading) ? 'accent' : 'warn'}>Majlisi: {h.majlisiGrading}</SemanticBadge>}
                                      {h.mohseniGrading && <SemanticBadge tone="muted">Muhsini: {h.mohseniGrading}</SemanticBadge>}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <button type="button" onClick={() => translateSingleHinglish(hiKey, h.english || h.arabic, `${activeShiaBook.title} #${h.id}`)} disabled={translatingKey === hiKey} className="px-2 py-1 rounded-lg border ui-border ui-btn-ghost text-[10px] font-semibold inline-flex items-center gap-1">
                                        <Icon name="translate" className="w-3 h-3" /> {translatingKey === hiKey ? '...' : hi ? 'HI Ready' : 'Hinglish'}
                                      </button>
                                      <button type="button" onClick={() => askAI(`${activeShiaBook.title} Hadith #${h.id} (${h.chapter}) ka Rijal audit, Quran/Sunni cross-check aur Hinglish tashreeh dein:\n${h.english || h.arabic}`, 'audit', true)} className="px-2 py-1 rounded-lg border ui-border ui-btn-ghost text-[10px] font-semibold inline-flex items-center gap-1">
                                        <Icon name="sparkle" className="w-3 h-3" /> AI Audit
                                      </button>
                                      <button type="button" onClick={() => toggleHadithBookmark('shia', { id: bId, book: activeShiaBook.title, number: h.id, arabic: h.arabic, english: h.english })} className="p-1.5 rounded-lg border ui-border ui-btn-ghost" style={isSaved ? { color: 'var(--accent)' } : undefined}>
                                        <Icon name={isSaved ? 'bookmarkFill' : 'bookmark'} className="w-3.5 h-3.5" />
                                      </button>
                                      {h.url && <a href={h.url} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg border ui-border ui-btn-ghost"><Icon name="external" className="w-3.5 h-3.5" /></a>}
                                    </div>
                                  </div>
                                  {shiaLangs.ar && h.arabic && <p dir="rtl" className="font-arabic-sm text-xl text-right ui-text leading-[2.2]">{h.arabic}</p>}
                                  {shiaLangs.en && h.english && <p className="text-[12.5px] leading-relaxed ui-text-2 pt-2 border-t ui-border">{h.english}</p>}
                                  {hi && <div className="rounded-xl border ui-border ui-surface-2 p-3 text-xs leading-relaxed ui-text"><span className="block text-[9.5px] font-bold uppercase tracking-wider ui-accent mb-1">Hinglish</span>{hi}</div>}
                                </div>
                              );
                            })}
                            {filteredShiaHadiths.length > shiaVisible && (
                              <div className="text-center pt-2">
                                <button type="button" onClick={() => setShiaVisible(v => v + 25)} className="px-5 py-2 rounded-xl border ui-border ui-surface ui-btn-ghost text-xs font-semibold">Load 25 More ({filteredShiaHadiths.length - shiaVisible} left)</button>
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <AiBookReader
                        key={`shia_fb:${activeShiaBook.id}`}
                        bookKey={`shia:${activeShiaBook.id}`}
                        meta={activeShiaBook}
                        externalUrl={getExternalBookUrl(activeShiaBook, 'shia')}
                        bookReaderCache={bookReaderCache}
                        setBookReaderCache={setBookReaderCache}
                        userApiKey={userApiKey}
                        onLaunchAudit={(prompt) => askAI(prompt, 'audit', true)}
                        notify={notify}
                      />
                    )}
                  </div>
                ) : renderAiBookExplorer(activeShiaBook, 'shia')
              )}

              {/* ACTIVE BRANCH / MODERN BOOK READER */}
              {activeBranchBook && renderAiBookExplorer(activeBranchBook, 'branch')}
            </div>
          </div>
        )}

        {/* --- VIEW 4: DEDICATED TAHQEEQ LAB --- */}
        {view === 'tahqeeq' && (
          <div className="flex-1 flex overflow-hidden relative">
            {mobileChatListOpen && <div className="fixed inset-0 bg-black/60 z-30 lg:hidden" onClick={() => setMobileChatListOpen(false)} />}
            <aside className={`${mobileChatListOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} fixed lg:relative inset-y-0 left-0 z-40 lg:z-0 w-64 shrink-0 border-r ui-border ui-surface flex flex-col transition-transform duration-200`}>
              <div className="p-3 border-b ui-border space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <button type="button" onClick={handleNewChat} className="flex-1 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
                    <Icon name="plus" className="w-3.5 h-3.5" /> New Chat
                  </button>
                  <button type="button" onClick={() => setMobileChatListOpen(false)} className="lg:hidden p-2 ui-muted"><Icon name="x" className="w-4 h-4" /></button>
                </div>
                <input value={sessionSearch} onChange={e => setSessionSearch(e.target.value)} placeholder="Search chats..." className="w-full rounded-xl border ui-border ui-surface-2 px-3 py-1.5 text-xs ui-text outline-none" />
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scroll">
                {filteredSessions.map(s => {
                  const active = s.id === activeSession?.id;
                  return (
                    <div key={s.id} className="rounded-xl border px-2.5 py-2 space-y-1.5" style={active ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)' } : { borderColor: 'transparent' }}>
                      {renamingId === s.id ? (
                        <div className="flex gap-1">
                          <input autoFocus value={renameDraft} onChange={e => setRenameDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { setSessions(p => p.map(x => x.id === s.id ? { ...x, title: renameDraft.trim() || x.title } : x)); setRenamingId(null); } }} className="flex-1 min-w-0 rounded border ui-border ui-surface px-1.5 py-0.5 text-[11px] ui-text outline-none" />
                          <button type="button" onClick={() => { setSessions(p => p.map(x => x.id === s.id ? { ...x, title: renameDraft.trim() || x.title } : x)); setRenamingId(null); }} className="ui-accent"><Icon name="check" className="w-3 h-3" /></button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => { setActiveSessionId(s.id); setMobileChatListOpen(false); }} className="w-full text-left text-[11.5px] font-medium ui-text truncate block">
                          {s.pinned && '★ '}{s.title}
                        </button>
                      )}
                      <div className="flex items-center gap-2 text-[10px] ui-muted">
                        <button type="button" onClick={() => setSessions(p => p.map(x => x.id === s.id ? { ...x, pinned: !x.pinned } : x))} title="Pin"><Icon name="pin" className="w-3 h-3" /></button>
                        <button type="button" onClick={() => { setRenamingId(s.id); setRenameDraft(s.title); }} title="Rename"><Icon name="edit" className="w-3 h-3" /></button>
                        {deleteArmedId === s.id ? (
                          <button type="button" onClick={() => { setSessions(p => { const next = p.filter(x => x.id !== s.id); if (next.length === 0) { const fresh = createSession(); setActiveSessionId(fresh.id); return [fresh]; } if (activeSessionId === s.id) setActiveSessionId(next[0].id); return next; }); setDeleteArmedId(null); }} className="font-bold" style={{ color: 'var(--err-text)' }}>Confirm?</button>
                        ) : (
                          <button type="button" onClick={() => setDeleteArmedId(s.id)} title="Delete"><Icon name="trash" className="w-3 h-3" /></button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </aside>

            <div className="flex-1 min-w-0 flex flex-col">
              <div className="px-4 py-2.5 border-b ui-border ui-surface flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => setMobileChatListOpen(true)} className="lg:hidden px-2.5 py-1 rounded-lg border ui-border ui-btn-ghost text-[10.5px] font-semibold inline-flex items-center gap-1">
                    <Icon name="history" className="w-3.5 h-3.5" /> Chats
                  </button>
                  {[
                    { id: 'audit', label: 'Dalail Audit' },
                    { id: 'hadith', label: 'Hadith Check' },
                    { id: 'tafseer', label: 'Word / Ayat' },
                    { id: 'qa', label: 'Quick Q&A' }
                  ].map(m => (
                    <button key={m.id} type="button" onClick={() => setAiMode(m.id)} className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold" style={aiMode === m.id ? { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)', color: 'var(--accent-text)' } : { borderColor: 'var(--border)', color: 'var(--text-2)' }}>
                      {m.label}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={handleExportSessionMd} disabled={activeMessages.length === 0} className="px-2.5 py-1 rounded-lg border ui-border ui-btn-ghost text-[10.5px] font-semibold inline-flex items-center gap-1 disabled:opacity-35">
                  <Icon name="download" className="w-3 h-3" /> Export .md
                </button>
              </div>
              <div className={`flex-1 overflow-y-auto custom-scroll ${showAudioDock && activeSurah ? 'pb-24' : ''}`}>
                {renderConversationStream(false)}
              </div>
              <div className={showAudioDock && activeSurah ? 'pb-20 md:pb-0' : ''}>
                {renderComposer(false)}
              </div>
            </div>
          </div>
        )}

        {/* --- VIEW 5: SAVED LIBRARY --- */}
        {view === 'saved' && (
          <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 pb-28 custom-scroll">
            <div className="max-w-5xl mx-auto space-y-5 fade-in">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'quran', label: `Quran (${bookmarks.quran.length})` },
                  { id: 'sunni', label: `Sunni (${bookmarks.sunni.length})` },
                  { id: 'shia', label: `Shia (${bookmarks.shia.length})` },
                  { id: 'verdicts', label: `AI Verdicts (${bookmarks.verdicts.length})` }
                ].map(t => (
                  <button key={t.id} type="button" onClick={() => setSavedTab(t.id)} className="px-3.5 py-2 rounded-xl border text-xs font-semibold" style={savedTab === t.id ? { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)', color: 'var(--accent-text)' } : { borderColor: 'var(--border)', color: 'var(--text-2)' }}>
                    {t.label}
                  </button>
                ))}
              </div>

              {savedTab === 'quran' && (
                bookmarks.quran.length === 0 ? <p className="text-xs ui-muted py-10 text-center">Koi Quran Ayah saved nahi hai.</p> : (
                  <div className="space-y-3">
                    {bookmarks.quran.map(item => (
                      <div key={item.id} className="rounded-2xl border ui-border ui-surface p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <SemanticBadge tone="accent">Surah {item.id}</SemanticBadge>
                          <div className="flex gap-2">
                            <button type="button" onClick={() => openSurahByNumber(item.surahNum, item.ayahNum)} className="text-[11px] font-semibold ui-accent">Open</button>
                            <button type="button" onClick={() => toggleQuranBookmark(item.surahNum, item.ayahNum)} className="text-[11px] ui-muted">Remove</button>
                          </div>
                        </div>
                        <p dir="rtl" className="font-arabic-sm text-xl text-right ui-text">{item.arabic}</p>
                        {item.urdu && <p dir="rtl" className="font-urdu text-base text-right ui-text-2">{item.urdu}</p>}
                      </div>
                    ))}
                  </div>
                )
              )}

              {(savedTab === 'sunni' || savedTab === 'shia') && (
                (bookmarks[savedTab] || []).length === 0 ? <p className="text-xs ui-muted py-10 text-center">Koi {savedTab} Hadith saved nahi hai.</p> : (
                  <div className="space-y-3">
                    {bookmarks[savedTab].map(item => (
                      <div key={item.id} className="rounded-2xl border ui-border ui-surface p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <SemanticBadge tone="accent">{item.book} #{item.number}</SemanticBadge>
                          <button type="button" onClick={() => toggleHadithBookmark(savedTab, item)} className="text-[11px] ui-muted">Remove</button>
                        </div>
                        {item.arabic && <p dir="rtl" className="font-arabic-sm text-lg text-right ui-text">{item.arabic}</p>}
                        {item.english && <p className="text-xs ui-text-2 leading-relaxed">{item.english}</p>}
                      </div>
                    ))}
                  </div>
                )
              )}

              {savedTab === 'verdicts' && (
                bookmarks.verdicts.length === 0 ? <p className="text-xs ui-muted py-10 text-center">Koi AI Verdict saved nahi hai.</p> : (
                  <div className="space-y-3">
                    {bookmarks.verdicts.map(v => {
                      const rm = FINAL_RULING_META[v.finalRuling] || { label: v.finalRuling, tone: 'warn' };
                      return (
                        <div key={v.id} className="rounded-2xl border ui-border ui-surface p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <SemanticBadge tone={rm.tone}>{rm.label}</SemanticBadge>
                            <button type="button" onClick={() => setBookmarks(p => ({ ...p, verdicts: p.verdicts.filter(x => x.id !== v.id) }))} className="text-[11px] ui-muted">Remove</button>
                          </div>
                          <h4 className="text-sm font-bold ui-text">{v.topic}</h4>
                          <p className="text-xs ui-text-2 leading-relaxed">{v.finalFaisla}</p>
                        </div>
                      );
                    })}
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {/* --- PERSISTENT FLOATING AUDIO DOCK --- */}
        {showAudioDock && activeSurah && (
          <div className="fixed bottom-16 md:bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] md:w-[640px] rounded-2xl border ui-border ui-surface shadow-2xl px-3.5 py-2.5 flex items-center gap-3 z-30">
            <button type="button" onClick={togglePlay} className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
              <Icon name={isPlaying ? 'pause' : 'play'} className="w-4 h-4" />
            </button>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="font-semibold ui-text shrink-0">{activeSurah.englishName}</span>
                  <select value={activeReciter.id} onChange={e => handleReciterChange(e.target.value)} className="rounded-md border ui-border ui-surface-2 px-1.5 py-0.5 text-[10px] ui-text outline-none min-w-0 max-w-[165px]" title="Switch Quran Reciter">
                    {renderReciterOptions()}
                  </select>
                  {audioStatus === 'loading' && <span className="text-[9.5px] ui-accent animate-pulse shrink-0">Buffering...</span>}
                  {audioStatus === 'error' && <span className="text-[9.5px] shrink-0" style={{ color: 'var(--err-text)' }}>Try other Qari</span>}
                </div>
                <span className="font-mono ui-muted shrink-0">{formatTime(audioTime)} / {formatTime(audioDuration)}</span>
              </div>
              <div className="relative h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-2)' }}>
                <div className="h-full transition-all duration-150" style={{ width: `${audioProgress}%`, backgroundColor: 'var(--accent)' }} />
                <input
                  type="range"
                  min="0"
                  max={audioDuration || 0}
                  value={audioTime || 0}
                  onChange={e => {
                    const v = Number(e.target.value);
                    if (audioRef.current) audioRef.current.currentTime = v;
                    setAudioTime(v);
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
            </div>
            <button type="button" onClick={() => setSettings(p => ({ ...p, hifzLoop: !p.hifzLoop }))} className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0" style={settings.hifzLoop ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : { borderColor: 'var(--border)', color: 'var(--muted)' }} title="Hifz Loop">
              <Icon name="repeat" className="w-3.5 h-3.5" />
            </button>
            <select value={settings.playbackRate} onChange={e => handleSpeedChange(Number(e.target.value))} className="hidden sm:block rounded-lg border ui-border ui-surface-2 px-1.5 py-1 text-[10px] ui-text outline-none">
              {[0.75, 1, 1.25, 1.5].map(r => <option key={r} value={r}>{r}x</option>)}
            </select>
            <button type="button" onClick={() => { audioRef.current?.pause(); setIsPlaying(false); setShowAudioDock(false); }} className="w-7 h-7 rounded-lg border ui-border ui-btn-ghost flex items-center justify-center shrink-0" title="Hide Audio Bar">
              <Icon name="x" className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* --- MOBILE BOTTOM NAV --- */}
        <nav className="md:hidden h-14 shrink-0 border-t ui-border ui-surface grid grid-cols-5 z-20">
          {navItems.map(item => (
            <button key={item.id} type="button" onClick={() => setView(item.id)} className="flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold" style={view === item.id ? { color: 'var(--accent)' } : { color: 'var(--muted)' }}>
              <Icon name={item.icon} className="w-4 h-4" />
              {item.label.split(' ')[0]}
            </button>
          ))}
        </nav>
      </div>

      {/* --- QUICK AI SLIDE-OVER DRAWER (Starts CLOSED) --- */}
      {quickAiOpen && (
        <div className="fixed inset-0 bg-black/60 z-40" onClick={() => setQuickAiOpen(false)} />
      )}
      <div className={`fixed inset-y-0 right-0 w-[440px] max-w-full border-l ui-border ui-surface z-50 flex flex-col transition-transform duration-250 ${quickAiOpen ? 'translate-x-0 shadow-2xl' : 'translate-x-full invisible pointer-events-none'}`}>
        <div className="h-14 px-4 border-b ui-border flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-bold ui-accent tracking-wider uppercase truncate">Quick Tahqeeq AI</div>
            <div className="text-[9.5px] ui-muted">Quran • Sahih/Zaeef • Seedha Faisla</div>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => { setQuickAiOpen(false); setView('tahqeeq'); }} className="px-2 py-1 rounded-lg border ui-border ui-btn-ghost text-[10px] font-semibold">Full Lab</button>
            <button type="button" onClick={() => setQuickAiOpen(false)} className="w-8 h-8 rounded-lg border ui-border ui-btn-ghost flex items-center justify-center" title="Close AI">
              <Icon name="x" className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto custom-scroll">
          {renderConversationStream(true)}
        </div>
        {renderComposer(true)}
      </div>

      {/* --- COMMAND PALETTE (Ctrl+K) --- */}
      {cmdOpen && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-start justify-center pt-[12vh] px-4" onClick={() => setCmdOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl border ui-border ui-surface shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-2.5 px-4 py-3 border-b ui-border">
              <Icon name="search" className="w-4 h-4 ui-accent" />
              <input autoFocus value={cmdQuery} onChange={e => setCmdQuery(e.target.value)} placeholder="Type 2:255, Surah name, book, or question..." className="flex-1 bg-transparent text-sm ui-text outline-none" />
              <button type="button" onClick={() => setCmdOpen(false)} className="text-[10px] ui-muted border ui-border px-1.5 py-0.5 rounded">Esc</button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1 custom-scroll">
              {commandResults.map(res => (
                <button key={res.id} type="button" onClick={() => { res.action(); setCmdOpen(false); }} className="w-full text-left px-3 py-2.5 rounded-xl ui-btn-ghost flex items-center justify-between gap-2 text-xs">
                  <span className="truncate ui-text">{res.label}</span>
                  <SemanticBadge tone="muted">{res.type}</SemanticBadge>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* --- PREFERENCES MODAL --- */}
      {settingsOpen && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setSettingsOpen(false)}>
          <div className="w-full max-w-md rounded-2xl border ui-border ui-surface shadow-2xl p-6 space-y-5 max-h-[88vh] overflow-y-auto custom-scroll" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b ui-border pb-3">
              <h3 className="font-serif text-sm font-bold tracking-[0.2em] uppercase ui-accent">Preferences</h3>
              <button type="button" onClick={() => setSettingsOpen(false)} className="w-8 h-8 rounded-lg border ui-border ui-btn-ghost flex items-center justify-center"><Icon name="x" className="w-4 h-4" /></button>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest ui-muted">Theme</label>
              <div className="grid grid-cols-3 gap-2">
                {Object.values(THEMES).map(t => (
                  <button key={t.id} type="button" onClick={() => setSettings(p => ({ ...p, theme: t.id }))} className="py-2 rounded-xl border text-xs font-semibold" style={settings.theme === t.id ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : { borderColor: 'var(--border)', color: 'var(--text-2)' }}>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest ui-muted">Arabic Font Size ({settings.fontSize}px)</label>
              <input type="range" min="24" max="68" value={settings.fontSize} onChange={e => setSettings(p => ({ ...p, fontSize: Number(e.target.value) }))} className="w-full" />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest ui-muted">Quran Audio Reciter ({recitersList.length} Qaris)</label>
              <select value={activeReciter.id} onChange={e => handleReciterChange(e.target.value)} className="w-full rounded-xl border ui-border ui-surface-2 px-3 py-2.5 text-xs ui-text outline-none">
                {renderReciterOptions()}
              </select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-widest ui-muted">AI Hinglish Voice (TTS)</label>
                <button type="button" onClick={() => setSettings(p => ({ ...p, useAiTts: p.useAiTts === false ? true : false }))} className="text-[10px] font-semibold px-2 py-0.5 rounded border" style={settings.useAiTts !== false ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : { borderColor: 'var(--border)', color: 'var(--muted)' }}>
                  {settings.useAiTts !== false ? 'Gemini AI Voice ON' : 'Browser Hindi Only'}
                </button>
              </div>
              <select value={settings.ttsVoice || TTS_VOICES[0].id} onChange={e => setSettings(p => ({ ...p, ttsVoice: e.target.value }))} className="w-full rounded-xl border ui-border ui-surface-2 px-3 py-2.5 text-xs ui-text outline-none">
                {TTS_VOICES.map(v => <option key={v.id} value={v.id}>{v.label}</option>)}
              </select>
            </div>

            <div className="space-y-2">
              {[
                { key: 'autoScroll', label: 'Hands-free Auto Scroll (while playing)' },
                { key: 'hifzLoop', label: 'Hifz Loop (repeat Surah)' }
              ].map(opt => (
                <button key={opt.key} type="button" onClick={() => setSettings(p => ({ ...p, [opt.key]: !p[opt.key] }))} className="w-full px-3 py-2.5 rounded-xl border ui-border ui-surface-2 flex items-center justify-between text-xs ui-text">
                  <span>{opt.label}</span>
                  <span className="text-[10px] font-bold" style={{ color: settings[opt.key] ? 'var(--ok-text)' : 'var(--muted)' }}>{settings[opt.key] ? 'ON' : 'OFF'}</span>
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest ui-muted">Gemini API Key (Personal Test)</label>
              <div className="flex gap-2">
                <input type="password" value={apiKeyDraft} onChange={e => setApiKeyDraft(e.target.value)} placeholder="Paste key..." className="flex-1 rounded-xl border ui-border ui-surface-2 px-3 py-2 text-xs ui-text outline-none" />
                <button type="button" onClick={() => { setUserApiKey(apiKeyDraft.trim()); try { localStorage.setItem(STORAGE_KEYS.apiKey, apiKeyDraft.trim()); } catch {} notify('API key updated'); }} className="px-3.5 py-2 rounded-xl text-xs font-bold" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
                  Save
                </button>
              </div>
              <p className="text-[10px] ui-muted">Public app deploy karne se pehle is key ko backend proxy par move karke rotate zaroor karein.</p>
            </div>

            <div className="pt-3 border-t ui-border flex items-center justify-between gap-2 text-[11px]">
              <span className="ui-muted">Cached Hinglish: {Object.keys(hinglishCache).length} • Books: {Object.keys(bookReaderCache).length}</span>
              {clearCacheArmed ? (
                <button type="button" onClick={() => { setHinglishCache({}); setBookReaderCache({}); setVerifiedAyahs({}); setClearCacheArmed(false); notify('Local cache cleared'); }} className="px-3 py-1 rounded-lg border font-bold" style={{ backgroundColor: 'var(--err-bg)', borderColor: 'var(--err-border)', color: 'var(--err-text)' }}>
                  Confirm Clear
                </button>
              ) : (
                <button type="button" onClick={() => setClearCacheArmed(true)} className="px-3 py-1 rounded-lg border ui-border ui-btn-ghost font-semibold">
                  Clear Cache
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full border ui-border ui-surface shadow-2xl text-xs font-semibold ui-accent fade-in">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AlMuallimApp />
    </ErrorBoundary>
  );
}
