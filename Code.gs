/**
 * MORNING DASHBOARD — Code.gs (all-in-one)
 *
 * Handles:
 *   1) Daily 5 AM email with link to GitHub Pages dashboard
 *   2) BBC lesson rotation based on last week's quiz score
 *   3) Medium article (rotating Medium search by topic)
 *   4) Sunday quiz generation (via Claude API)
 *   5) Web App endpoints: doGet (load state) + doPost (save state)
 *
 * After pasting, fill in CONFIG below.
 */

// ════════════════════════════════════════════════════════════
//  CONFIG — fill in these 4 values
// ════════════════════════════════════════════════════════════
const CONFIG = {
  EMAIL: "edohak77@gmail.com",
  ANTHROPIC_API_KEY: "YOUR_ANTHROPIC_API_KEY_HERE",
  SHEET_ID: "1eUTGFJU3V2davyQgEk5Yn3O_EjTukQFCZC0YOQAOkkQ",
  // The URL where you host index.html on GitHub Pages.
  // Example: "https://yourname.github.io/morning-dashboard/"
  DASHBOARD_URL: "https://YOUR_GITHUB_USERNAME.github.io/morning-dashboard/",
};

const SHEET_NAME = "MorningDashboard";

// BBC lessons — verified URLs
const BBC_LESSONS = [
  { title: "Talking about fruit", url: "https://www.bbc.co.uk/learningenglish/english/features/real-easy-english/260508" },
  { title: "Talking about the dentist", url: "https://www.bbc.co.uk/learningenglish/english/features/real-easy-english/260501" },
  { title: "Talking about memory", url: "https://www.bbc.co.uk/learningenglish/english/features/real-easy-english/260424" },
  { title: "Talking about work", url: "https://www.bbc.co.uk/learningenglish/english/features/real-easy-english/260417" },
  { title: "Talking about sunshine", url: "https://www.bbc.co.uk/learningenglish/english/features/real-easy-english/260410" },
  { title: "Talking about books", url: "https://www.bbc.co.uk/learningenglish/english/features/real-easy-english/260403" },
  { title: "Talking about water", url: "https://www.bbc.co.uk/learningenglish/english/features/real-easy-english/260327" },
  { title: "Talking about weekends", url: "https://www.bbc.co.uk/learningenglish/english/features/real-easy-english/260320" },
  { title: "Talking about chocolate", url: "https://www.bbc.co.uk/learningenglish/english/features/real-easy-english/260313" },
];

// Medium topics — rotated by day of week
const MEDIUM_TOPICS = [
  "product management",
  "agile methodology",
  "systems thinking",
  "DORA metrics",
  "Team Topologies",
  "decision making under uncertainty",
  "OKRs product strategy"
];

// ════════════════════════════════════════════════════════════
//  ONE-TIME SETUP — run this once manually
// ════════════════════════════════════════════════════════════
function setup() {
  const sheet = getOrCreateSheet();
  Logger.log("Sheet ready: " + sheet.getName());
  Logger.log("Now go to Triggers (clock icon) and add a daily trigger for sendDailyEmail at 5–6 AM.");
}

// ════════════════════════════════════════════════════════════
//  MAIN DAILY JOB — runs at 5 AM via trigger
// ════════════════════════════════════════════════════════════
function sendDailyEmail() {
  const today = new Date();
  const isSunday = today.getDay() === 0;

  const bbcLesson = pickBBCLesson(today);
  const mediumArticle = pickMediumArticle(today);
  const quiz = isSunday ? generateQuiz() : null;

  // ensure today's row exists in the sheet
  ensureTodayRow(today, bbcLesson, mediumArticle);

  const dashUrl = buildDashboardUrl(today, bbcLesson, mediumArticle, isSunday, quiz);
  const html = buildEmailHtml(today, bbcLesson, mediumArticle, isSunday, dashUrl);

  GmailApp.sendEmail(CONFIG.EMAIL, emailSubject(today, isSunday), "Open your morning dashboard: " + dashUrl, {
    htmlBody: html,
    name: "Morning Dashboard"
  });
  Logger.log("Email sent for " + formatDate(today));
}

function emailSubject(today, isSunday) {
  const dayName = today.toLocaleDateString('en-US', { weekday: 'long' });
  const date = today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (isSunday) return "Sunday review — " + date + " · weekly quiz inside";
  return dayName + ", " + date + " — your morning routine";
}

// ════════════════════════════════════════════════════════════
//  EMAIL HTML — simple, clean, just a button to the dashboard
// ════════════════════════════════════════════════════════════
function buildEmailHtml(today, bbc, medium, isSunday, dashUrl) {
  const dayName = today.toLocaleDateString('en-US', { weekday: 'long' });
  const dateLong = today.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });

  return `
  <div style="font-family: Georgia, 'Times New Roman', serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; background: #f5f3ee; color: #2a2724;">
    <div style="font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #9a9489; margin-bottom: 8px;">
      ${escapeHtml(dayName)} · ${escapeHtml(dateLong)}
    </div>
    <h1 style="font-size: 32px; line-height: 1.2; font-weight: 400; margin: 0 0 8px; color: #2a2724;">
      Good morning, <em style="color: #c4632a;">Edward</em>
    </h1>
    <p style="color: #6b665e; font-size: 15px; margin: 0 0 28px;">
      Today's routine is waiting in your dashboard.
    </p>

    ${isSunday ? `
    <div style="background: #f3e6d8; border-left: 3px solid #8a5a3c; padding: 14px 18px; margin-bottom: 24px; border-radius: 6px; font-style: italic; color: #8a5a3c;">
      It's Sunday — review your week, take this week's English quiz, and see your progress chart.
    </div>` : ''}

    <table cellpadding="0" cellspacing="0" border="0" style="margin: 8px 0 28px;">
      <tr><td style="background: #2a2724; border-radius: 999px;">
        <a href="${escapeAttr(dashUrl)}" style="display: inline-block; padding: 14px 28px; color: #f5f3ee; text-decoration: none; font-family: Inter, Helvetica, Arial, sans-serif; font-size: 15px; font-weight: 500;">
          Open Morning Dashboard →
        </a>
      </td></tr>
    </table>

    <div style="border-top: 1px solid #e6e2d8; padding-top: 24px; font-family: Inter, Helvetica, Arial, sans-serif; font-size: 14px; color: #6b665e;">
      <div style="margin-bottom: 12px;"><strong style="color: #2a2724;">Today's lineup:</strong></div>
      <ul style="padding-left: 18px; margin: 0; line-height: 1.9;">
        <li>Bespeak — daily session</li>
        <li>EWA English — daily session</li>
        <li>BBC: ${escapeHtml(bbc.title)}</li>
        <li>Medium: ${escapeHtml(medium.title)} (~${escapeHtml(medium.readTime)} min)</li>
        ${isSunday ? '<li><strong>Sunday quiz</strong> + your weekly progress chart</li>' : ''}
      </ul>
    </div>

    <div style="margin-top: 28px; font-family: Inter, Helvetica, Arial, sans-serif; font-size: 12px; color: #9a9489;">
      Tip: bookmark the dashboard link — it works from your phone too.
    </div>
  </div>
  `;
}

// ════════════════════════════════════════════════════════════
//  DASHBOARD URL — pass all data as query params
// ════════════════════════════════════════════════════════════
function buildDashboardUrl(today, bbc, medium, isSunday, quiz) {
  const base = CONFIG.DASHBOARD_URL.replace(/\/$/, "") + "/";
  const parts = [
    "date="          + encodeURIComponent(formatDate(today)),
    "bbc_title="     + encodeURIComponent(bbc.title || ""),
    "bbc_url="       + encodeURIComponent(bbc.url || ""),
    "bbc_reason="    + encodeURIComponent(bbc.reason || ""),
    "medium_title="  + encodeURIComponent(medium.title || ""),
    "medium_url="    + encodeURIComponent(medium.url || ""),
    "medium_why="    + encodeURIComponent(medium.why || ""),
    "medium_time="   + encodeURIComponent(medium.readTime || "5"),
    "sunday="        + (isSunday ? "1" : "0"),
  ];
  if (quiz && quiz.length) {
    parts.push("quiz=" + encodeURIComponent(JSON.stringify(quiz)));
  }
  return base + "?" + parts.join("&");
}

// ════════════════════════════════════════════════════════════
//  PICK BBC LESSON — based on last week's quiz performance
// ════════════════════════════════════════════════════════════
function pickBBCLesson(today) {
  const sheet = getOrCreateSheet();
  const lastScore = getLastQuizScore(sheet);
  // Use day-of-year so a single lesson holds for the week
  const weekIndex = Math.floor(daysSinceEpoch(today) / 7);

  let idx;
  let reason;
  if (lastScore === null) {
    idx = weekIndex % BBC_LESSONS.length;
    reason = "Picked for this week — fresh start.";
  } else if (lastScore >= 80) {
    // step up
    idx = (weekIndex + 3) % BBC_LESSONS.length;
    reason = "Last quiz: " + lastScore + "% — stepping up with a richer topic.";
  } else if (lastScore >= 50) {
    idx = (weekIndex + 1) % BBC_LESSONS.length;
    reason = "Last quiz: " + lastScore + "% — solid; continuing at this level.";
  } else {
    // step down / consolidate
    idx = weekIndex % BBC_LESSONS.length;
    reason = "Last quiz: " + lastScore + "% — easing off this week to rebuild.";
  }

  const lesson = BBC_LESSONS[idx];
  return { title: lesson.title, url: lesson.url, reason: reason };
}

// ════════════════════════════════════════════════════════════
//  PICK MEDIUM — rotating real search URL (no fake links)
// ════════════════════════════════════════════════════════════
function pickMediumArticle(today) {
  const topic = MEDIUM_TOPICS[today.getDay() % MEDIUM_TOPICS.length];
  const cap = topic.charAt(0).toUpperCase() + topic.slice(1);
  return {
    title: cap,
    url: "https://medium.com/search?q=" + encodeURIComponent(topic),
    why: "Today's focus: " + topic + " — pick a recent piece that catches your eye.",
    readTime: "5"
  };
}

// ════════════════════════════════════════════════════════════
//  GENERATE QUIZ — calls Claude API on Sundays
// ════════════════════════════════════════════════════════════
function generateQuiz() {
  // Build context from the past week's BBC lesson
  const lastWeekLesson = pickBBCLesson(new Date(Date.now() - 7 * 86400000));

  const prompt = `Generate exactly 5 short English-learning multiple-choice quiz questions for a B1–B2 learner whose goal is improving listening and speaking. Mix: 2 grammar/usage, 2 vocabulary in context, 1 conversational expression. Theme loosely around: "${lastWeekLesson.title}". Each question has 4 options; the correct one is the most natural in real conversation.

Return ONLY a JSON array. No markdown, no preamble. Format:
[{"q":"...","opts":["...","...","...","..."],"answer":0}, ...]

The "answer" is the 0-based index of the correct option.`;

  try {
    const resp = UrlFetchApp.fetch("https://api.anthropic.com/v1/messages", {
      method: "post",
      contentType: "application/json",
      headers: {
        "x-api-key": CONFIG.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      payload: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1500,
        messages: [{ role: "user", content: prompt }]
      }),
      muteHttpExceptions: true
    });
    const data = JSON.parse(resp.getContentText());
    if (!data.content || !data.content[0]) return null;
    let text = data.content[0].text.trim();
    // strip any code fences
    text = text.replace(/^```(?:json)?\s*/i, "").replace(/```$/,"").trim();
    const quiz = JSON.parse(text);
    return Array.isArray(quiz) ? quiz : null;
  } catch (e) {
    Logger.log("Quiz generation failed: " + e);
    return null; // dashboard will use its fallback
  }
}

// ════════════════════════════════════════════════════════════
//  GOOGLE SHEET HELPERS
// ════════════════════════════════════════════════════════════
function getOrCreateSheet() {
  const ss = SpreadsheetApp.openById(CONFIG.SHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.getRange(1, 1, 1, 9).setValues([[
      "date","bespeak","ewa","bbc","medium","bbc_title","medium_title","quiz_score","notes"
    ]]);
    sheet.getRange(1, 1, 1, 9).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureTodayRow(today, bbc, medium) {
  const sheet = getOrCreateSheet();
  const dateStr = formatDate(today);
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (formatDate(new Date(data[i][0])) === dateStr) return; // already exists
  }
  sheet.appendRow([dateStr, false, false, false, false, bbc.title, medium.title, "", ""]);
}

function getLastQuizScore(sheet) {
  const data = sheet.getDataRange().getValues();
  for (let i = data.length - 1; i >= 1; i--) {
    const score = data[i][7];
    if (score !== "" && score !== null && !isNaN(score)) return Number(score);
  }
  return null;
}

// ════════════════════════════════════════════════════════════
//  WEB APP — doGet (load state) + doPost (save state)
//  The dashboard on GitHub Pages calls these for sync.
// ════════════════════════════════════════════════════════════
function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || "";
  if (action === "load") {
    return jsonResponse(loadStateForDate(e.parameter.date));
  }
  return jsonResponse({ ok: true, message: "Morning Dashboard API" });
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.action === "save") {
      saveStateForDate(body);
      return jsonResponse({ ok: true });
    }
    return jsonResponse({ ok: false, error: "unknown action" });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function loadStateForDate(dateStr) {
  const sheet = getOrCreateSheet();
  const data = sheet.getDataRange().getValues();
  let row = null;
  for (let i = 1; i < data.length; i++) {
    if (formatDate(new Date(data[i][0])) === dateStr) {
      row = {
        date: dateStr,
        bespeak: !!data[i][1],
        ewa: !!data[i][2],
        bbc: !!data[i][3],
        medium: !!data[i][4]
      };
      break;
    }
  }
  // Also build the current week's progress for Sunday view
  const week = buildWeekProgress(data, dateStr);
  return { row: row, week: week };
}

function saveStateForDate(body) {
  const sheet = getOrCreateSheet();
  const data = sheet.getDataRange().getValues();
  const dateStr = body.date;
  for (let i = 1; i < data.length; i++) {
    if (formatDate(new Date(data[i][0])) === dateStr) {
      sheet.getRange(i + 1, 2).setValue(!!body.bespeak);
      sheet.getRange(i + 1, 3).setValue(!!body.ewa);
      sheet.getRange(i + 1, 4).setValue(!!body.bbc);
      sheet.getRange(i + 1, 5).setValue(!!body.medium);
      if (body.quizScore !== null && body.quizScore !== undefined) {
        sheet.getRange(i + 1, 8).setValue(body.quizScore);
      }
      return;
    }
  }
  // row didn't exist — create it
  sheet.appendRow([
    dateStr, !!body.bespeak, !!body.ewa, !!body.bbc, !!body.medium,
    "", "", body.quizScore || "", ""
  ]);
}

function buildWeekProgress(data, todayStr) {
  // Find Monday of the current week, then return 7 booleans per task
  const today = new Date(todayStr + "T00:00:00");
  const day = today.getDay(); // 0=Sun
  const offsetToMon = (day === 0 ? -6 : 1 - day);
  const monday = new Date(today);
  monday.setDate(today.getDate() + offsetToMon);

  const week = { bespeak: [], ewa: [], bbc: [], medium: [] };
  for (let d = 0; d < 7; d++) {
    const day = new Date(monday);
    day.setDate(monday.getDate() + d);
    const ds = formatDate(day);
    let found = null;
    for (let i = 1; i < data.length; i++) {
      if (formatDate(new Date(data[i][0])) === ds) { found = data[i]; break; }
    }
    week.bespeak.push(found ? !!found[1] : false);
    week.ewa.push(found ? !!found[2] : false);
    week.bbc.push(found ? !!found[3] : false);
    week.medium.push(found ? !!found[4] : false);
  }
  return week;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ════════════════════════════════════════════════════════════
//  UTILITIES
// ════════════════════════════════════════════════════════════
function formatDate(d) {
  if (typeof d === 'string') d = new Date(d);
  return d.getFullYear() + "-" +
         String(d.getMonth() + 1).padStart(2, "0") + "-" +
         String(d.getDate()).padStart(2, "0");
}
function daysSinceEpoch(d) { return Math.floor(d.getTime() / 86400000); }
function escapeHtml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}
function escapeAttr(s) { return escapeHtml(s); }
