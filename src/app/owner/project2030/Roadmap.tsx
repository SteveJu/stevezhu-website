import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { readingPair, nextWeek, type Plan, type WeekPlan } from "./model";

function Week({
  item,
  index,
  active,
}: {
  item: WeekPlan;
  index: number;
  active: boolean;
}) {
  return (
    <div className="record">
      <b>
        W{String(index + 1).padStart(2, "0")}　{item.start.slice(5)} –{" "}
        {item.end.slice(5)}　{item.hours} h {active ? " · 本周" : ""}
      </b>
      <p>练习　{item.practice}</p>
      <p>行动　{item.action}</p>
      <p>验收　{item.output}</p>
    </div>
  );
}

export function Focus({
  plan,
  today,
  open,
}: {
  plan: Plan;
  today: string;
  open: () => void;
}) {
  const weeks = plan.weeks ?? [];
  const item = nextWeek(weeks, today);
  if (!item) return null;
  const before = today < item.start;
  return (
    <section className="panel">
      <div className="flex justify-between items-center">
        <h2>{before ? "开年准备" : "本周安排"}</h2>
        <button onClick={open}>
          查看月计划 <ArrowRight size={16} />
        </button>
      </div>
      {before && <p className="mt-3 text-sm">1 月 1–3 日 · {plan.prep}</p>}
      <Week item={item} index={weeks.indexOf(item)} active={!before} />
    </section>
  );
}

export default function Roadmap({
  plan,
  today,
}: {
  plan: Plan;
  today: string;
}) {
  const weeks = plan.weeks ?? [];
  const upcoming = nextWeek(weeks, today);
  const [choice, setChoice] = useState<number>();
  const month = choice ?? Number((upcoming?.start ?? today).slice(5, 7));
  const m = plan.months?.[month - 1];
  return (
    <div className="roadmap">
      <p>{plan.objective}</p>
      <div className="grid grid-cols-4 gap-1 mt-4" aria-label="按季度查看">
        {[1, 2, 3, 4].map((q) => (
          <button
            key={q}
            className={Math.ceil(month / 3) === q ? "primary" : "chip"}
            aria-pressed={Math.ceil(month / 3) === q}
            onClick={() => setChoice(3 * q - 2)}
          >
            Q{q}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm">{plan.quarters[Math.ceil(month / 3) - 1]}</p>
      <details className="my-4">
        <summary className="cursor-pointer text-sm">
          执行节奏与调整规则 · 第 {plan.version} 版
        </summary>
        <small>
          {plan.updated}　{plan.reason}
        </small>
        {plan.rhythm?.map((s) => (
          <p className="mt-2 text-sm" key={s}>
            {s}
          </p>
        ))}
      </details>
      <div className="grid grid-cols-3 gap-1 mb-5">
        {plan.books.map(
          (_, i) =>
            Math.floor(i / 3) === Math.floor((month - 1) / 3) && (
              <button
                key={i}
                aria-pressed={month === i + 1}
                className={month === i + 1 ? "primary" : "chip"}
                onClick={() => setChoice(i + 1)}
              >
                {i + 1}月
              </button>
            ),
        )}
      </div>
      <h2>
        {month} 月 · {m?.title ?? "下半年候选安排"}
      </h2>
      <div className="record">
        {readingPair(plan, month - 1).map((book) => (
          <div key={book.title} className="mb-4">
            <small>{book.label}</small>
            <b className="block">{book.title}</b>
            <p>{book.prompt}</p>
          </div>
        ))}
        {month === 1 && <p>1–3 日　{plan.prep}</p>}
        {m ? (
          <>
            <p>学习　{m.study}</p>
            <p>活动　{m.activity}</p>
            <p>验收　{m.check}</p>
            <p className="minimum">忙时保留　{m.minimum}</p>
          </>
        ) : (
          <p>季度复盘后确定当月重点。</p>
        )}
      </div>
      <div className="mt-5">
        <small>按周一所在月份排列 · 预算不计入实际进度</small>
      </div>
      {weeks.map(
        (w, i) =>
          Number(w.start.slice(5, 7)) === month && (
            <Week
              key={w.start}
              item={w}
              index={i}
              active={w.start <= today && w.end >= today}
            />
          ),
      )}
    </div>
  );
}
