// 只读检查数据库现状：表、行数、枚举、约束
// 用法：node scripts/db-inspect.mjs
import { config } from "dotenv";
config({ path: ".env.local" });

import pg from "pg";
const { Client } = pg;

const client = new Client({ connectionString: process.env.DATABASE_URL });

try {
  await client.connect();
} catch (err) {
  console.error("连接失败:", err.message);
  process.exit(1);
}

const tables = await client.query(`
  select table_name
  from information_schema.tables
  where table_schema = 'public' and table_type = 'BASE TABLE'
  order by table_name
`);

console.log("== 表 ==");
for (const row of tables.rows) {
  const c = await client.query(
    `select count(*)::int as n from "${row.table_name}"`,
  );
  console.log(`  ${row.table_name.padEnd(18)} ${c.rows[0].n} 行`);
}

const enums = await client.query(`
  select t.typname as name,
         string_agg(e.enumlabel, ' | ' order by e.enumsortorder) as vals
  from pg_type t
  join pg_enum e on t.oid = e.enumtypid
  group by t.typname
  order by t.typname
`);

console.log("\n== 枚举 ==");
for (const row of enums.rows) {
  console.log(`  ${row.name.padEnd(20)} ${row.vals}`);
}

const indexes = await client.query(`
  select indexname
  from pg_indexes
  where schemaname = 'public'
  order by indexname
`);

console.log("\n== 索引 ==");
for (const row of indexes.rows) {
  console.log(`  ${row.indexname}`);
}

await client.end();
