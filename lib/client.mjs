import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
export function createClient() {
  const url = new URL(process.env.DATABASE_URL);
  const schema = url.searchParams.get("schema") || "public";
  url.searchParams.delete("schema");
  const adapter = new PrismaPg(
    { connectionString: url.href, max: 4 },
    { schema },
  );
  return new PrismaClient({ adapter });
}
