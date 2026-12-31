"use client";
import { loadDevice, saveDevice, restoreDevice } from "./device";
import Link from "next/link";
import { useState, useEffect, useRef, type FormEvent } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CodeXml,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  DatabaseBackup,
  LayoutGrid,
  Map,
  MountainSnow,
  Moon,
  Sun,
  Plus,
  NotebookPen,
  History,
  Compass,
  Check,
  Undo2,
  LockKeyhole,
  LogOut,
} from "lucide-react";
import { logoutOwner } from "@/components/OwnerAccess";
import {
  annual,
  weekOf,
  shift,
  study,
  minutes,
  monthlyGuides,
  currentReading,
  readingPair,
  type Journal,
  type Entry,
} from "./model";
import Peaks from "./Peaks";
import Roadmap, { Focus } from "./Roadmap";

const tabs = ["总览", "学习", "阅读", "面试", "周复盘", "年度计划", "每日记录"];
const icons = [
  LayoutGrid,
  BrainCircuit,
  BookOpen,
  CodeXml,
  NotebookPen,
  Map,
  Plus,
];
const stamp = (day: string) => day.slice(5).replace("-", ".");
const hours = (n: number) => +(n / 60).toFixed(2);
const tabFor = (area: string | null) =>
  area === "read" ? 2 : area === "interview" ? 3 : 1;

async function request(payload: object) {
  const res = await fetch("/api/project2030", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  if (res.status === 401) {
    location.reload();
    throw Error("请重新登录");
  }
  const json = await res.json();
  if (!res.ok) throw Error(json.error);
  return json.device ? loadDevice(json) : (json as Journal);
}
export default function Workspace() {
  const [data, setData] = useState<Journal>();
  const guides = monthlyGuides(data);
  const [dark, setDark] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState(0);
  const [ref, setRef] = useState("");
  const [year, setYear] = useState("");
  const [short, setShort] = useState(false);
  const [subject, setSubject] = useState("");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const lock = useRef(false);
  useEffect(() => {
    let active = true;
    function refresh() {
      if (lock.current) return;
      request({ action: "read" })
        .then((d) => {
          if (!active || lock.current) return;
          setData(d);
          setDark(
            localStorage.growthTheme
              ? localStorage.growthTheme === "dark"
              : matchMedia("(prefers-color-scheme: dark)").matches,
          );
        })
        .catch((e) => {
          if (active) setError(e.message);
        });
    }
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, []);
  function go(i: number, title = "") {
    setTab(i);
    if (i !== 5) setYear("");
    setSearch("");
    setSubject(title || guides[i - 1]?.title || "");
    setShort(false);
    setError("");
    setNotice("");
    setRef("");
    document.querySelector("[data-scroll-container]")?.scrollTo({ top: 0 });
  }
  async function save(payload: Record<string, string>, form?: HTMLFormElement) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const d = data?.device
        ? await saveDevice(data, payload)
        : await request(payload);
      setData(d);
      setNotice(d.message);
      form?.reset();
      if (payload.action === "add") {
        setSubject(guide?.title || "");
        setSearch("");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "请刷新后核对记录");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  if (!data)
    return (
      <div className="bg-stone-100 text-stone-900 p-12 min-h-screen">
        {error || "正在读取本地日志…"}
      </div>
    );
  const { events, today, areas, reviews, plans } = data;
  const selected =
    year || String(Math.min(2030, Math.max(2027, Number(today.slice(0, 4)))));
  const plan = plans[selected];
  const rows = annual(events, selected);
  const total = minutes(rows);
  const week = weekOf(ref || today);
  const end = week[6] > today ? today : week[6];
  const current = events.filter((e) => week.includes(e.day));
  const studied = study(current);
  const shorts = current.flatMap((e) => (e.shorts === null ? [] : [e.shorts]));
  const choices = currentReading(data);
  const catalog = Object.values(plans).flatMap((p) =>
    p.books.flatMap((_, i) => readingPair(p, i)),
  );
  const selectedBook =
    choices.find((b) => b.title === subject) ??
    catalog.find((b) => b.title === subject);
  const guide =
    tab === 2 && subject
      ? {
          ...guides[1],
          title: subject,
          detail: selectedBook?.label ?? "自由阅读",
          prompt: selectedBook?.prompt ?? "这次阅读改变了你的哪个判断？",
        }
      : guides[tab - 1];
  const entries =
    tab === 4
      ? current
      : tab === 5
        ? rows
        : guide
          ? events.filter((e) => e.area && tabFor(e.area) === tab)
          : events;
  const filtered = entries.filter((e) =>
    [e.note, e.proof, e.followup, e.day, areas[e.area || ""]]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<
      string,
      string
    >;
    if (values.title?.trim())
      values.note = "「" + values.title.trim() + "」 " + values.note.trim();
    void save({ ...values, action: tab === 4 ? "review" : "add" }, form);
  }
  function list(items: Entry[]) {
    return items.length ? (
      items.map((e) => (
        <article key={e.id} className="record">
          <div className="flex gap-2 items-center">
            <b>{e.area ? areas[e.area] : "短视频"}</b>
            <small>
              {e.day} · #{e.id}
            </small>
            <span className="ml-auto">
              {e.minutes === null && e.shorts === null
                ? "未计时"
                : (e.minutes ?? e.shorts) + " min"}
            </span>
            {tab !== 0 && (
              <button
                title="撤销记录"
                disabled={busy}
                onClick={() => {
                  if (confirm("撤销 #" + e.id + "？历史仍会保留。"))
                    void save({ action: "void", id: String(e.id) });
                }}
              >
                <Undo2 size={16} />
              </button>
            )}
          </div>
          <p>{e.note}</p>
          {e.proof && <p>成果 · {e.proof}</p>}
          {e.followup && <p>跟进 · {e.followup}</p>}
        </article>
      ))
    ) : (
      <div className="empty">
        <History size={28} />
        <b>{search ? "没有匹配的记录" : "暂无记录"}</b>
        {tab === 0 && (
          <button onClick={() => go(6)}>
            添加第一条记录 <ArrowRight size={15} />
          </button>
        )}
      </div>
    );
  }
  const progress = plan && (
    <section className="panel target">
      <button
        className="flex justify-between items-center w-full"
        onClick={() => go(tab === 5 ? 0 : 5)}
      >
        <h2>Project {selected}</h2>
        <ArrowUpRight size={19} />
      </button>
      <div className="flex items-center justify-around gap-5 flex-1 py-3">
        <div
          className="dial"
          style={{
            background: `conic-gradient(var(--accent) ${Math.min(100, total / (plan.base * 0.6))}%,var(--line) 0)`,
          }}
        >
          <div>
            <strong>{+(total / (plan.base * 0.6)).toFixed(1)}%</strong>
            <small>基础目标</small>
          </div>
        </div>
        <div className="space-y-2">
          <small>年度累计</small>
          <h2>
            {hours(total)} <small>/ {plan.base} h</small>
          </h2>
          <small>挑战 {plan.stretch} h</small>
        </div>
      </div>
      <small>
        {selected > today.slice(0, 4)
          ? selected + " 年 1 月 1 日开始计入"
          : "仅统计该年度已计时的学习"}
      </small>
    </section>
  );
  return (
    <div lang="zh-CN" className={"growth " + (dark ? "night" : "")}>
      <header>
        <div className="wrap flex items-center gap-4">
          <button className="logo" onClick={() => go(0)}>
            <span>
              <MountainSnow size={23} />
            </span>
            Project 2030
          </button>
          <nav>
            {tabs.slice(0, 6).map((t, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={t}
                  aria-current={tab === i ? "page" : undefined}
                  onClick={() => go(i)}
                >
                  <Icon size={17} />
                  {t}
                </button>
              );
            })}
          </nav>
          <div className="ml-auto flex gap-2">
            <button
              className="tool"
              aria-label="备份数据"
              title="备份数据"
              disabled={busy}
              onClick={() => save({ action: "backup" })}
            >
              <DatabaseBackup size={19} />
            </button>
            <button
              className="tool"
              aria-label="切换主题"
              onClick={() => {
                localStorage.growthTheme = dark ? "light" : "dark";
                setDark(!dark);
              }}
            >
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <button
              className="tool"
              title="退出 Owner"
              onClick={async () => {
                if (await logoutOwner()) location.href = "/";
              }}
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>
      <div className="wrap pb-16">
        <div className="flex justify-between items-center my-7">
          <div>
            <small className="flex items-center gap-2">
              <CalendarDays size={15} /> {today.replaceAll("-", " / ")}　周
              {"一二三四五六日"[weekOf(today).indexOf(today)]} · 纽约
            </small>
            <h1>
              {
                [
                  "成长总览",
                  "学习地图",
                  "阅读追踪",
                  "面试训练",
                  "周复盘",
                  "年度计划",
                  "每日记录",
                ][tab]
              }
            </h1>
          </div>
          {tab !== 6 && (
            <button className="primary" onClick={() => go(6)}>
              <Plus size={18} />
              每日记录
            </button>
          )}
        </div>
        {data.device && (
          <p className="mb-4 text-sm">
            仅显示本浏览器的进度，未连接 Mac 日志。清除浏览器数据前请下载备份。
            <button
              className="underline"
              onClick={() => {
                const input = document.createElement("input");
                input.type = "file";
                input.accept = ".json";
                input.onchange = async () => {
                  const file = input.files?.[0];
                  if (!file) return;
                  try {
                    const d = await restoreDevice(data, file);
                    setData(d);
                    setError("");
                    setNotice(d.message);
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "恢复失败");
                  }
                };
                input.click();
              }}
            >
              恢复备份
            </button>
          </p>
        )}
        {(error || notice) && (
          <div role="status" className="feedback">
            {error || notice}
            <button
              onClick={() => {
                setError("");
                setNotice("");
              }}
            >
              关闭
            </button>
          </div>
        )}
        <div key={tab} className="layout">
          {tab === 0 && (
            <>
              <section className="hero relative overflow-hidden">
                <Peaks />
                <div className="relative">
                  <b className="flex items-center gap-2">
                    <Compass size={19} /> 本周学习投入
                  </b>
                  <div className="value">
                    {Math.floor(minutes(current) / 60)}
                    <span>小时</span>
                    {minutes(current) % 60}
                    <span>分钟</span>
                  </div>
                  <p>
                    学习记录 {studied.length} 条　·　成果{" "}
                    {studied.filter((e) => e.proof).length} 项
                  </p>
                  <div className="flex gap-2 mt-7">
                    {week.map((day, i) => (
                      <div className="day" key={day}>
                        {" "}
                        {"一二三四五六日"[i]}
                        <span className={day === today ? "today" : ""}>
                          {studied.some((e) => e.day === day) ? (
                            <Check size={16} />
                          ) : (
                            Number(day.slice(-2))
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
              {progress || (
                <section className="panel">
                  <h2>Project {selected}</h2>
                  <p>本年度已记录 {hours(total)} h，目标待制定。</p>
                </section>
              )}
              {plan?.weeks?.length ? (
                <Focus plan={plan} today={today} open={() => go(5)} />
              ) : (
                <section className="panel">
                  <h2>练习建议</h2>
                  {guides.map((g, i) => {
                    const Icon = icons[i + 1];
                    return (
                      <button
                        key={g.area}
                        className={"choice c" + i}
                        onClick={() => go(i + 1, g.title)}
                      >
                        <span>
                          <Icon size={22} />
                        </span>
                        <div className="flex-1">
                          <b>{g.title}</b>
                          <small>
                            {tabs[i + 1]} · {g.detail}
                          </small>
                        </div>
                        <ChevronRight size={18} />
                      </button>
                    );
                  })}
                </section>
              )}
              <section className="panel">
                <div className="flex justify-between">
                  <h2>最近记录</h2>
                  <button onClick={() => go(6)}>
                    全部 <ArrowRight size={16} />
                  </button>
                </div>
                {list(events.slice(0, 3))}
              </section>
            </>
          )}
          {tab === 5 && (
            <>
              <section className="panel">
                <div className="flex gap-2 flex-wrap mb-5">
                  {["2027", "2028", "2029", "2030"].map((y) => (
                    <button
                      className={y === selected ? "primary" : "chip"}
                      key={y}
                      onClick={() => setYear(y)}
                    >
                      {y}
                    </button>
                  ))}
                </div>
                <h2>Project {selected} · 年度计划</h2>
                {plan ? (
                  <>
                    <p className="my-4">{plan.goals.join("　/　")}</p>
                    {plan.weeks?.length ? (
                      <Roadmap key={selected} plan={plan} today={today} />
                    ) : (
                      plan.quarters.map((q, i) => (
                        <article className="record" key={q}>
                          <b>Q{i + 1}</b>
                          <p>{q}</p>
                          <small>
                            {plan.books
                              .slice(i * 3, i * 3 + 3)
                              .flatMap((_, j) =>
                                readingPair(plan, i * 3 + j).map(
                                  (b) => b.title,
                                ),
                              )
                              .join(" · ")}
                          </small>
                        </article>
                      ))
                    )}
                  </>
                ) : (
                  <p className="mt-4">
                    待 {+selected - 1} 年底制定。该年度已记录 {hours(total)} h。
                  </p>
                )}
              </section>
              <div className="space-y-5">
                {progress}
                {plan && (
                  <section className="panel">
                    <h2>挑战分配 · 小时</h2>
                    {Object.entries(plan.hours).map(([a, h]) => (
                      <div key={a} className="flex justify-between mt-3">
                        {areas[a]}
                        <b>
                          {hours(minutes(rows.filter((e) => e.area === a)))} /{" "}
                          {h}
                        </b>
                      </div>
                    ))}
                  </section>
                )}
              </div>
            </>
          )}
          {(guide || tab === 6) && (
            <>
              <section className="panel">
                {guide ? (
                  <>
                    {tab === 2 && choices.length > 1 && (
                      <div className="mb-4 grid grid-cols-2 gap-2">
                        {choices.map((b) => (
                          <button
                            type="button"
                            aria-pressed={subject === b.title}
                            className={subject === b.title ? "primary" : "chip"}
                            key={b.title}
                            style={{ whiteSpace: "normal", minWidth: 0 }}
                            onClick={() => setSubject(b.title)}
                          >
                            {b.title}
                          </button>
                        ))}
                      </div>
                    )}
                    <h2>{guide.title}</h2>
                    <small>{guide.detail}</small>
                    <p className="my-4">{guide.prompt}</p>
                    <small>{guide.hint}</small>
                  </>
                ) : (
                  <div className="flex gap-3">
                    {["成长活动", "短视频累计"].map((s, i) => (
                      <button
                        className={short === !!i ? "primary" : "chip"}
                        key={s}
                        onClick={() => setShort(!!i)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
                <form key={String(short)} onSubmit={submit}>
                  <div className="grid grid-cols-2 gap-3">
                    <label>
                      纽约日期
                      <input
                        name="date"
                        type="date"
                        required
                        max={today}
                        defaultValue={today}
                      />
                    </label>
                    <label>
                      {short ? "当日累计分钟" : "分钟 · 可留空"}
                      <input
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max="1440"
                        name={short ? "shorts" : "minutes"}
                        required={short}
                      />
                    </label>
                  </div>
                  {!short && (
                    <>
                      <label>
                        方向
                        <select name="area" defaultValue={guide?.area || "ai"}>
                          {Object.entries(areas)
                            .filter(([a]) => !guide || tabFor(a) === tab)
                            .map(([a, v]) => (
                              <option value={a} key={a}>
                                {v}
                              </option>
                            ))}
                        </select>
                      </label>
                      {guide && (
                        <label>
                          {tab === 2 ? "书名" : "主题 / 题目"}
                          <input
                            name="title"
                            required
                            list="subjects"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                          />
                          <datalist id="subjects">
                            {[
                              ...new Set([
                                guide.title,
                                ...(tab === 2
                                  ? catalog.map((b) => b.title)
                                  : []),
                                ...entries.flatMap(
                                  (e) => e.note.match(/^「(.+?)」/)?.[1] || [],
                                ),
                              ]),
                            ].map((s) => (
                              <option key={s}>{s}</option>
                            ))}
                          </datalist>
                        </label>
                      )}
                      <label>
                        {guide
                          ? tab === 2
                            ? "章节与阅读笔记"
                            : "独立作答"
                          : "做了什么"}
                        <textarea
                          name="note"
                          required
                          rows={4}
                          placeholder="只记已发生的事，工作内容请匿名概括"
                        />
                      </label>
                      <label>
                        实际成果
                        <input
                          name="proof"
                          placeholder="可验证的输出或独立完成情况"
                        />
                      </label>
                      <label>
                        下次行动
                        <input
                          name="next"
                          placeholder="薄弱点、复习日期或跟进事项"
                        />
                      </label>
                    </>
                  )}
                  <button disabled={busy} className="primary">
                    保存记录
                  </button>
                </form>
              </section>
              <section className="panel">
                <h2>{guide ? tabs[tab] : "全部"}记录</h2>
                <input
                  className="my-4"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="搜索日期、主题、成果或跟进"
                />
                {guide && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {[
                      ...new Set(
                        entries.map(
                          (e) =>
                            e.note.match(/^「(.+?)」/)?.[1] || areas[e.area!],
                        ),
                      ),
                    ].map((s) => (
                      <button
                        key={s}
                        className="chip"
                        onClick={() => setSearch(s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
                {list(filtered)}
              </section>
            </>
          )}
          {tab === 4 && (
            <>
              <section className="panel">
                <div className="flex justify-between items-center">
                  <button
                    aria-label="上一周"
                    onClick={() => setRef(shift(week[0], -1))}
                  >
                    <ChevronLeft />
                  </button>
                  <h2>
                    {week[0]} — {stamp(end)}
                  </h2>
                  <button
                    aria-label="下一周"
                    disabled={end === today}
                    onClick={() => setRef(shift(week[0], 7))}
                  >
                    <ChevronRight />
                  </button>
                </div>
                <p className="my-4">
                  学习 {minutes(current)} 分钟 · 成果{" "}
                  {studied.filter((e) => e.proof).length} 项 ·{" "}
                  {shorts.length
                    ? "短视频日均 " +
                      Math.round(
                        shorts.reduce((a, b) => a + b, 0) / shorts.length,
                      ) +
                      " 分钟（" +
                      shorts.length +
                      " 天）"
                    : "短视频未记录"}
                </p>
                {list(current)}
              </section>
              <section className="panel">
                <h2>复盘与下周计划</h2>
                <form key={end} onSubmit={submit}>
                  <input type="hidden" name="date" value={end} />
                  <label>
                    本周反思
                    <textarea
                      rows={5}
                      name="body"
                      required
                      placeholder="什么能独立解决？证据是什么？哪些判断改变了？还有什么没掌握，需要跟进谁？"
                    />
                  </label>
                  {[0, 1, 2].map((i) => (
                    <label key={i}>
                      下周任务 {i + 1}
                      <input
                        name={"task" + i}
                        placeholder="可选，写清验收标准"
                      />
                    </label>
                  ))}
                  <button className="primary" disabled={busy}>
                    追加周复盘
                  </button>
                </form>
                {Object.entries(reviews)
                  .filter(([d]) => week.includes(d))
                  .map(([d, v]) => (
                    <article key={d} className="record">
                      <p>{v}</p>
                    </article>
                  ))}
              </section>
            </>
          )}
        </div>
        <footer className="flex justify-between mt-6">
          <small className="flex items-center gap-2">
            <LockKeyhole size={14} />{" "}
            {data.device ? "本浏览器存储" : "Mac 本地存储 · SQLite"}
          </small>
          <Link href="/">返回 Steve Zhu ↗</Link>
        </footer>
      </div>
    </div>
  );
}
