import { useState, useRef } from "react";

const API = "http://localhost:8000/api/v1";

const COLORS = {
  bg: "#f5f7f5",
  surface: "#ffffff",
  card: "#f0f4f0",
  border: "#dde8dd",
  accent: "#22a84a",
  accentHover: "#1a8f3c",
  accentLight: "rgba(34,168,74,0.10)",
  green: "#22a84a",
  yellow: "#d97706",
  red: "#dc2626",
  blue: "#3b82f6",
  textPrimary: "#111a13",
  textSecondary: "#4b6150",
  textMuted: "#8fa98f",
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: ${COLORS.bg}; color: ${COLORS.textPrimary}; font-family: 'Inter', system-ui, sans-serif; }
  .app { min-height: 100vh; }

  .nav {
    background: ${COLORS.surface};
    border-bottom: 1px solid ${COLORS.border};
    padding: 0 36px;
    display: flex; align-items: center; gap: 8px;
    height: 60px; position: sticky; top: 0; z-index: 100;
    box-shadow: 0 1px 4px rgba(34,168,74,0.06);
  }
  .nav-brand {
    font-size: 15px; font-weight: 800; color: #ffffff;
    letter-spacing: -0.3px; margin-right: 20px;
    display: flex; align-items: center; gap: 8px;
    background: #111a13; padding: 7px 16px 7px 12px; border-radius: 99px;
  }
  .nav-brand .star {
    font-size: 22px; color: #ffffff;
    filter: drop-shadow(0 0 6px #ffffff) drop-shadow(0 0 14px rgba(255,255,255,0.8));
    animation: starPulse 2s ease-in-out infinite;
  }
  @keyframes starPulse {
    0%, 100% { filter: drop-shadow(0 0 4px #ffffff) drop-shadow(0 0 10px rgba(255,255,255,0.7)); }
    50%       { filter: drop-shadow(0 0 12px #ffffff) drop-shadow(0 0 28px rgba(255,255,255,0.9)); }
  }
  .nav-tab {
    background: none; border: none; cursor: pointer;
    color: ${COLORS.textSecondary}; font-size: 14px; font-weight: 500;
    padding: 7px 16px; border-radius: 99px; transition: all 0.15s; font-family: inherit;
  }
  .nav-tab:hover { color: ${COLORS.accent}; background: ${COLORS.accentLight}; }
  .nav-tab.active { color: ${COLORS.accent}; background: ${COLORS.accentLight}; font-weight: 700; }

  .page { max-width: 900px; margin: 0 auto; padding: 40px 24px; }
  .page-title { font-size: 26px; font-weight: 800; margin-bottom: 6px; color: ${COLORS.textPrimary}; }
  .page-sub { color: ${COLORS.textSecondary}; font-size: 14px; margin-bottom: 32px; line-height: 1.6; }

  .card {
    background: ${COLORS.surface}; border: 1px solid ${COLORS.border};
    border-radius: 20px; padding: 28px; margin-bottom: 20px;
    box-shadow: 0 2px 12px rgba(34,168,74,0.05);
  }
  .card-title {
    font-size: 15px; font-weight: 700; margin-bottom: 20px; color: ${COLORS.textPrimary};
    display: flex; align-items: center; gap: 8px;
  }
  .card-title::before {
    content: ''; display: inline-block; width: 4px; height: 16px;
    background: ${COLORS.accent}; border-radius: 99px;
  }

  .field { margin-bottom: 18px; }
  .label { display: block; font-size: 12px; font-weight: 700; color: ${COLORS.textSecondary};
           text-transform: uppercase; letter-spacing: 0.7px; margin-bottom: 7px; }
  .input, .textarea {
    width: 100%; background: ${COLORS.card}; border: 1.5px solid ${COLORS.border};
    border-radius: 14px; padding: 11px 16px; color: ${COLORS.textPrimary};
    font-size: 14px; font-family: inherit; transition: border 0.15s, box-shadow 0.15s; outline: none;
  }
  .input:focus, .textarea:focus { border-color: ${COLORS.accent}; box-shadow: 0 0 0 3px rgba(34,168,74,0.12); }
  .textarea { resize: vertical; min-height: 100px; line-height: 1.6; }
  .select {
    width: 100%; background: ${COLORS.card}; border: 1.5px solid ${COLORS.border};
    border-radius: 14px; padding: 11px 16px; color: ${COLORS.textPrimary};
    font-size: 14px; font-family: inherit; outline: none; cursor: pointer; transition: border 0.15s;
  }
  .select:focus { border-color: ${COLORS.accent}; box-shadow: 0 0 0 3px rgba(34,168,74,0.12); }

  .btn {
    background: ${COLORS.accent}; color: #fff; border: none; border-radius: 99px;
    padding: 11px 28px; font-size: 14px; font-weight: 700; cursor: pointer;
    transition: background 0.15s, box-shadow 0.15s; font-family: inherit;
    box-shadow: 0 2px 10px rgba(34,168,74,0.18);
  }
  .btn:hover { background: ${COLORS.accentHover}; box-shadow: 0 4px 18px rgba(34,168,74,0.28); }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; box-shadow: none; }
  .btn-outline {
    background: transparent; border: 1.5px solid ${COLORS.border};
    color: ${COLORS.textSecondary}; box-shadow: none;
  }
  .btn-outline:hover { border-color: ${COLORS.accent}; color: ${COLORS.accent}; background: ${COLORS.accentLight}; box-shadow: none; }
  .btn-blue { background: ${COLORS.blue}; box-shadow: 0 2px 10px rgba(59,130,246,0.18); }
  .btn-blue:hover { background: #2563eb; box-shadow: 0 4px 18px rgba(59,130,246,0.28); }
  .btn-sm { padding: 7px 16px; font-size: 12px; }

  .alert { border-radius: 14px; padding: 13px 18px; font-size: 13px; margin-bottom: 18px; font-weight: 500; }
  .alert-success { background: rgba(34,168,74,0.08); border: 1.5px solid rgba(34,168,74,0.25); color: ${COLORS.green}; }
  .alert-error   { background: rgba(220,38,38,0.07); border: 1.5px solid rgba(220,38,38,0.22); color: ${COLORS.red}; }
  .alert-info    { background: rgba(59,130,246,0.07); border: 1.5px solid rgba(59,130,246,0.22); color: ${COLORS.blue}; }

  .rank-card {
    background: ${COLORS.surface}; border: 1.5px solid ${COLORS.border};
    border-radius: 20px; padding: 22px 24px; margin-bottom: 16px;
    display: grid; grid-template-columns: 52px 1fr; gap: 18px; align-items: start;
    box-shadow: 0 2px 10px rgba(34,168,74,0.05); transition: box-shadow 0.2s;
  }
  .rank-card:hover { box-shadow: 0 4px 20px rgba(34,168,74,0.10); }
  .rank-badge {
    width: 48px; height: 48px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 15px;
  }
  .rank-1 { background: rgba(251,191,36,0.12); color: #b45309; border: 2px solid #f59e0b; }
  .rank-2 { background: rgba(148,163,184,0.12); color: #475569; border: 2px solid #94a3b8; }
  .rank-3 { background: rgba(180,83,9,0.10); color: #92400e; border: 2px solid #d97706; }
  .rank-n { background: ${COLORS.accentLight}; color: ${COLORS.accent}; border: 2px solid ${COLORS.border}; }

  .cand-name { font-size: 16px; font-weight: 800; color: ${COLORS.textPrimary}; }
  .cand-role { font-size: 13px; color: ${COLORS.textSecondary}; margin-bottom: 14px; margin-top: 2px; }

  .score-row { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
  .score-label { font-size: 11px; color: ${COLORS.textMuted}; width: 110px; flex-shrink: 0; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600; }
  .score-bar-bg { flex: 1; height: 7px; background: ${COLORS.card}; border-radius: 99px; overflow: hidden; border: 1px solid ${COLORS.border}; }
  .score-bar-fill { height: 100%; border-radius: 99px; transition: width 0.7s cubic-bezier(.4,0,.2,1); }
  .score-val { font-size: 12px; font-weight: 700; width: 36px; text-align: right; }
  .final-score { font-size: 30px; font-weight: 800; text-align: right; }

  .tag { display: inline-block; padding: 4px 12px; border-radius: 99px; font-size: 11px; font-weight: 700; margin: 2px; }
  .tag-green { background: rgba(34,168,74,0.10); color: ${COLORS.green}; }
  .tag-red   { background: rgba(220,38,38,0.08); color: ${COLORS.red}; }
  .tag-blue  { background: rgba(59,130,246,0.10); color: ${COLORS.blue}; }

  .analysis { font-size: 13px; color: ${COLORS.textSecondary}; line-height: 1.65;
              margin-top: 14px; padding-top: 14px; border-top: 1px solid ${COLORS.border}; }

  .fit-badge { display: inline-block; padding: 3px 13px; border-radius: 99px; font-size: 11px; font-weight: 700; margin-left: 10px; }
  .fit-strong   { background: rgba(34,168,74,0.12);  color: ${COLORS.green}; }
  .fit-moderate { background: rgba(217,119,6,0.12);  color: ${COLORS.yellow}; }
  .fit-weak     { background: rgba(220,38,38,0.10);  color: ${COLORS.red}; }

  .row { display: flex; gap: 14px; align-items: flex-end; }
  .row .field { flex: 1; margin-bottom: 0; }

  .page-hero { display: flex; align-items: center; gap: 14px; margin-bottom: 32px; }
  .page-hero-icon {
    width: 48px; height: 48px; border-radius: 16px;
    background: ${COLORS.accentLight}; display: flex;
    align-items: center; justify-content: center; font-size: 22px; flex-shrink: 0;
  }

  .dash-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 24px; }
  .dash-stat {
    background: ${COLORS.surface}; border: 1.5px solid ${COLORS.border};
    border-radius: 20px; padding: 20px 24px;
    box-shadow: 0 2px 10px rgba(34,168,74,0.05);
  }
  .dash-stat-num { font-size: 32px; font-weight: 800; }
  .dash-stat-lbl { font-size: 12px; color: ${COLORS.textMuted}; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 4px; }
  .dash-stat-icon { font-size: 22px; margin-bottom: 8px; }

  .search-bar {
    display: flex; gap: 12px; margin-bottom: 20px; align-items: center;
    background: ${COLORS.surface}; border: 1.5px solid ${COLORS.border};
    border-radius: 16px; padding: 12px 16px;
    box-shadow: 0 2px 8px rgba(34,168,74,0.04);
  }
  .search-input {
    flex: 1; background: none; border: none; outline: none;
    font-size: 14px; font-family: inherit; color: ${COLORS.textPrimary};
  }
  .search-icon { color: ${COLORS.textMuted}; font-size: 16px; }
  .filter-chips { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 20px; }
  .chip {
    padding: 5px 14px; border-radius: 99px; font-size: 12px; font-weight: 600;
    border: 1.5px solid ${COLORS.border}; background: ${COLORS.surface};
    color: ${COLORS.textSecondary}; cursor: pointer; transition: all 0.15s;
  }
  .chip:hover { border-color: ${COLORS.accent}; color: ${COLORS.accent}; }
  .chip.active { background: ${COLORS.accentLight}; border-color: ${COLORS.accent}; color: ${COLORS.accent}; }

  .export-panel {
    background: ${COLORS.surface}; border: 1.5px solid ${COLORS.border};
    border-radius: 20px; padding: 20px 24px; margin-bottom: 20px;
    display: flex; align-items: center; justify-content: space-between;
    box-shadow: 0 2px 8px rgba(34,168,74,0.04);
  }
  .export-info { font-size: 13px; color: ${COLORS.textSecondary}; }
  .export-info strong { color: ${COLORS.textPrimary}; font-weight: 700; }
  .export-btns { display: flex; gap: 10px; }

  .cand-table { width: 100%; border-collapse: collapse; }
  .cand-table th {
    text-align: left; font-size: 11px; font-weight: 700; color: ${COLORS.textMuted};
    text-transform: uppercase; letter-spacing: 0.6px; padding: 10px 14px;
    border-bottom: 1.5px solid ${COLORS.border};
  }
  .cand-table td { padding: 13px 14px; border-bottom: 1px solid ${COLORS.border}; font-size: 13px; }
  .cand-table tr:last-child td { border-bottom: none; }
  .cand-table tr:hover td { background: ${COLORS.card}; }
  .cand-id { font-family: monospace; font-size: 11px; color: ${COLORS.textMuted}; }

  .empty { text-align: center; padding: 48px 24px; color: ${COLORS.textMuted}; }
  .empty-icon { font-size: 40px; margin-bottom: 12px; }
  .empty-text { font-size: 14px; font-weight: 500; }

  .inner-tabs { display: flex; gap: 4px; margin-bottom: 24px; background: ${COLORS.card}; border-radius: 14px; padding: 4px; }
  .inner-tab {
    flex: 1; padding: 8px; text-align: center; border-radius: 10px;
    font-size: 13px; font-weight: 600; cursor: pointer; border: none;
    background: none; color: ${COLORS.textSecondary}; font-family: inherit; transition: all 0.15s;
  }
  .inner-tab.active { background: ${COLORS.surface}; color: ${COLORS.accent}; box-shadow: 0 1px 4px rgba(0,0,0,0.08); }

  .job-row {
    display: flex; align-items: center; justify-content: space-between;
    padding: 14px 18px; border-radius: 14px; border: 1.5px solid ${COLORS.border};
    margin-bottom: 10px; cursor: pointer; transition: all 0.15s;
    background: ${COLORS.surface};
  }
  .job-row:hover { border-color: ${COLORS.accent}; background: ${COLORS.accentLight}; }
  .job-row-title { font-size: 14px; font-weight: 700; color: ${COLORS.textPrimary}; }
  .job-row-sub { font-size: 12px; color: ${COLORS.textSecondary}; margin-top: 2px; }
  .job-id-pill {
    font-family: monospace; font-size: 12px; font-weight: 700;
    background: ${COLORS.accentLight}; color: ${COLORS.accent};
    padding: 4px 12px; border-radius: 99px; white-space: nowrap; flex-shrink: 0;
  }
  .job-detail-box {
    background: ${COLORS.card}; border: 1.5px solid ${COLORS.border};
    border-radius: 14px; padding: 18px; margin-top: 10px; margin-bottom: 16px;
    font-size: 13px; color: ${COLORS.textSecondary}; line-height: 1.7;
    white-space: pre-wrap; word-break: break-word;
  }

  .upload-zone {
    border: 2px dashed ${COLORS.border}; border-radius: 14px;
    padding: 22px; text-align: center; cursor: pointer;
    background: ${COLORS.card}; transition: border-color 0.15s;
    position: relative;
  }
  .upload-zone:hover { border-color: ${COLORS.accent}; }
  .upload-zone input[type="file"] {
    position: absolute; inset: 0; opacity: 0; cursor: pointer; width: 100%; height: 100%;
  }
  .upload-zone-icon { font-size: 28px; margin-bottom: 6px; }
  .upload-zone-text { font-size: 13px; color: ${COLORS.textSecondary}; font-weight: 500; }
  .upload-zone-hint { font-size: 11px; color: ${COLORS.textMuted}; margin-top: 4px; }

  .divider-or {
    display: flex; align-items: center; gap: 12px;
    color: ${COLORS.textMuted}; font-size: 12px; font-weight: 600;
    margin: 16px 0;
  }
  .divider-or::before, .divider-or::after {
    content: ''; flex: 1; height: 1px; background: ${COLORS.border};
  }

  .cand-check-row {
    display: flex; align-items: center; gap: 12px;
    padding: 11px 16px; border-radius: 12px; border: 1.5px solid ${COLORS.border};
    margin-bottom: 8px; cursor: pointer; transition: all 0.15s; background: ${COLORS.surface};
  }
  .cand-check-row:hover { border-color: ${COLORS.accent}; background: ${COLORS.accentLight}; }
  .cand-check-row.checked { border-color: ${COLORS.accent}; background: ${COLORS.accentLight}; }
  .cand-check-row input[type="checkbox"] { accent-color: ${COLORS.accent}; width: 16px; height: 16px; cursor: pointer; flex-shrink: 0; }
  .cand-check-name { font-size: 14px; font-weight: 700; flex: 1; }
  .cand-check-role { font-size: 12px; color: ${COLORS.textSecondary}; }

  .loading-bar {
    width: 100%; height: 4px; background: ${COLORS.card};
    border-radius: 99px; overflow: hidden; margin-bottom: 18px;
  }
  .loading-bar-fill {
    height: 100%; background: ${COLORS.accent};
    border-radius: 99px; animation: loadingPulse 1.4s ease-in-out infinite;
  }
  @keyframes loadingPulse {
    0% { width: 0%; margin-left: 0; }
    50% { width: 70%; margin-left: 15%; }
    100% { width: 0%; margin-left: 100%; }
  }
`;

// ── Helpers ───────────────────────────────────────────────────────────────────

function genJobId(index) { return "JOB-" + String(index + 1).padStart(3, "0"); }
function genCandId(index) { return "CND-" + String(index + 1).padStart(3, "0"); }

function scoreColor(v) {
  if (v >= 75) return COLORS.green;
  if (v >= 45) return COLORS.yellow;
  return COLORS.red;
}
function fitClass(score) {
  if (score >= 75) return "fit-strong";
  if (score >= 45) return "fit-moderate";
  return "fit-weak";
}
function fitLabel(score) {
  if (score >= 75) return "Strong Fit";
  if (score >= 45) return "Moderate Fit";
  return "Weak Fit";
}
function rankClass(n) {
  if (n === 1) return "rank-1";
  if (n === 2) return "rank-2";
  if (n === 3) return "rank-3";
  return "rank-n";
}

function ScoreBar({ label, value }) {
  return (
    <div className="score-row">
      <span className="score-label">{label}</span>
      <div className="score-bar-bg">
        <div className="score-bar-fill" style={{ width: `${value}%`, background: scoreColor(value) }} />
      </div>
      <span className="score-val" style={{ color: scoreColor(value) }}>{Math.round(value)}</span>
    </div>
  );
}

function PageHero({ icon, title, sub }) {
  return (
    <div className="page-hero">
      <div className="page-hero-icon">{icon}</div>
      <div>
        <div className="page-title">{title}</div>
        <div className="page-sub" style={{ marginBottom: 0 }}>{sub}</div>
      </div>
    </div>
  );
}

// ── Resume Text Extractor ─────────────────────────────────────────────────────

async function readFileText(file) {
  if (file.name.endsWith(".txt")) {
    return await file.text();
  }
  if (file.name.endsWith(".pdf")) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const bytes = new Uint8Array(e.target.result);
        let text = "";
        for (let i = 0; i < bytes.length; i++) {
          const c = bytes[i];
          if (c >= 32 && c < 127) text += String.fromCharCode(c);
          else if (c === 10 || c === 13) text += " ";
        }
        text = text.replace(/\s+/g, " ").replace(/[^\w\s.,;:()\-@+]/g, "").trim();
        resolve(text.length > 30 ? text : "");
      };
      reader.readAsArrayBuffer(file);
    });
  }
  return "";
}

// ── API: Ranking via FastAPI backend ─────────────────────────────────────────

async function callBackendRank(jobTitle, jobDesc, candidates, topN) {
  // Step 1: Create job in backend
  const jobRes = await fetch(`${API}/jobs/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: jobTitle, description: jobDesc }),
  });
  if (!jobRes.ok) {
    const err = await jobRes.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to create job in backend");
  }
  const jobData = await jobRes.json();
  const backendJobId = jobData.id;

  // Step 2: Register each candidate in backend
  const candIds = [];
  for (const c of candidates) {
    const cRes = await fetch(`${API}/candidates/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: c.name,
        current_role: c.current_role || "",
        profile_text: c.profile_text,
      }),
    });
    if (!cRes.ok) {
      const err = await cRes.json().catch(() => ({}));
      throw new Error(err.detail || `Failed to register candidate: ${c.name}`);
    }
    const cData = await cRes.json();
    candIds.push(cData.id);
  }

  // Step 3: Run ranking
  const rankRes = await fetch(`${API}/rankings/rank`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ job_id: backendJobId, candidate_ids: candIds, top_n: Number(topN) }),
  });
  if (!rankRes.ok) {
    const err = await rankRes.json().catch(() => ({}));
    throw new Error(err.detail || "Ranking failed in backend");
  }
  return await rankRes.json();
}

async function callBackendQuickRank(jd, candidates, topN) {
  const res = await fetch(`${API}/rankings/quick-rank`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      job_description: jd,
      top_n: Number(topN),
      candidates: candidates.map((c) => ({
        name: c.name,
        current_role: c.current_role || "",
        profile_text: c.profile_text,
      })),
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Quick rank failed in backend");
  }
  return await res.json();
}

// ── Rank Results ──────────────────────────────────────────────────────────────

function RankResults({ rankings, jobTitle, jobId }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const filtered = rankings.filter((r) => {
    const matchSearch =
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      (r.current_role || "").toLowerCase().includes(search.toLowerCase());
    const matchFilter =
      filter === "all" ? true :
      filter === "strong" ? r.final_score >= 75 :
      filter === "moderate" ? r.final_score >= 45 && r.final_score < 75 :
      r.final_score < 45;
    return matchSearch && matchFilter;
  });

  function exportCSV() {
    const headers = ["Rank","Name","Current Role","Final Score","Skill","Semantic","Experience","Behavioral","Career Growth","Strengths","Gaps"];
    const rows = rankings.map((r) => [
      r.rank, r.name, r.current_role, r.final_score,
      r.skill_score, r.semantic_score, r.experience_score,
      r.behavioral_score, r.career_growth_score,
      (r.strengths || []).join("|"), (r.gaps || []).join("|"),
    ]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
    download("ranked_candidates.csv", csv, "text/csv");
  }

  function exportJSON() {
    const data = { exported_at: new Date().toISOString(), job_title: jobTitle, job_id: jobId, total: rankings.length, rankings };
    download("ranked_candidates.json", JSON.stringify(data, null, 2), "application/json");
  }

  function download(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  const strong   = rankings.filter((r) => r.final_score >= 75).length;
  const moderate = rankings.filter((r) => r.final_score >= 45 && r.final_score < 75).length;
  const weak     = rankings.filter((r) => r.final_score < 45).length;
  const avgScore = rankings.length ? Math.round(rankings.reduce((s, r) => s + r.final_score, 0) / rankings.length) : 0;

  return (
    <>
      <div className="export-panel">
        <div className="export-info">
          <strong>{rankings.length} candidates ranked</strong>
          {jobId && <span style={{ marginLeft: 8 }} className="job-id-pill">{jobId}</span>}
          {jobTitle && <span style={{ marginLeft: 8, color: COLORS.textSecondary }}>{jobTitle}</span>}
        </div>
        <div className="export-btns">
          <button className="btn btn-outline btn-sm" onClick={exportCSV}>⬇ CSV</button>
          <button className="btn btn-blue btn-sm" onClick={exportJSON}>⬇ JSON</button>
        </div>
      </div>

      <div className="dash-grid" style={{ gridTemplateColumns: "repeat(4,1fr)", marginBottom: 20 }}>
        <div className="dash-stat">
          <div className="dash-stat-icon">👥</div>
          <div className="dash-stat-num" style={{ color: COLORS.accent }}>{rankings.length}</div>
          <div className="dash-stat-lbl">Total</div>
        </div>
        <div className="dash-stat">
          <div className="dash-stat-icon">🟢</div>
          <div className="dash-stat-num" style={{ color: COLORS.green }}>{strong}</div>
          <div className="dash-stat-lbl">Strong Fits</div>
        </div>
        <div className="dash-stat">
          <div className="dash-stat-icon">🟡</div>
          <div className="dash-stat-num" style={{ color: COLORS.yellow }}>{moderate}</div>
          <div className="dash-stat-lbl">Moderate</div>
        </div>
        <div className="dash-stat">
          <div className="dash-stat-icon">📊</div>
          <div className="dash-stat-num" style={{ color: COLORS.blue }}>{avgScore}</div>
          <div className="dash-stat-lbl">Avg Score</div>
        </div>
      </div>

      <div className="search-bar">
        <span className="search-icon">🔍</span>
        <input className="search-input" placeholder="Search by name or role..."
          value={search} onChange={(e) => setSearch(e.target.value)} />
        {search && <button className="btn btn-outline btn-sm" onClick={() => setSearch("")}>✕</button>}
      </div>
      <div className="filter-chips">
        {[
          { id: "all",      label: `All (${rankings.length})` },
          { id: "strong",   label: `Strong (${strong})` },
          { id: "moderate", label: `Moderate (${moderate})` },
          { id: "weak",     label: `Weak (${weak})` },
        ].map((f) => (
          <button key={f.id} className={`chip ${filter === f.id ? "active" : ""}`}
            onClick={() => setFilter(f.id)}>{f.label}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">🔍</div>
          <div className="empty-text">No candidates match your filter.</div>
        </div>
      ) : filtered.map((r) => (
        <div className="rank-card" key={r.rank}>
          <div className={`rank-badge ${rankClass(r.rank)}`}>#{r.rank}</div>
          <div>
            <div style={{ display: "flex", alignItems: "center", marginBottom: 2 }}>
              <span className="cand-name">{r.name}</span>
              <span className={`fit-badge ${fitClass(r.final_score)}`}>{fitLabel(r.final_score)}</span>
              <span className="final-score" style={{ color: scoreColor(r.final_score), marginLeft: "auto" }}>
                {r.final_score}
              </span>
            </div>
            <div className="cand-role">{r.current_role}</div>
            <ScoreBar label="Skill Match"   value={r.skill_score || 0} />
            <ScoreBar label="Semantic Fit"  value={r.semantic_score || 0} />
            <ScoreBar label="Experience"    value={r.experience_score || 0} />
            <ScoreBar label="Behavioral"    value={r.behavioral_score || 0} />
            <ScoreBar label="Career Growth" value={r.career_growth_score || 0} />
            <div style={{ marginTop: 12 }}>
              {(r.strengths || []).map((s) => <span className="tag tag-green" key={s}>✓ {s}</span>)}
              {(r.gaps || []).map((g) => <span className="tag tag-red" key={g}>✗ {g}</span>)}
            </div>
            {r.ai_analysis && <div className="analysis">{r.ai_analysis}</div>}
          </div>
        </div>
      ))}
    </>
  );
}

// ── Dashboard Page ────────────────────────────────────────────────────────────

function DashboardPage({ jobs, candidates, rankingsRun }) {
  const [selectedJobIdx, setSelectedJobIdx] = useState(null);

  function toggleJob(idx) {
    setSelectedJobIdx(selectedJobIdx === idx ? null : idx);
  }

  return (
    <div className="page">
      <PageHero icon="📊" title="Dashboard" sub="Overview of your recruitment pipeline — jobs, candidates, and ranking activity." />

      <div className="dash-grid">
        <div className="dash-stat">
          <div className="dash-stat-icon">💼</div>
          <div className="dash-stat-num" style={{ color: COLORS.accent }}>{jobs.length}</div>
          <div className="dash-stat-lbl">Jobs Created</div>
        </div>
        <div className="dash-stat">
          <div className="dash-stat-icon">👤</div>
          <div className="dash-stat-num" style={{ color: COLORS.blue }}>{candidates.length}</div>
          <div className="dash-stat-lbl">Candidates</div>
        </div>
        <div className="dash-stat">
          <div className="dash-stat-icon">🏆</div>
          <div className="dash-stat-num" style={{ color: COLORS.yellow }}>{rankingsRun}</div>
          <div className="dash-stat-lbl">Rankings Run</div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Recent Jobs</div>
        {jobs.length === 0 ? (
          <div className="empty" style={{ padding: "24px" }}>
            <div className="empty-icon">💼</div>
            <div className="empty-text">No jobs yet — create one to get started!</div>
          </div>
        ) : (
          [...jobs].reverse().map((j, ri) => {
            const realIdx = jobs.length - 1 - ri;
            const isOpen = selectedJobIdx === realIdx;
            return (
              <div key={j.id}>
                <div className="job-row" onClick={() => toggleJob(realIdx)}>
                  <div>
                    <div className="job-row-title">{j.title}</div>
                    <div className="job-row-sub">{j.description.slice(0, 80)}{j.description.length > 80 ? "…" : ""}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                    <span className="job-id-pill">{j.shortId}</span>
                    <span style={{ color: COLORS.textMuted, fontSize: 18 }}>{isOpen ? "▲" : "▼"}</span>
                  </div>
                </div>
                {isOpen && (
                  <div className="job-detail-box">
                    <div style={{ marginBottom: 10 }}>
                      <strong style={{ color: COLORS.textPrimary }}>Job ID: </strong>
                      <span className="job-id-pill">{j.shortId}</span>
                    </div>
                    <div style={{ marginBottom: 6 }}>
                      <strong style={{ color: COLORS.textPrimary }}>Title:</strong> {j.title}
                    </div>
                    <div>
                      <strong style={{ color: COLORS.textPrimary }}>Description:</strong>
                      <div style={{ marginTop: 6 }}>{j.description}</div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ── Jobs Page ────────────────────────────────────────────────────────────────

function JobsPage({ jobs, setJobs }) {
  const [title, setTitle]     = useState("");
  const [desc, setDesc]       = useState("");
  const [msg, setMsg]         = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedJobIdx, setSelectedJobIdx] = useState(null);

  function createJob() {
    if (!title.trim() || !desc.trim()) {
      setMsg({ type: "error", text: "Please fill in both fields." });
      return;
    }
    setLoading(true);
    const newJob = {
      id: `job-${Date.now()}`,
      shortId: genJobId(jobs.length),
      title: title.trim(),
      description: desc.trim(),
    };
    setJobs([...jobs, newJob]);
    setMsg({ type: "success", text: `✓ Job created! ID: ${newJob.shortId}` });
    setTitle(""); setDesc("");
    setLoading(false);
  }

  function toggleJob(idx) {
    setSelectedJobIdx(selectedJobIdx === idx ? null : idx);
  }

  return (
    <div className="page">
      <PageHero icon="💼" title="Create Job" sub="Add a job description — skills, domain, and experience requirements are noted for AI ranking." />
      <div className="card">
        <div className="card-title">Job Details</div>
        {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
        <div className="field">
          <label className="label">Job Title</label>
          <input className="input" placeholder="Enter the job title"
            value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="field">
          <label className="label">Job Description</label>
          <textarea className="textarea" rows={6}
            placeholder="Paste the full job description here — skills, responsibilities, experience required..."
            value={desc} onChange={(e) => setDesc(e.target.value)} />
        </div>
        <button className="btn" onClick={createJob} disabled={loading}>
          {loading ? "Creating..." : "Create Job"}
        </button>
      </div>

      {jobs.length > 0 && (
        <div className="card">
          <div className="card-title">All Jobs</div>
          {jobs.map((j, idx) => {
            const isOpen = selectedJobIdx === idx;
            return (
              <div key={j.id}>
                <div className="job-row" onClick={() => toggleJob(idx)}>
                  <div>
                    <div className="job-row-title">{j.title}</div>
                    <div className="job-row-sub">{j.description.slice(0, 80)}{j.description.length > 80 ? "…" : ""}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                    <span className="job-id-pill">{j.shortId}</span>
                    <span style={{ color: COLORS.textMuted, fontSize: 18 }}>{isOpen ? "▲" : "▼"}</span>
                  </div>
                </div>
                {isOpen && (
                  <div className="job-detail-box">
                    <div style={{ marginBottom: 10 }}>
                      <strong style={{ color: COLORS.textPrimary }}>Job ID: </strong>
                      <span className="job-id-pill">{j.shortId}</span>
                    </div>
                    <div style={{ marginBottom: 6 }}>
                      <strong style={{ color: COLORS.textPrimary }}>Title:</strong> {j.title}
                    </div>
                    <div>
                      <strong style={{ color: COLORS.textPrimary }}>Description:</strong>
                      <div style={{ marginTop: 6 }}>{j.description}</div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Candidates Page ───────────────────────────────────────────────────────────

function CandidatesPage({ candidates, setCandidates }) {
  const [name, setName]         = useState("");
  const [role, setRole]         = useState("");
  const [profile, setProfile]   = useState("");
  const [msg, setMsg]           = useState(null);
  const [loading, setLoading]   = useState(false);
  const [search, setSearch]     = useState("");
  const [innerTab, setInnerTab] = useState("add");
  const [uploadLabel, setUploadLabel] = useState("Click to upload or drag & drop");
  const fileRef = useRef(null);

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setUploadLabel(`Loading: ${file.name}...`);
    const text = await readFileText(file);
    if (text) {
      setProfile(text);
      setUploadLabel(`✓ Loaded: ${file.name}`);
    } else {
      setUploadLabel("Could not extract text — please paste manually");
    }
  }

  function addCandidate() {
    if (!name.trim()) { setMsg({ type: "error", text: "Full name is required." }); return; }
    if (!profile.trim()) { setMsg({ type: "error", text: "Profile / resume text is required." }); return; }
    setLoading(true);
    const newCand = {
      id: `cand-${Date.now()}`,
      shortId: genCandId(candidates.length),
      name: name.trim(),
      current_role: role.trim(),
      profile_text: profile.trim(),
    };
    setCandidates([...candidates, newCand]);
    setMsg({ type: "success", text: `✓ Candidate added! ID: ${newCand.shortId}` });
    setName(""); setRole(""); setProfile("");
    setUploadLabel("Click to upload or drag & drop");
    if (fileRef.current) fileRef.current.value = "";
    setLoading(false);
  }

  const filtered = candidates.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.current_role || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page">
      <PageHero icon="👤" title="Candidates" sub="Add candidate profiles or browse all candidates in the pipeline." />

      <div className="inner-tabs">
        <button className={`inner-tab ${innerTab === "add" ? "active" : ""}`} onClick={() => setInnerTab("add")}>+ Add Candidate</button>
        <button className={`inner-tab ${innerTab === "list" ? "active" : ""}`} onClick={() => setInnerTab("list")}>Browse All</button>
      </div>

      {innerTab === "add" && (
        <div className="card">
          <div className="card-title">Candidate Profile</div>
          {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
          <div className="row">
            <div className="field">
              <label className="label">Full Name</label>
              <input className="input" placeholder="Enter the candidate's full name"
                value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label className="label">Current Role</label>
              <input className="input" placeholder="Enter their current role"
                value={role} onChange={(e) => setRole(e.target.value)} />
            </div>
          </div>
          <div className="field" style={{ marginTop: 14 }}>
            <label className="label">Upload Resume (PDF or TXT)</label>
            <div className="upload-zone">
              <input type="file" accept=".pdf,.txt" ref={fileRef} onChange={handleFile} />
              <div className="upload-zone-icon">📄</div>
              <div className="upload-zone-text">{uploadLabel}</div>
              <div className="upload-zone-hint">Supports PDF and TXT files</div>
            </div>
          </div>
          <div className="divider-or">or paste text directly</div>
          <div className="field">
            <label className="label">Profile / Resume Text</label>
            <textarea className="textarea" rows={6}
              placeholder="Paste the candidate's resume or profile summary here..."
              value={profile} onChange={(e) => setProfile(e.target.value)} />
          </div>
          <button className="btn" onClick={addCandidate} disabled={loading}>
            {loading ? "Adding..." : "Add Candidate"}
          </button>
        </div>
      )}

      {innerTab === "list" && (
        <div className="card">
          <div className="card-title">All Candidates</div>
          <div className="search-bar" style={{ marginBottom: 16 }}>
            <span className="search-icon">🔍</span>
            <input className="search-input" placeholder="Search candidates..."
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {filtered.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">👤</div>
              <div className="empty-text">No candidates found.</div>
            </div>
          ) : (
            <table className="cand-table">
              <thead>
                <tr><th>Name</th><th>Current Role</th><th>Candidate ID</th></tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 700 }}>{c.name}</td>
                    <td style={{ color: COLORS.textSecondary }}>{c.current_role || "—"}</td>
                    <td><span className="job-id-pill">{c.shortId}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

// ── Rank Page ────────────────────────────────────────────────────────────────

function RankPage({ jobs, candidates, onRankingRun }) {
  const [selectedJobId, setSelectedJobId] = useState("");
  const [checkedCands, setCheckedCands]   = useState({});
  const [topN, setTopN]                   = useState(5);
  const [results, setResults]             = useState(null);
  const [msg, setMsg]                     = useState(null);
  const [loading, setLoading]             = useState(false);
  const [loadingStep, setLoadingStep]     = useState("");

  const selectedJob = jobs.find((j) => j.id === selectedJobId);

  function toggleCand(id) {
    setCheckedCands((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function runRank() {
    if (!selectedJob) { setMsg({ type: "error", text: "Please select a job." }); return; }
    const selected = candidates.filter((c) => checkedCands[c.id]);
    if (!selected.length) { setMsg({ type: "error", text: "Select at least one candidate." }); return; }

    setLoading(true); setMsg(null); setResults(null);

    try {
      setLoadingStep("Registering job in backend...");
      const data = await callBackendRank(
        selectedJob.title,
        selectedJob.description,
        selected,
        Number(topN)
      );
      setResults(data);
      onRankingRun();
      setMsg(null);
    } catch (e) {
      setMsg({ type: "error", text: "Ranking failed: " + e.message });
    }

    setLoading(false);
    setLoadingStep("");
  }

  return (
    <div className="page">
      <PageHero icon="🏆" title="Rank Candidates" sub="Select a job and candidates from the pipeline to run the full AI scoring via your backend." />
      <div className="card">
        <div className="card-title">Ranking Input</div>
        {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

        {loading && (
          <div>
            <div className="alert alert-info">⏳ {loadingStep || "Running AI ranking — this may take a moment..."}</div>
            <div className="loading-bar"><div className="loading-bar-fill" /></div>
          </div>
        )}

        <div className="field">
          <label className="label">Select Job</label>
          {jobs.length === 0 ? (
            <div style={{ fontSize: 13, color: COLORS.textMuted, padding: "10px 0" }}>No jobs yet — create one first.</div>
          ) : (
            <select className="select" value={selectedJobId} onChange={(e) => setSelectedJobId(e.target.value)}>
              <option value="">— choose a job —</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>{j.shortId} — {j.title}</option>
              ))}
            </select>
          )}
        </div>

        {selectedJob && (
          <div className="job-detail-box" style={{ marginBottom: 18 }}>
            <strong style={{ color: COLORS.textPrimary }}>{selectedJob.shortId} — {selectedJob.title}</strong>
            <div style={{ marginTop: 6 }}>
              {selectedJob.description.slice(0, 200)}{selectedJob.description.length > 200 ? "…" : ""}
            </div>
          </div>
        )}

        <div className="field">
          <label className="label">Select Candidates</label>
          {candidates.length === 0 ? (
            <div style={{ fontSize: 13, color: COLORS.textMuted, padding: "10px 0" }}>No candidates yet — add some first.</div>
          ) : (
            candidates.map((c) => (
              <div key={c.id}
                className={`cand-check-row ${checkedCands[c.id] ? "checked" : ""}`}
                onClick={() => toggleCand(c.id)}>
                <input type="checkbox" checked={!!checkedCands[c.id]}
                  onChange={() => toggleCand(c.id)}
                  onClick={(e) => e.stopPropagation()} />
                <div className="cand-check-name">{c.name}</div>
                <div className="cand-check-role">{c.current_role || "—"}</div>
                <span className="job-id-pill">{c.shortId}</span>
              </div>
            ))
          )}
        </div>

        <div style={{ display: "flex", gap: 14, alignItems: "flex-end" }}>
          <div className="field" style={{ maxWidth: 140, marginBottom: 0 }}>
            <label className="label">Top N</label>
            <input className="input" type="number" min={1} max={50}
              value={topN} onChange={(e) => setTopN(e.target.value)} />
          </div>
          <button className="btn" onClick={runRank} disabled={loading}>
            {loading ? "Ranking…" : "⚡ Run Ranking"}
          </button>
        </div>
      </div>

      {results && (
        <RankResults
          rankings={results.rankings}
          jobTitle={selectedJob?.title}
          jobId={selectedJob?.shortId}
        />
      )}
    </div>
  );
}

// ── Quick Rank Page ───────────────────────────────────────────────────────────

function QuickRankPage({ onRankingRun }) {
  const [jd, setJd]           = useState("");
  const [topN, setTopN]       = useState(5);
  const [candidates, setCandidates] = useState([{ name: "", role: "", profile: "", uploadLabel: "Click to upload or drag & drop" }]);
  const [results, setResults] = useState(null);
  const [msg, setMsg]         = useState(null);
  const [loading, setLoading] = useState(false);
  const fileRefs = useRef([]);

  function addCandidate() {
    setCandidates([...candidates, { name: "", role: "", profile: "", uploadLabel: "Click to upload or drag & drop" }]);
  }

  function updateCand(i, field, val) {
    const updated = [...candidates];
    updated[i] = { ...updated[i], [field]: val };
    setCandidates(updated);
  }

  function removeCandidate(i) {
    setCandidates(candidates.filter((_, idx) => idx !== i));
  }

  async function handleFile(e, i) {
    const file = e.target.files[0];
    if (!file) return;
    updateCand(i, "uploadLabel", `Loading: ${file.name}...`);
    const text = await readFileText(file);
    if (text) {
      updateCand(i, "profile", text);
      updateCand(i, "uploadLabel", `✓ Loaded: ${file.name}`);
    } else {
      updateCand(i, "uploadLabel", "Could not extract — paste text manually");
    }
  }

  async function runQuickRank() {
    if (!jd.trim()) { setMsg({ type: "error", text: "Enter a job description." }); return; }
    const valid = candidates.filter((c) => c.name.trim() && c.profile.trim());
    if (!valid.length) { setMsg({ type: "error", text: "Add at least one candidate with name and profile." }); return; }

    setLoading(true); setMsg(null); setResults(null);
    try {
      const mapped = valid.map((c) => ({ name: c.name, current_role: c.role, profile_text: c.profile }));
      const data = await callBackendQuickRank(jd, mapped, Number(topN));
      setResults(data);
      onRankingRun();
    } catch (e) {
      setMsg({ type: "error", text: "Quick rank failed: " + e.message });
    }
    setLoading(false);
  }

  return (
    <div className="page">
      <PageHero icon="⚡" title="Quick Rank" sub="No database needed — paste a JD and candidate profiles inline for instant ranking." />

      <div className="card">
        <div className="card-title">Job Description</div>
        <div className="field">
          <textarea className="textarea" rows={4} placeholder="Paste the job description here..."
            value={jd} onChange={(e) => setJd(e.target.value)} />
        </div>
      </div>

      {candidates.map((c, i) => (
        <div className="card" key={i}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
            <div className="card-title" style={{ marginBottom: 0 }}>Candidate {i + 1}</div>
            {candidates.length > 1 && (
              <button className="btn btn-outline btn-sm" onClick={() => removeCandidate(i)}>Remove</button>
            )}
          </div>
          <div className="row">
            <div className="field">
              <label className="label">Name</label>
              <input className="input" placeholder="Enter full name" value={c.name}
                onChange={(e) => updateCand(i, "name", e.target.value)} />
            </div>
            <div className="field">
              <label className="label">Current Role</label>
              <input className="input" placeholder="Enter current role" value={c.role}
                onChange={(e) => updateCand(i, "role", e.target.value)} />
            </div>
          </div>
          <div className="field" style={{ marginTop: 14 }}>
            <label className="label">Upload Resume (PDF or TXT)</label>
            <div className="upload-zone">
              <input type="file" accept=".pdf,.txt"
                ref={(el) => { fileRefs.current[i] = el; }}
                onChange={(e) => handleFile(e, i)} />
              <div className="upload-zone-icon">📄</div>
              <div className="upload-zone-text">{c.uploadLabel}</div>
              <div className="upload-zone-hint">Supports PDF and TXT files</div>
            </div>
          </div>
          <div className="divider-or">or paste text directly</div>
          <div className="field">
            <label className="label">Profile Text</label>
            <textarea className="textarea" rows={4} placeholder="Paste resume or profile summary..."
              value={c.profile} onChange={(e) => updateCand(i, "profile", e.target.value)} />
          </div>
        </div>
      ))}

      <div style={{ display: "flex", gap: 12, marginBottom: 20, alignItems: "center" }}>
        <button className="btn btn-outline" onClick={addCandidate}>+ Add Candidate</button>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <label className="label" style={{ margin: 0 }}>Top N</label>
          <input className="input" type="number" min={1} max={50}
            value={topN} onChange={(e) => setTopN(e.target.value)} style={{ width: 80 }} />
        </div>
        <button className="btn" onClick={runQuickRank} disabled={loading} style={{ marginLeft: "auto" }}>
          {loading ? "Ranking…" : "⚡ Quick Rank"}
        </button>
      </div>

      {loading && (
        <div>
          <div className="alert alert-info">⏳ Running AI ranking via backend — this may take a moment...</div>
          <div className="loading-bar"><div className="loading-bar-fill" /></div>
        </div>
      )}
      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
      {results && <RankResults rankings={results.rankings} jobTitle="Quick Rank" jobId="" />}
    </div>
  );
}

// ── App Root ──────────────────────────────────────────────────────────────────

export default function App() {
  const [tab, setTab]               = useState("dashboard");
  const [jobs, setJobs]             = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [rankingsRun, setRankingsRun] = useState(0);

  function onRankingRun() { setRankingsRun((n) => n + 1); }

  return (
    <>
      <style>{css}</style>
      <div className="app">
        <nav className="nav">
          <span className="nav-brand">
            <span className="star">★</span>
            Twinkle Recruiter
          </span>
          {[
            { id: "dashboard",  label: "Dashboard" },
            { id: "jobs",       label: "Create Job" },
            { id: "candidates", label: "Candidates" },
            { id: "rank",       label: "Rank" },
            { id: "quickrank",  label: "Quick Rank" },
          ].map((t) => (
            <button key={t.id} className={`nav-tab ${tab === t.id ? "active" : ""}`}
              onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </nav>

        {tab === "dashboard"  && <DashboardPage jobs={jobs} candidates={candidates} rankingsRun={rankingsRun} />}
        {tab === "jobs"       && <JobsPage jobs={jobs} setJobs={setJobs} />}
        {tab === "candidates" && <CandidatesPage candidates={candidates} setCandidates={setCandidates} />}
        {tab === "rank"       && <RankPage jobs={jobs} candidates={candidates} onRankingRun={onRankingRun} />}
        {tab === "quickrank"  && <QuickRankPage onRankingRun={onRankingRun} />}
      </div>
    </>
  );
}
