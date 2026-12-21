import "dotenv/config";
import EmbeddedPostgres from "embedded-postgres";
import { existsSync, mkdirSync } from "node:fs";
const url = new URL(process.env.TEST_DATABASE_URL);
if (url.hostname !== "127.0.0.1") throw Error("Local DB only");
const databaseDir = ".local/data-" + url.port;
mkdirSync(".local", { recursive: true });
const pg = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: url.password,
  port: Number(url.port),
  authMethod: "scram-sha-256",
  persistent: true,
  postgresFlags: ["-h", "127.0.0.1", "-k", "/tmp"],
});
if (!existsSync(databaseDir + "/PG_VERSION")) await pg.initialise();
await pg.start();
console.log("Local Postgres ready");
for (const sig of ["SIGINT", "SIGTERM"])
  process.on(sig, async () => {
    await pg.stop();
    process.exit();
  });
