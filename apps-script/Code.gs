/**
 * Linear Coach results endpoint.
 *
 * Bind this script to the spreadsheet (Extensions → Apps Script), then
 * Deploy → New deployment → Web app.
 *   Execute as: Me
 *   Who has access: Anyone
 * Copy the web app URL into src/config.ts as RESULTS_ENDPOINT.
 *
 * Each POST appends one row to Results and one row per missed question to Mistakes.
 * The browser sends JSON as text/plain so the request stays simple (no CORS preflight).
 */

var RESULT_HEADERS = [
  "Timestamp",
  "Student",
  "Activity",
  "Skills",
  "Score",
  "Total",
  "TimeSpentSec",
  "MissedCount",
  "Mastery",
];

var MISTAKE_HEADERS = [
  "Timestamp",
  "Student",
  "Activity",
  "Skill",
  "Prompt",
  "StudentAnswer",
  "CorrectAnswer",
  "Misconception",
];

function doGet() {
  return ContentService.createTextOutput("Linear Coach results endpoint is running.");
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    var data = JSON.parse(raw || "{}");
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var results = sheetWithHeaders_(ss, "Results", RESULT_HEADERS);
    var mistakes = sheetWithHeaders_(ss, "Mistakes", MISTAKE_HEADERS);
    var skills = Array.isArray(data.skills) ? data.skills.join(", ") : "";
    var missed = Array.isArray(data.missed) ? data.missed : [];
    results.appendRow([
      data.timestamp || new Date().toISOString(),
      data.student || "",
      data.activityType || "",
      skills,
      Number(data.score || 0),
      Number(data.total || 0),
      Number(data.timeSpentSec || 0),
      missed.length,
      JSON.stringify(data.mastery || {}),
    ]);
    missed.forEach(function (miss) {
      mistakes.appendRow([
        data.timestamp || new Date().toISOString(),
        data.student || "",
        data.activityType || "",
        miss.skill || "",
        String(miss.prompt || "").slice(0, 1000),
        String(miss.studentAnswer || "").slice(0, 500),
        String(miss.correctAnswer || "").slice(0, 500),
        miss.misconception || "",
      ]);
    });
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  }
}

function sheetWithHeaders_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
  }
  return sheet;
}
