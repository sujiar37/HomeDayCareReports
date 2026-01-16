import { Router } from "express";
import db from "../db/database.js";

// DB row type
interface DailyReportRow {
  id: number;
  child_id: number;
  date: string;
  timestamp: string;
  diaper: string | null; // JSON array
  morning_snack: number | null;
  lunch: number | null;
  evening_snack: number | null;
  nap_start: string | null;
  nap_end: string | null;
  activities: string | null; // JSON array
  notes: string | null;
}

// API DailyReport type for frontend
export interface DailyReport {
  childId: number;
  date: string;
  diapers: { time: string; type: "wet" | "dry" | "poop" }[];
  meals: {
    morningSnack: boolean;
    lunch: boolean;
    eveningSnack: boolean;
  };
  napStart?: string;
  napEnd?: string;
  activities: string[];
  notes?: string;
}

// POST body type
interface DailyReportBody {
  date: string;
  diaper?: "wet" | "dry" | "poop";
  morningSnack?: boolean;
  lunch?: boolean;
  eveningSnack?: boolean;
  napStart?: string;
  napEnd?: string;
  activities?: string[];
  notes?: string;
}

const router = Router();

/**
 * GET /reports/:childId?date=YYYY-MM-DD
 * Returns merged daily report for a child on a specific date.
 * Diaper field is an array of all entries (timestamped)
 */
router.get("/:childId", (req, res) => {
  const toHHMM = (ts: string) => {
    const d = new Date(ts.replace(" ", "T"));
    return d.getHours().toString().padStart(2, "0") + ":" +
           d.getMinutes().toString().padStart(2, "0");
  };

  const childId = Number(req.params.childId);
  const date = req.query.date as string;

  console.log(`[BACKEND][GET] childId=${childId} date=${date}`);

  if (!date) return res.status(400).json({ error: "Date query parameter is required" });

  const stmt = db.prepare(`
    SELECT * FROM daily_reports
    WHERE child_id = ? AND date = ?
    ORDER BY timestamp ASC
  `);

  const rows: DailyReportRow[] = stmt.all(childId, date);

  const merged: DailyReport = {
    childId,
    date,
    diapers: [],
    meals: { morningSnack: false, lunch: false, eveningSnack: false },
    napStart: "",
    napEnd: "",
    activities: [],
    notes: "",
  };

  rows.forEach(r => {
    // Merge diapers
    if (r.diaper) {
      try {
        const parsed = JSON.parse(r.diaper) as { time: string; type: string }[];
        const validDiapers = parsed.filter(d => ["wet", "dry", "poop"].includes(d.type)) as {
          time: string;
          type: "wet" | "dry" | "poop";
        }[];
        merged.diapers.push(...validDiapers);
      } catch {
        // skip invalid data
      }
    }

    // Merge meals (true wins, false never overwrites true)
    merged.meals.morningSnack =
      merged.meals.morningSnack || r.morning_snack === 1;

    merged.meals.lunch =
      merged.meals.lunch || r.lunch === 1;

    merged.meals.eveningSnack =
      merged.meals.eveningSnack || r.evening_snack === 1;

    // Merge nap times
    merged.napStart = r.nap_start ?? merged.napStart;
    merged.napEnd = r.nap_end ?? merged.napEnd;

    // Merge activities
    if (r.activities) {
      try {
        const act = JSON.parse(r.activities) as string[];
        merged.activities = Array.from(new Set([...merged.activities, ...act]));
      } catch {}
    }

    // Merge notes
    if (r.notes) {
      merged.notes = merged.notes ? merged.notes + "\n" + r.notes : r.notes;
    }
  });

  console.log("[BACKEND][GET] merged report:", merged);
  res.json(merged);
});

/**
 * GET /reports/:childId/timeline?date=YYYY-MM-DD
 * Read-only timeline of events for a child on a specific date
 */
router.get("/:childId/timeline", (req, res) => {
  const toHHMM = (ts: string) => {
    const d = new Date(ts.replace(" ", "T"));
    return d.getHours().toString().padStart(2, "0") + ":" +
           d.getMinutes().toString().padStart(2, "0");
  };

  const childId = Number(req.params.childId);
  const date = req.query.date as string;

  console.log(`[BACKEND][TIMELINE][GET] childId=${childId} date=${date}`);

  if (!date) {
    return res.status(400).json({ error: "Date query parameter is required" });
  }

  const rows: DailyReportRow[] = db
    .prepare(
      `
      SELECT * FROM daily_reports
      WHERE child_id = ? AND date = ?
      ORDER BY timestamp ASC
    `
    )
    .all(childId, date);

  const timeline: {
    time: string;
    label: string;
  }[] = [];

  rows.forEach(r => {
    // Diaper events
    if (r.diaper) {
      try {
        const diapers = JSON.parse(r.diaper) as { time: string; type: string }[];
        diapers.forEach(d => {
          timeline.push({
            time: d.time,
            label: `Diaper: ${d.type}`,
          });
        });
      } catch {}
    }

    // Meals
    if (r.morning_snack === 1) {
      timeline.push({ time: toHHMM(r.timestamp), label: "Meal: Morning Snack" });
    }
    if (r.lunch === 1) {
      timeline.push({ time: toHHMM(r.timestamp), label: "Meal: Lunch" });
    }
    if (r.evening_snack === 1) {
      timeline.push({ time: toHHMM(r.timestamp), label: "Meal: Evening Snack" });
    }

    // Nap
    if (r.nap_start) {
      timeline.push({ time: r.nap_start, label: "Nap started" });
    }
    if (r.nap_end) {
      timeline.push({ time: r.nap_end, label: "Nap ended" });
    }

    // Activities
    if (r.activities) {
      try {
        const acts = JSON.parse(r.activities) as string[];
        acts.forEach(a => {
          timeline.push({ time: toHHMM(r.timestamp), label: `Activity: ${a}` });
        });
      } catch {}
    }

    // Notes
    if (r.notes) {
      timeline.push({ time: toHHMM(r.timestamp), label: `Note: ${r.notes}` });
    }
  });

  console.log("[BACKEND][TIMELINE][GET] timeline events:", timeline);
  res.json(timeline);
});

/**
 * POST /reports/:childId
 * Adds or updates report for a child.
 * Diaper entries are timestamped and preserved.
 */
router.post("/:childId", (req, res) => {
  const childId = Number(req.params.childId);
  const body: DailyReportBody = req.body;

  console.log(`[BACKEND][POST] childId=${childId} body=`, body);

  const date = body.date ? String(body.date) : null;
  if (!date) return res.status(400).json({ error: "Date is required" });

  // Fetch existing report
  const existingRow: DailyReportRow | undefined = db
    .prepare("SELECT * FROM daily_reports WHERE child_id = ? AND date = ?")
    .get(childId, date);

  let diaperArray: { time: string; type: "wet" | "dry" | "poop" }[] = [];

  if (existingRow && existingRow.diaper) {
    try {
      const parsed = JSON.parse(existingRow.diaper) as { time: string; type: string }[];
      diaperArray = parsed.filter(d => ["wet", "dry", "poop"].includes(d.type)) as {
        time: string;
        type: "wet" | "dry" | "poop";
      }[];
    } catch {}
  }

  // Append new diaper
  if (body.diaper) {
    const now = new Date();
    const timeStr =
      now.getHours().toString().padStart(2, "0") +
      ":" +
      now.getMinutes().toString().padStart(2, "0");
    diaperArray.push({ time: timeStr, type: body.diaper });
  }

  // Merge other fields with existing values if not provided
  const morningSnack =
    body.morningSnack === true
      ? 1
      : body.morningSnack === false
      ? 0
      : existingRow?.morning_snack ?? null;
  const lunch =
    body.lunch === true ? 1 : body.lunch === false ? 0 : existingRow?.lunch ?? null;
  const eveningSnack =
    body.eveningSnack === true
      ? 1
      : body.eveningSnack === false
      ? 0
      : existingRow?.evening_snack ?? null;
  const napStart = body.napStart ?? existingRow?.nap_start ?? null;
  const napEnd = body.napEnd ?? existingRow?.nap_end ?? null;
  const activities =
    body.activities && Array.isArray(body.activities)
      ? JSON.stringify(body.activities)
      : existingRow?.activities ?? null;
  const notes = body.notes ?? existingRow?.notes ?? null;

  try {
    if (existingRow) {
      db.prepare(`
        UPDATE daily_reports SET
          diaper = ?,
          morning_snack = ?,
          lunch = ?,
          evening_snack = ?,
          nap_start = ?,
          nap_end = ?,
          activities = ?,
          notes = ?
        WHERE child_id = ? AND date = ?
      `).run(
        JSON.stringify(diaperArray),
        morningSnack,
        lunch,
        eveningSnack,
        napStart,
        napEnd,
        activities,
        notes,
        childId,
        date
      );
    } else {
      db.prepare(`
        INSERT INTO daily_reports
        (child_id, date, diaper, morning_snack, lunch, evening_snack, nap_start, nap_end, activities, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        childId,
        date,
        JSON.stringify(diaperArray),
        morningSnack,
        lunch,
        eveningSnack,
        napStart,
        napEnd,
        activities,
        notes
      );
    }

    console.log("[BACKEND][POST] Report saved successfully for childId=", childId);
    res.json({ message: "Report saved successfully" });
  } catch (err) {
    console.error("[BACKEND][POST] Failed to save report:", err);
    res.status(500).json({ error: "Failed to save report" });
  }
});

export default router;