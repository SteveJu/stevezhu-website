export type Entry = {
  id: number;
  day: string;
  area: string | null;
  minutes: number | null;
  shorts: number | null;
  note: string;
  proof: string;
  followup: string;
};
export type Journal = {
  device?: boolean;
  plans: Record<string, Plan>;
  today: string;
  areas: Record<string, string>;
  events: Entry[];
  reviews: Record<string, string>;
  message: string;
};
export function shift(day: string, n: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function weekOf(day: string) {
  const start = shift(day, -((new Date(day).getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => shift(start, i));
}
export function study(rows: Entry[]) {
  return rows.filter((e) => e.area && e.area !== "life");
}
export function minutes(rows: Entry[]) {
  return study(rows).reduce((n, e) => n + (e.minutes ?? 0), 0);
}
const guides = [
  {
    area: "ai",
    title: "Judge 评估与抽样",
    detail: "自拟题 · 15 分钟",
    prompt:
      "一万个任务里 95% 合格。Judge 把所有任务都判为合格。你会批准上线吗？如果只能人工复核 100 个，如何抽样？什么结果会改变你的决定？",
    hint: "独立写出混淆矩阵、业务代价与验证方法。",
  },
  {
    area: "read",
    title: "",
    detail: "通勤阅读",
    prompt: "读完一章后，哪条观点能改变你下一次做决定的方式？",
    hint: "记录章节，用自己的话复述，提出一个反例和行动。",
  },
  {
    area: "interview",
    title: "Python 评估器",
    detail: "自拟实作 · 45 分钟",
    prompt:
      "输入为人工标签和 Judge 结果，存在漏标和重复 ID。请独立写一个 Python 评估器，输出分组错误率，写三个边界测试。",
    hint: "记录独立完成情况、测试结果与卡点。只使用公开或合成数据。",
  },
];
export type Plan = {
  months?: MonthPlan[];
  weeks?: WeekPlan[];
  objective?: string;
  prep?: string;
  rhythm?: string[];
  version?: number;
  updated?: string;
  reason?: string;
  base: number;
  stretch: number;
  quarters: string[];
  goals: string[];
  books: string[];
  companions?: {
    title: string;
    prompt: string;
    practiceSelected?: boolean;
    practicePrompt?: string;
  }[];
  hours: Record<string, number>;
};
export function annual(events: Entry[], year: string) {
  return events.filter((e) => e.day.slice(0, 4) === year);
}

export type MonthPlan = {
  title: string;
  reading: string;
  study: string;
  activity: string;
  check: string;
  minimum: string;
};
export type WeekPlan = {
  start: string;
  end: string;
  hours: number;
  practice: string;
  action: string;
  output: string;
};
export function nextWeek(weeks: WeekPlan[], today: string) {
  return weeks.find((w) => w.end >= today);
}

export function readingPair(plan: Plan, index: number) {
  const other = plan.companions?.[index];
  const book = plan.books[index];
  if (!book) return [];
  const practice = {
    title: book,
    label: "实战与职业发展" + (other?.practiceSelected ? " · 选读" : ""),
    prompt:
      plan.months?.[index]?.reading ??
      other?.practicePrompt ??
      guides[1].prompt,
  };
  return other
    ? [
        practice,
        { title: other.title, label: "学术与认知拓展", prompt: other.prompt },
      ]
    : [practice];
}

type ReadingCalendar = Pick<Journal, "plans" | "today">;
export function currentReading(data?: ReadingCalendar) {
  if (!data) return [];
  const year = data.today.slice(0, 4);
  const first = Object.keys(data.plans).sort()[0];
  const kickoff = year < first;
  const plan = data.plans[kickoff ? first : year];
  const index = kickoff ? 0 : Number(data.today.slice(5, 7)) - 1;
  return plan
    ? readingPair(plan, index).map((book) => ({
        ...book,
        detail: index + 1 + " 月 · " + book.label,
      }))
    : [];
}

export function monthlyGuides(data?: ReadingCalendar) {
  const [first] = currentReading(data);
  return guides.map((g) =>
    g.area === "read" && first ? { ...g, ...first } : g,
  );
}
