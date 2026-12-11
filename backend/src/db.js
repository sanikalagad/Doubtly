import pg from 'pg'
import dotenv from 'dotenv'

dotenv.config()

const { Pool } = pg

const config = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 5432),
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'postgres',
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    }

export const pool = new Pool({
  ...config,
  max: 10,
})

function toPgParams(sql, params) {
  let i = 0
  const text = sql.replace(/\?/g, () => `$${++i}`)
  return { text, values: params }
}

export async function query(sql, params = []) {
  let text = sql.trim()
  const isInsert = /^insert\s+/i.test(text) && !/\breturning\b/i.test(text)
  if (isInsert) text += ' RETURNING id'
  const { text: pgText, values } = toPgParams(text, params)
  const res = await pool.query(pgText, values)
  if (isInsert) {
    return { insertId: res.rows[0]?.id, rows: res.rows, rowCount: res.rowCount }
  }
  return res.rows
}
