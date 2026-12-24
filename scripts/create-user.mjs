// Usage: npm run user:create -- you@example.com "Your Name" "a-strong-password"
import "dotenv/config";
import pg from "pg";
import bcrypt from "bcryptjs";

const [email, name, password] = process.argv.slice(2);
if (!email || !name || !password || password.length < 10) {
  console.error('Usage: npm run user:create -- email "Name" "password (10+ characters)"');
  process.exit(1);
}
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
const hash = await bcrypt.hash(password, 12);
await pool.query(
  `insert into users (email, name, password_hash, is_owner) values (lower($1), $2, $3, not exists (select 1 from users))
   on conflict (email) do update set name = excluded.name, password_hash = excluded.password_hash, updated_at = now()`,
  [email, name, hash],
);
await pool.end();
console.log(`login ready for ${email.toLowerCase()}`);
