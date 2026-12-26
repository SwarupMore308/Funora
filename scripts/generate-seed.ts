/** Writes supabase/seed.sql from the content registry. Run `npm run seed:generate` after adding activities. */
import { writeFileSync } from "node:fs";
import { buildSeed } from "./seed";
writeFileSync(new URL("../supabase/seed.sql", import.meta.url), buildSeed());
console.log("Wrote supabase/seed.sql");
