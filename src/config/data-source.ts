import "reflect-metadata";
import { DataSource } from "typeorm";
import { env } from "./env";
import {
  Customer,
  Device,
  Invoice,
  Job,
  JobEvent,
  JobFile,
  Notification,
  Part,
  StockMovement,
  Technician,
  User,
} from "@/entities";
import { logger } from "@/utils/logger";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: env.DB_HOST,
  port: env.DB_PORT,
  username: env.DB_USERNAME,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  // Synchronize is convenient in dev but must stay OFF in production — use
  // migrations for schema changes there.
  synchronize: env.DB_SYNCHRONIZE,
  logging: env.DB_LOGGING,
  entities: [
    User,
    Technician,
    Customer,
    Device,
    Job,
    JobEvent,
    JobFile,
    Part,
    StockMovement,
    Invoice,
    Notification,
  ],
  // Pool size; adjust for your workload.
  extra: { max: 20, connectionTimeoutMillis: 10_000 },
});

export async function initDataSource(): Promise<void> {
  if (AppDataSource.isInitialized) return;
  await AppDataSource.initialize();
  logger.info({ db: env.DB_NAME }, "DataSource initialized");
}
