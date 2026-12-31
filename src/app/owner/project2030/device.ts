import type { Journal, Entry } from "./model";

type Store = {
  entries: (Entry & { voided?: boolean })[];
  reviews: Record<string, string>;
};
const storageKey = "project2030:journal:1";
function read(): Store {
  const raw = localStorage.getItem(storageKey);
  return raw ? JSON.parse(raw) : { entries: [], reviews: {} };
}

function display(journal: Journal, store: Store, message = ""): Journal {
  const events = store.entries
    .filter((e) => !e.voided)
    .sort((a, b) => b.day.localeCompare(a.day) || b.id - a.id);
  return { ...journal, events, reviews: store.reviews, message };
}

export function loadDevice(journal: Journal) {
  return display(journal, read());
}

function duration(value: string) {
  if (!value) return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 1440)
    throw Error("分钟应为 0–1440 的整数");
  return n;
}

export function change(store: Store, p: Record<string, string>, today: string) {
  if (p.action === "void") {
    const entry = store.entries.find((e) => !e.voided && e.id === Number(p.id));
    if (!entry) throw Error("记录不存在");
    entry.voided = true;
    return "已撤销 #" + entry.id;
  }
  const day = p.date;
  if (
    !day ||
    day > today ||
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    new Date(day).toISOString().slice(0, 10) !== day
  )
    throw Error("请检查纽约日期");
  if (p.action === "review") {
    if (!p.body?.trim()) throw Error("请填写复盘");
    const tasks = [p.task0, p.task1, p.task2].filter(Boolean);
    store.reviews[day] =
      (store.reviews[day] || "") +
      "\n## " +
      day +
      " 周复盘\n" +
      p.body +
      "\n" +
      tasks.map((t) => "- " + t).join("\n") +
      "\n";
    return "已追加周复盘";
  }
  if (p.action !== "add") throw Error("操作无效");
  const entry: Entry = {
    day,
    area: p.area || null,
    minutes: duration(p.minutes),
    shorts: duration(p.shorts),
    note: p.note?.trim() || "",
    proof: p.proof?.trim() || "",
    followup: p.next?.trim() || "",
    id: store.entries.length + 1,
  };
  const rows = store.entries.filter((e) => e.day === day && !e.voided);
  if (entry.shorts !== null) {
    if (rows.some((e) => e.shorts !== null)) throw Error("当日已有短视频记录");
  } else {
    if (!entry.area || !entry.note) throw Error("请填写活动内容");
    if (rows.reduce((n, e) => n + (e.minutes ?? 0), entry.minutes ?? 0) > 1440)
      throw Error("当天已超过 24 小时");
    if (
      rows.some(
        (e) =>
          e.area === entry.area &&
          e.minutes === entry.minutes &&
          e.note === entry.note &&
          e.proof === entry.proof &&
          e.followup === entry.followup,
      )
    )
      throw Error("记录已存在");
  }
  store.entries.push(entry);
  return "本机已记录 #" + entry.id;
}

export async function saveDevice(journal: Journal, p: Record<string, string>) {
  return navigator.locks.request(storageKey, () => {
    const store = read();
    if (p.action === "backup") {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(store)], { type: "application/json" }),
      );
      link.download = "Project2030-" + journal.today + ".json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      return display(journal, store, "已生成本浏览器日志备份");
    }
    const message = change(store, p, journal.today);
    localStorage.setItem(storageKey, JSON.stringify(store));
    return display(journal, store, message);
  });
}

export async function restoreDevice(journal: Journal, file: File) {
  const restored: Store = JSON.parse(await file.text());
  const day = (s: string) =>
    typeof s === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    s <= journal.today &&
    new Date(s).toISOString().slice(0, 10) === s;
  const mins = (n: number | null) =>
    n === null || (Number.isInteger(n) && n >= 0 && n <= 1440);
  if (
    !Array.isArray(restored.entries) ||
    !restored.reviews ||
    Array.isArray(restored.reviews) ||
    typeof restored.reviews !== "object" ||
    !Object.entries(restored.reviews).every(
      ([k, v]) => day(k) && typeof v === "string",
    ) ||
    !restored.entries.every(
      (e, i) =>
        e.id === i + 1 &&
        day(e.day) &&
        mins(e.minutes) &&
        mins(e.shorts) &&
        (e.area === null
          ? e.shorts !== null
          : Object.hasOwn(journal.areas, e.area)) &&
        [e.note, e.proof, e.followup].every((t) => typeof t === "string"),
    )
  )
    throw Error("备份格式有误");
  return navigator.locks.request(storageKey, () => {
    const current = read();
    if (current.entries.length || Object.keys(current.reviews).length)
      throw Error("请在无记录的浏览器中恢复，以免覆盖已有记录");
    localStorage.setItem(storageKey, JSON.stringify(restored));
    return display(journal, restored, "已恢复浏览器备份");
  });
}
