// Last resort when someone lost their phone, their backup codes and every remembered device.
// Check it really is them first. Usage: npm run user:two-step-off -- you@example.com
import "dotenv/config";
import pg from "pg";

const email = process.argv[2]?.toLowerCase();
if (!email) {
  console.error("Usage: npm run user:two-step-off -- email");
  process.exit(1);
}
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
const { rows } = await pool.query(
  `update users set totp_secret = null, totp_pending = null, totp_pending_at = null, totp_last_step = null, code_fails = 0, code_locked_until = null,
   sessions_valid_after = now(), updated_at = now() where email = $1 returning id`,
  [email],
);
if (rows.length) {
  await pool.query("delete from backup_codes where user_id = $1", [rows[0].id]);
  await pool.query("delete from trusted_devices where user_id = $1", [rows[0].id]);
}
await pool.end();
console.log(rows.length ? `two-step sign-in is off for ${email}` : `no login for ${email}`);
