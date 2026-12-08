import { NextResponse } from "next/server";
import { pool } from "@server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!pool) throw new Error("Database unavailable");
    // Slot timestamps are stored as UTC without a zone. Use the local
    // appointment year and wait until the slot ends before counting it.
    const { rows } = await pool.query(`
      SELECT count(*)::integer AS confirmed_signups
      FROM loads_of_love_registrations r
      JOIN loads_of_love_time_slots s ON s.id = r.time_slot_id AND s.event_id = r.event_id
      WHERE r.status = 'confirmed'
        AND s.start_time >= (TIMESTAMPTZ '2026-01-01 00:00 America/New_York' AT TIME ZONE 'UTC')
        AND s.start_time <  (TIMESTAMPTZ '2027-01-01 00:00 America/New_York' AT TIME ZONE 'UTC')
        AND s.end_time <= (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
    `);
    return NextResponse.json(
      { year: 2026, confirmed_signups: rows[0].confirmed_signups },
      { headers: { "Cache-Control": "public, max-age=0, s-maxage=60" } },
    );
  } catch {
    return NextResponse.json({ error: "Impact count unavailable" }, {
      status: 503, headers: { "Cache-Control": "no-store" },
    });
  }
}
