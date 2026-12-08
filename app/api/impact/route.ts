import { NextResponse } from "next/server";
import { pool } from "@server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!pool) throw new Error("Database unavailable");
    // Slot timestamps are stored as UTC without a zone. Use the local
    // appointment year and wait until the slot ends before counting it.
    const { rows } = await pool.query(`
      WITH reporting AS (
        SELECT EXTRACT(YEAR FROM CURRENT_TIMESTAMP AT TIME ZONE 'America/New_York')::integer AS year
      )
      SELECT year, (
        SELECT count(*)::integer
        FROM loads_of_love_registrations r
        JOIN loads_of_love_time_slots s ON s.id = r.time_slot_id AND s.event_id = r.event_id
        WHERE r.status = 'confirmed'
          AND EXTRACT(YEAR FROM (s.start_time AT TIME ZONE 'UTC') AT TIME ZONE 'America/New_York') = reporting.year
          AND s.end_time <= (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
      ) AS confirmed_signups
      FROM reporting
    `);
    return NextResponse.json(
      rows[0],
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Impact count unavailable" }, {
      status: 503, headers: { "Cache-Control": "no-store" },
    });
  }
}
