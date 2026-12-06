import { config } from "dotenv";
import { resolve } from "path";

config();

import { ensureAdminSeed, ensureCeoSeed } from "../src/lib/auth";
import { connectDB } from "../src/lib/mongodb";
import { getSiteSettings } from "../src/models/SiteSettings";

async function main() {
  await connectDB();
  const admin = await ensureAdminSeed();
  const ceo = await ensureCeoSeed();
  await getSiteSettings();
  console.log("Seed complete");
  console.log(`Admin username: ${admin.username}`);
  console.log(
    `Admin password: ${process.env.ADMIN_PASSWORD ? "(from ADMIN_PASSWORD)" : "(not set)"}`
  );
  console.log(`CEO username: ${ceo.username}`);
  console.log(
    `CEO password: ${process.env.CEO_PASSWORD ? "(from CEO_PASSWORD)" : "mygroup (default)"}`
  );
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
