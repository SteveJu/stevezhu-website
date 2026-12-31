import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { seal, unseal, planKey } from "../src/lib/growthPlans.ts";
import { createR2UploadUrl, readR2Object } from "../src/lib/r2.ts";

const year = process.argv[2];
if (!/^20(27|28|29|30)$/.test(year)) throw Error("Specify plan year");
const plan = JSON.parse(
  await readFile(
    join(process.env.PROJECT2030_DIR, "plans", year + ".json"),
    "utf8",
  ),
);
const fields = [
  "version",
  "updated",
  "reason",
  "objective",
  "rhythm",
  "prep",
  "goals",
  "base",
  "stretch",
  "books",
  "companions",
  "hours",
  "quarters",
  "months",
  "weeks",
];
const selected = Object.fromEntries(fields.map((k) => [k, plan[k]]));
const current = await readR2Object(planKey);
if (!current.ok && current.status !== 404) throw Error("Plan read failed");
const plans = current.ok
  ? JSON.parse(unseal(Buffer.from(await current.arrayBuffer())))
  : {};
if (plans[year]?.version >= plan.version)
  throw Error("Publish a newer revision only");
plans[year] = selected;
const json = JSON.stringify(plans);
const type = "application/octet-stream";
const { uploadUrl } = createR2UploadUrl(planKey, type);
const headers = {
  "Content-Type": type,
  ...(current.ok
    ? { "If-Match": current.headers.get("etag") }
    : { "If-None-Match": "*" }),
};
const put = await fetch(uploadUrl, {
  method: "PUT",
  body: seal(json),
  headers,
});
if (!put.ok) throw Error("Upload failed " + put.status);
const check = await readR2Object(planKey);
if (!check.ok || unseal(Buffer.from(await check.arrayBuffer())) !== json)
  throw Error("Verification failed");
console.log("Verified", year, "v" + plan.version);
