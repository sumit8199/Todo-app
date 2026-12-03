import mysql, { type Pool } from "mysql2/promise";
import { env } from "./env.js";
import { logger } from "./logger.js";

let pool: Pool | null = null;

function createPool(): Pool {
  return mysql.createPool({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    connectionLimit: env.DB_CONNECTION_LIMIT,
    waitForConnections: true,
    queueLimit: 0,
    charset: "utf8mb4",
  });
}

export function getPool(): Pool {
  if (!pool) {
    pool = createPool();
  }
  return pool;
}

export async function connectDatabase(): Promise<void> {
  const activePool = getPool();
  let connection;
  try {
    connection = await activePool.getConnection();
    await connection.ping();
    await connection.query("SELECT 1");
    logger.info(
      { type: "startup", tag: "DB", host: env.DB_HOST, port: env.DB_PORT, database: env.DB_NAME },
      `Connected to MySQL (${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME})`
    );
  } catch (err) {
    await disconnectDatabase();
    throw err;
  } finally {
    connection?.release();
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (!pool) return;
  const activePool = pool;
  pool = null;
  await activePool.end();
}

export async function checkDatabaseHealth(): Promise<{ status: "up" | "down" }> {
  if (!pool) {
    return { status: "down" };
  }
  try {
    await pool.query("SELECT 1");
    return { status: "up" };
  } catch {
    return { status: "down" };
  }
}
