import { execFile } from "node:child_process";
import { isAbsolute } from "node:path";
import { promisify } from "node:util";
import { readR2Object } from "@/lib/r2";
import { planKey, unseal } from "@/lib/growthPlans";
import { requireOwner } from "@/lib/ownerApi";

const run = promisify(execFile);
const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

export async function POST(req: Request) {
  const denied = await requireOwner();
  if (denied) return denied;
  const origin = req.headers.get("origin");
  if (
    !origin ||
    origin !==
      (process.env.VERCEL ? "https:" : new URL(req.url).protocol) +
        "//" +
        req.headers.get("host") ||
    req.headers.get("content-type") !== "application/json"
  )
    return reply({ error: "仅允许同站访问" }, 403);
  const cwd = process.env.PROJECT2030_DIR;
  if (process.env.VERCEL || !cwd) {
    if (process.env.VERCEL_ENV === "preview")
      return reply({ error: "请使用正式网站查看计划" }, 403);
    const payload = await req.json().catch(() => null);
    if (payload?.action !== "read")
      return reply({ error: "线上日志只保存在当前浏览器" }, 400);
    try {
      const res = await readR2Object(planKey);
      if (!res.ok) throw Error();
      const plans = JSON.parse(unseal(Buffer.from(await res.arrayBuffer())));
      const today = new Intl.DateTimeFormat("sv-SE", {
        timeZone: "America/New_York",
      }).format(new Date());
      return reply({
        device: true,
        plans,
        today,
        events: [],
        reviews: {},
        message: "",
        areas: {
          ai: "AI 训练与评估",
          cs: "计算机基础",
          interview: "面试",
          org: "组织判断",
          network: "人脉与合作",
          lead: "领导力",
          mba: "商业与 MBA",
          speak: "英文表达",
          read: "阅读与人文",
          idea: "创造力与创业",
          life: "生活与恢复",
        },
      });
    } catch {
      return reply({ error: "暂时无法读取年度计划，请稍后刷新。" }, 503);
    }
  }
  if (!isAbsolute(cwd))
    return reply(
      { error: "请在已连接 Project2030 的 Mac 上打开本地网站。" },
      503,
    );
  const input = await req.text();
  if (input.length > 100000) return reply({ error: "内容过长" }, 413);
  try {
    const job = run("python3", ["growth.py"], {
      cwd,
      timeout: 15000,
      maxBuffer: 32 * 1024 * 1024,
      env: {
        NODE_ENV: process.env.NODE_ENV,
        PATH: process.env.PATH,
        PYTHONUTF8: "1",
      },
    });
    job.child.stdin?.on("error", () => {}).end(input);
    const result = JSON.parse((await job).stdout);
    return reply(result, result.error ? 400 : 200);
  } catch {
    return reply(
      {
        error:
          "本地日志不可用，请检查 Mac 上的项目路径和 Python。刷新核对记录后再重试。",
      },
      500,
    );
  }
}
