import { createClient } from "./client.mjs";
import { PrismaClient } from "@prisma/client";
const g = globalThis as typeof globalThis & { db?: PrismaClient };
export const db = (g.db ??= createClient());
