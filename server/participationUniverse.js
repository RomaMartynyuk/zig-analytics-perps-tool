import { getSql } from './db.js';

// Rank in PostgreSQL NUMERIC precision, using ONE canonical volume date.
// The protocol table remains the universe; NULL/negative/inactive rows are
// excluded, and a new valid protocol enters without code changes.
export async function getTopVolumeParticipationUniverse({ sql = getSql(), limit = 10 } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error('Invalid participation ranking size');
  const rows = await sql`
    WITH latest AS (
      SELECT MAX(d.snapshot_date) AS day FROM protocol_daily_snapshots d
      JOIN protocols p ON p.id = d.protocol_id WHERE p.is_active = TRUE
    )
    SELECT p.id, p.slug, p.name, p.is_active, d.snapshot_date::text AS ranking_date,
      d.volume_24h::text AS ranking_volume
    FROM protocols p JOIN protocol_daily_snapshots d ON d.protocol_id = p.id CROSS JOIN latest
    WHERE p.is_active = TRUE AND d.snapshot_date = latest.day
      AND d.volume_24h IS NOT NULL AND d.volume_24h >= 0 AND d.volume_24h <> 'NaN'::numeric
    ORDER BY d.volume_24h DESC, p.slug LIMIT ${limit}
  `;
  return { requestedCount: limit, rankingDate: rows[0]?.ranking_date || null,
    protocols: rows.map((row, i) => ({ ...row, volumeRank: i + 1 })) };
}
