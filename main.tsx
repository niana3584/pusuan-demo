import { LineChart, Line, Legend } from "recharts";
import { defaultConfigVersion } from "./config.ts";
import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Store,
  Share2,
  Presentation,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
  Wallet,
  Target,
  Timer,
  ChartNoAxesCombined,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  ReferenceDot,
} from "recharts";
import { QRCodeCanvas } from "qrcode.react";
import {
  brand,
  notice,
  risk,
  names,
  defaults,
  ranges,
  unit,
  hints,
} from "./config.ts";
import { calc, ok, valid, type Plan } from "./calculator.ts";
import { scenarios } from "./scenarios.ts";
import { encode, decode } from "./share.ts";
import { download, poster } from "./export.ts";
import "./style.css";
import "./workspace.css";
const fmt = (x: number) =>
    x.toLocaleString("zh-CN", { maximumFractionDigits: 14 }),
  money = (x: number) => fmt(x) + " 元",
  wan = (x: number) =>
    Math.abs(x) < 100 && x ? money(x) : (x / 10000).toFixed(2) + " 万元",
  time = (x: number | null) =>
    x === null ? "当前假设下无法回收" : fmt(x) + " 个月",
  orders = (x: number | null) =>
    x === null ? "当前成本结构无法保本" : fmt(x) + " 单/日";
const seq = (n: number, start = 0) =>
  Array.from({ length: n }, (_, i) => i + start);
function read(k: string, f: Plan, e = false, temp = false): Plan {
  try {
    let p = JSON.parse((temp ? sessionStorage : localStorage).getItem(k)!);
    if (ok(p, e)) return p;
  } catch {}
  return f;
}
function save(k: string, p: Plan | null, temp = false) {
  try {
    let s = temp ? sessionStorage : localStorage;
    p ? s.setItem(k, JSON.stringify(p)) : s.removeItem(k);
    return true;
  } catch {
    return false;
  }
}
let touch = 0;
const palette = [
  "#D6502D",
  "#7CA5BF",
  "#B4B9BD",
  "#567F99",
  "#E8B4A5",
  "#86938C",
  "#C2AC90",
];
function App() {
  const [period, setPeriod] = state(0),
    [selected, setSelected] = state<Record<number, number>>({});
  let [, refresh] = state(0),
    hash = location.hash,
    m = hash.match(/^#\/report\/s\/([\w-]+)(\/simulate)?$/),
    id = m?.[1] || "",
    pub = decode(id),
    sim = !!m?.[2],
    key = "sim:" + id;
  let [home, H] = state(() => read("plan", defaults)),
    [draft, D] = state<Plan | null>(() => {
      try {
        return sessionStorage.getItem("draft")
          ? read("draft", home, false, true)
          : null;
      } catch {
        return null;
      }
    }),
    [personal, P] = state<Record<string, Plan>>({}),
    [full, L] = state(false),
    [page, G] = state(1),
    [snap, N] = state<{ plan: Plan; date: string } | null>(null),
    [edit, E] = state(true),
    [modal, M] = state(""),
    [img, J] = state(""),
    [manual, U] = state(""),
    [toast, T] = state(""),
    [busy, B] = state(false),
    [saved, S] = state(true),
    [qr, Q] = state("");
  let show = full && !pub,
    base = pub || home,
    p = pub
      ? sim
        ? personal[key] || read(key, pub, true)
        : pub
      : modal && snap
        ? snap.plan
        : draft || home,
    a = p.a,
    good = ok(p, !!pub),
    r = calc(good ? a : base.a),
    o = calc(base.a),
    date =
      pub?.date ||
      (modal && snap ? snap.date : new Date().toISOString().slice(0, 10)),
    code = good ? encode(p, date) : "",
    url = location.href.split("#")[0] + "#/report/s/" + code;

  useEffect(() => {
    if (!pub)
      try {
        localStorage.setItem("defaultConfigVersion", defaultConfigVersion);
      } catch {
        S(false);
      }
  }, [!!pub]);
  function change(v: Plan) {
    if (sim) {
      P({ ...personal, [key]: v });
      if (ok(v, true)) S(save(key, v));
    } else if (draft) {
      D(v);
      if (ok(v)) S(save("draft", v, true));
    } else {
      H(v);
      if (ok(v)) S(save("plan", v));
    }
  }
  function screen(v: boolean) {
    L(v);
    if (v) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement)
      document.exitFullscreen().catch(() => {});
  }
  function finish(adopt: boolean) {
    if (adopt && draft) {
      H(draft);
      S(save("plan", draft));
    }
    save("draft", null, true);
    D(null);
    screen(false);
    M("");
  }
  function exit() {
    JSON.stringify(home) == JSON.stringify(draft) ? finish(false) : M("exit");
  }
  useEffect(() => {
    let f = () => {
      refresh((x) => x + 1);
      M("");
      window.scrollTo(0, 0);
    };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  useEffect(() => {
    let f = (e: KeyboardEvent) => {
      if (e.key == "Escape") {
        if (modal) M("");
        else if (show) exit();
      }
      if (show && !modal && !(e.target instanceof HTMLInputElement)) {
        if (e.key == "ArrowRight") G(Math.min(2, page + 1));
        if (e.key == "ArrowLeft") G(Math.max(0, page - 1));
      }
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  });
  useEffect(() => {
    if (!modal) N(null);
    if (modal == "share")
      Q(document.querySelector("canvas")?.toDataURL() || "");
  }, [modal, code]);
  useEffect(() => {
    let t = setTimeout(() => T(""), 2400);
    return () => clearTimeout(t);
  }, [toast]);
  if (hash && hash != "#/" && !pub)
    return (
      <main>
        <h1>暂时无法打开这份报告</h1>链接可能不完整，请联系招商人员重新获取。
      </main>
    );
  function update(i: number, x: string) {
    let b = a.slice();
    b[i] = x;
    change({ ...p, a: b });
  }
  function field(i: number) {
    let [lo, hi, step] = ranges[i] || [],
      v = valid(a[i], i),
      x = v ? +a[i] : lo,
      min = Math.min(lo, x),
      max = Math.max(hi, x);
    return (
      <div className="field" key={i}>
        <div className="row">
          <label htmlFor={"i" + i}>{names[i]}</label>
          <span className="box">
            <input
              id={"i" + i}
              inputMode="decimal"
              value={a[i]}
              onChange={(e) =>
                update(
                  i,
                  e.target.value.replace(/^(\d{1,3}(,\d{3})+)(\.\d+)?$/, (s) =>
                    s.replaceAll(",", ""),
                  ),
                )
              }
            />
            {unit(i)}
          </span>
        </div>
        {hi && (
          <input
            aria-label={names[i] + "滑块"}
            type="range"
            min={min}
            max={max}
            step={(x - min) % step ? 0.01 : step}
            value={x}
            style={{
              background:
                "linear-gradient(to right,var(--green) " +
                (100 * (x - min)) / (max - min) +
                "%,#d6dadd 0)",
            }}
            onChange={(e) => update(i, e.target.value)}
          />
        )}
        {!v && (
          <aside>
            请输入
            {i === 3
              ? "1–31 的整数"
              : i === 0
                ? "非负整数"
                : unit(i) == "%"
                  ? "0–100 的比例"
                  : i === 2
                    ? "正金额"
                    : "非负金额"}
            ，最多两位小数
          </aside>
        )}
        {sim || draft ? (
          <small>
            原值 {base.a[i]}
            {unit(i)} <button onClick={() => update(i, base.a[i])}>恢复</button>
          </small>
        ) : (
          hints[i] && <small>{hints[i]}</small>
        )}
      </div>
    );
  }
  let metrics = (z: typeof r) => [money(z.s), time(z.t), orders(z.b)],
    labels = ["月经营结余", "静态资金回收期", "日保本成交量"],
    warning = [
      r.V >= 100
        ? "当前变动支出比例已达到或超过营业收入，新增成交无法形成正经营贡献，请核对参数。"
        : "",
      r.s < 0
        ? "每月经营缺口 " + money(-r.s)
        : r.s === 0
          ? "当前收入刚好覆盖模型内经营支出，暂无结余用于回收启动资金。"
          : "",
    ].join("");
  let assumptions = seq(5).map((i) => [names[i], a[i] + unit(i)]),
    invest = seq(7, 12).map((i) => [names[i], money(+a[i])]),
    ops = [
      ["日均成交量", fmt(r.q) + " 单"],
      ["月营业收入", money(r.r)],
      ["月固定支出", money(r.F)],
      ["月变动支出（" + r.V + "%）", money(r.c)],
      ["月经营总支出", money(r.total)],
      ["经营结余率", r.margin],
    ],
    sc = scenarios(good ? a : base.a),
    titles = ["保守", "基准", "乐观"],
    scenario = [
      ["指标", ...titles],
      ...["日均到店", "客单价（元）", "月营业收入", ...labels].map((l, i) => [
        l,
        ...sc.map((z) => [fmt(z.n), fmt(z.p), money(z.r), ...metrics(z)][i]),
      ]),
    ],
    note =
      "保守情景到店人数减少 20%、客单价降低 5%，乐观情景分别增加 20%、5%。其余不变，情景不代表概率。";
  let diff = (u: number | null, v: number | null, s: string) =>
    u === null || v === null
      ? "见两方案状态"
      : u === v
        ? "不变"
        : (v > u ? "增加" : "减少") + fmt(Math.abs(v - u)) + s;
  let compare = [
    ["指标", "总部原方案", "我的模拟", "变化"],
    ...seq(5).map((i) => [
      names[i],
      base.a[i] + unit(i),
      a[i] + unit(i),
      diff(+base.a[i], +a[i], unit(i)),
    ]),
    ...labels.map((l, i) => [
      l,
      metrics(o)[i],
      metrics(r)[i],
      [diff(o.s, r.s, "元"), diff(o.t, r.t, "个月"), diff(o.b, r.b, "单")][i],
    ]),
  ];
  let lines = [
    brand.name + " · " + (sim ? "我的投资模拟" : "投资测算"),
    p.name,
    p.city + "   " + date,
    notice,
    "◆ 启动资金 " + wan(r.I),
    ...labels.map((l, i) => l + "   " + metrics(r)[i]),
    warning,
    ...(sim ? ["◆ 总部与个人对比", ...compare.map((v) => v.join(" / "))] : []),
    "◆ 经营假设",
    ...assumptions.map((v) => v.join("   ")),
    "◆ 投资结构",
    ...invest.map((v) => v.join("   ")),
    "◆ 月度收支",
    ...ops.map((v) => v.join("   ")),
    "◆ 经营情景",
    note,
    ...titles.flatMap((t, j) => [
      t,
      ...scenario.slice(1).map((v) => v[0] + "   " + v[j + 1]),
    ]),
    risk,
    "由铺算提供测算支持",
  ].filter((x) => x.trim());
  async function copy(s: string) {
    try {
      await navigator.clipboard.writeText(s);
      T(s == url ? "分享链接已复制" : "摘要已复制");
    } catch {
      U(s);
      M("copy");
    }
  }
  let exports = (
    <>
      <button onClick={() => copy(lines.join("\n"))}>复制文字摘要</button>
      <button
        disabled={busy}
        onClick={async () => {
          B(true);
          try {
            J(await poster(lines));
            M("image");
          } catch {
            T("图片生成失败，请复制文字摘要");
          } finally {
            B(false);
          }
        }}
      >
        {busy ? "生成中…" : "导出测算长图"}
      </button>
    </>
  );
  let rows = (data: string[][]) =>
      data.map(([k, v]) => (
        <div className="line" key={k}>
          {k}
          <b>{v}</b>
        </div>
      )),
    table = (data: string[][]) => (
      <table>
        <tbody>
          {data.map((row, i) => (
            <tr key={i}>
              {row.map((s, j) => (
                <td key={j}>{s}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  let cards = (
    <section className="metrics">
      {labels.map((l, i) => {
        let Icon = [TrendingUp, Timer, Target][i],
          s = [wan(r.s), time(r.t), orders(r.b)][i].split(" ");
        return (
          <article key={l}>
            <Icon /> {l}
            <div className={s.length === 1 ? "status" : ""}>
              <strong key={s[0]}>{s[0]}</strong> {s[1]}
            </div>
            <small>
              {
                ["收入扣除模型内支出", "按完整月份向上取整", "实际消费订单数"][
                  i
                ]
              }
            </small>
          </article>
        );
      })}
    </section>
  );
  const months = period || (r.t && r.t > 36 ? 60 : 36);
  let budget = (
      <article>
        <h2>
          <Wallet /> 启动资金 <b>{wan(r.I)}</b>
        </h2>
        <div className="bar">
          {invest.map((_, i) => (
            <span
              key={i}
              style={{
                flex: +a[i + 12],
                background: palette[i],
              }}
            />
          ))}
        </div>
        {good &&
          rows(invest.map(([k, v], i) => [k, v + " · " + r.shares[i] + "%"]))}
        <small>保证金和周转储备计入初始占用，未模拟返还。</small>
      </article>
    ),
    oper = (
      <article>
        <h2>月度经营预测</h2>
        {rows(ops)}
        <small>月经营结余 = 月营业收入 − 固定支出 − 变动支出</small>
      </article>
    ),
    scene = (
      <article>
        <h2>经营情景对比</h2>
        {table(scenario)}
        <p>{note}</p>
      </article>
    ),
    chart = (
      <article className="forecast">
        <h2>
          累计资金回收预测
          <select
            aria-label="图表周期"
            value={period}
            onChange={(e) => setPeriod(+e.target.value)}
          >
            <option value={0}>自动 · {months}个月</option>
            {[12, 24, 36, 60].map((n) => (
              <option key={n} value={n}>
                {n}个月
              </option>
            ))}
          </select>
        </h2>
        <div className="keys">
          {[1, 2, 0].map((i) => (
            <span key={i}>
              <i style={{ borderColor: palette[[2, 0, 1][i]] }} />
              {titles[i]}情景
            </span>
          ))}
          <small>单位 · 万元</small>
        </div>
        <ResponsiveContainer width="100%" height={show ? 380 : 248}>
          <LineChart
            data={r.curve
              .map(({ m }) => ({
                m,
                ...Object.fromEntries(
                  sc.map((z, i) => [titles[i], z.curve[m].y]),
                ),
              }))
              .slice(0, months + 1)}
            margin={{ right: 24, top: 20 }}
          >
            <CartesianGrid
              vertical={false}
              stroke="#dfe2e4"
              strokeDasharray="3 5"
            />
            <XAxis
              dataKey="m"
              type="number"
              domain={[0, "dataMax"]}
              unit="月"
              tickLine={false}
              axisLine={false}
            />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{
                border: 0,
                borderRadius: 11,
                padding: 12,
                boxShadow: "0 4px 20px #19223018",
              }}
              formatter={(v) => fmt(Number(Number(v).toFixed(4))) + " 万元"}
              labelFormatter={(v) => "第 " + v + " 个月"}
            />

            <ReferenceLine y={0} stroke="#75847c" ifOverflow="extendDomain" />
            {[0, 2, 1].map((i) => (
              <Line
                key={i}
                dataKey={titles[i]}
                stroke={palette[[2, 0, 1][i]]}
                strokeWidth={[1.5, 2, 1.7][i]}
                activeDot={{ r: 4, stroke: "white", strokeWidth: 2 }}

                dot={false}
                isAnimationActive={false}
              />
            ))}
            {r.t && r.t <= months && (
              <ReferenceDot
                x={r.t}
                y={r.curve[r.t].y}
                r={6}
                fill={palette[0]}
                stroke="white"
                strokeWidth={2}
                label={{
                  value: "第" + r.t + "个月",
                  position: "top",
                  offset: 12,
                  stroke: "#eceeef",
                  strokeWidth: 4,
                  paintOrder: "stroke",
                  fill: palette[0],
                  fontSize: 12,
                }}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
        <b>
          {!r.t
            ? time(null)
            : r.t > months
              ? "预计回收期超出当前图表范围"
              : "第" + r.t + "个月覆盖初始投入"}
        </b>
      </article>
    );
  const chapters = ["投资概算", "经营测算", "情景回本"],
    status = sim
      ? "客户个人模拟"
      : pub
        ? "总部原方案"
        : draft
          ? "现场临时试算"
          : JSON.stringify(home) === JSON.stringify(defaults)
            ? "示例默认方案"
            : "已采用方案";

  let controls = (
    <article>
      <h2>
        <SlidersHorizontal />
        {sim ? "调整经营假设" : ["开店投入", "经营假设", "情景参数"][page]}
        {!sim && (
          <button
            className="resetGroup"
            title="恢复本章节参数"
            aria-label="恢复本章节参数"
            onClick={() => {
              let ids =
                page === 0
                  ? seq(7, 12)
                  : page === 2 || draft
                    ? seq(5)
                    : seq(12);
              if (confirm("恢复本章节参数？"))
                change({
                  ...p,
                  a: a.map((x, i) =>
                    ids.includes(i) ? (draft ? home : defaults).a[i] : x,
                  ),
                });
            }}
          >
            <RotateCcw />
          </button>
        )}
      </h2>
      <p>
        {!sim && page === 0
          ? "调整各项建店费用，查看启动资金构成。"
          : "调整经营假设，实时查看测算结果。"}
      </p>
      {!sim && !draft && (
        <details className="identity">
          <summary>方案名称与地区</summary>
          <section className="meta">
            {(["name", "city"] as const).map((k, i) => (
              <label key={k}>
                {i ? "意向地区" : "方案名称"}
                <input
                  maxLength={40}
                  value={p[k]}
                  onChange={(e) => change({ ...p, [k]: e.target.value })}
                />
              </label>
            ))}
          </section>
        </details>
      )}
      {sim ? (
        seq(5).map(field)
      ) : page === 0 ? (
        seq(7, 12).map(field)
      ) : page === 2 ? (
        <>
          {[0, 1, 2, 4, 3].map(field)}
          {good && <p>当前启动资金 {wan(r.I)}</p>}
          <button onClick={() => G(0)}>调整开店投入</button>
        </>
      ) : (
        <>
          <details open>
            <summary>收入假设</summary>
            {seq(4).map(field)}
          </details>
          <h3>固定经营支出</h3>
          {field(4)}
          {!draft && (
            <>
              <details>
                <summary>其他固定支出</summary>
                {seq(4, 5).map(field)}
              </details>
              <details>
                <summary>变动经营支出</summary>
                {seq(3, 9).map(field)}
              </details>
            </>
          )}
        </>
      )}

      {!good && (
        <aside>
          待补齐参数，请检查名称、地区、各项输入及启动资金合计是否大于零。
        </aside>
      )}
    </article>
  );
  let actions = good && (
      <button
        className="primary"
        onClick={() => {
          N({ plan: { ...p, a: [...a] }, date });
          Q("");
          M("share");
        }}
      >
        <Share2 />
        分享方案
      </button>
    ),
    back = "#/report/s/" + id;
  let tab = selected[page] ?? [2, 0, 1][page],
    summary =
      page === 0
        ? [
            ["启动资金", wan(r.I)],
            ["装修费用", wan(+a[12])],
            ["设备及家具", wan(+a[13])],
            ["静态资金回收期", time(r.t)],
          ]
        : [
            ["月营业收入", wan(r.r)],
            ["月经营结余", wan(r.s)],
            ["静态资金回收期", time(r.t)],
            ["日保本成交量", orders(r.b)],
            ["启动资金", wan(r.I)],
          ];
  let breakdown = [...ops, ["月经营结余", money(r.s)]],
    explain = [
      a[0] + " 人 × " + a[1] + "%，每位成交顾客计一单",
      "日成交量 × " + a[2] + " 元 × " + a[3] + " 天",
      "月租金 " + money(+a[4]) + "，其他固定支出 " + money(r.other),
      "按月营业收入的 " + r.V + "% 计提",
      "月固定支出与变动支出合计",
      "月经营结余占营业收入的比例",
      "月营业收入扣除模型内固定与变动支出",
    ];
  let analysis = (
    <>
      <section className="analysis">
        <section className="metrics ribbon">
          {summary.map(([k, v]) => {
            let [n, u] = v.split(" ");
            return (
              <div key={k}>
                {k}
                <div>
                  <strong
                    className={
                      !u
                        ? "words"
                        : k === "月经营结余"
                          ? r.s < 0
                            ? "loss"
                            : "gain"
                          : ""
                    }
                  >
                    {n}
                  </strong>{" "}
                  {u}
                </div>
              </div>
            );
          })}
        </section>
        {page === 0 ? (
          <article className="allocation">
            <h2>启动资金构成</h2>
            <div>
              <svg viewBox="0 0 120 120" aria-label="投资构成环形图">
                {invest.map((_, i) => (
                  <circle
                    key={i}
                    cx="60"
                    cy="60"
                    r="50"
                    fill="none"
                    stroke={palette[i]}
                    strokeWidth="8"
                    pathLength="100"
                    strokeDasharray={r.shares[i] + " 100"}
                    strokeDashoffset={
                      -r.shares.slice(0, i).reduce((n, x) => n + Number(x), 0)
                    }
                    transform="rotate(-90 60 60)"
                  />
                ))}
              </svg>
              <section>
                {invest.map(([k], i) => (
                  <div className="row" key={k}>
                    <span>
                      <i style={{ borderColor: palette[i] }} />
                      {k}
                    </span>
                    {r.shares[i]}%
                  </div>
                ))}
              </section>
            </div>
          </article>
        ) : (
          chart
        )}
      </section>
      <nav className="tabs">
        {["收支明细", "情景对比", "投资构成", "测算依据"].map((l, i) => (
          <button
            key={l}
            aria-pressed={tab === i}
            onClick={() => setSelected({ ...selected, [page]: i })}
          >
            {l}
          </button>
        ))}
      </nav>
      <section className="ledger">
        {
          [
            <article>
              <div className="row">
                <small>经营项目</small>
                <small>标准月测算</small>
              </div>
              {breakdown.map(([k, v], i) => (
                <details key={k}>
                  <summary>
                    {k}
                    <b>{v}</b>
                  </summary>
                  {[1, 2, 3, 4].includes(i) && (
                    <div className="track">
                      <div
                        style={{
                          width:
                            (100 * [0, r.r, r.F, r.c, r.total][i]) /
                              Math.max(1, r.r, r.total) +
                            "%",
                        }}
                      />
                    </div>
                  )}
                  <p>{explain[i]}</p>
                </details>
              ))}
              <p>
                每日预计成交 {fmt(r.q)} 单
                {r.gap === null
                  ? "，新增成交无法形成正经营贡献"
                  : r.gap === 0
                    ? "，达到日保本成交量"
                    : r.gap > 0
                      ? "，高于日保本成交量 " + fmt(r.gap) + " 单"
                      : "，距离日保本成交量还差 " + fmt(-r.gap) + " 单"}
                。
              </p>
            </article>,
            scene,
            budget,
            <article>
              <h2>经营假设</h2>
              {rows(assumptions)}
              <p>
                静态资金回收期按启动资金除以正月经营结余向上取整。累计余额为历月经营结余减去启动资金。日保本成交量仅衡量经营收支平衡。
              </p>
            </article>,
          ][tab]
        }
      </section>
    </>
  );
  return (
    <div
      className={!pub && !show ? "workspace" : ""}
      style={{ "--green": "#D9502D" } as React.CSSProperties}
    >
      <header>
        <b>
          {brand.logo && pub ? <img width="32" src={brand.logo} /> : <Store />}
          {pub ? brand.name : "铺算"}
        </b>
        <span>
          {p.name}
          {!pub && (
            <small>
              {p.city} · {status}
            </small>
          )}
        </span>
        <small>
          {sim || !pub ? (saved ? "本机自动保存" : "本机保存不可用") : ""}
        </small>
        {pub ? (
          <a href={sim ? back : back + "/simulate"}>
            {sim ? "返回原报告" : "我要自己算"}
          </a>
        ) : (
          <>
            {!draft ? (
              <>
                <button
                  onClick={() =>
                    confirm("载入新版示例参数并替换当前方案？") &&
                    change(defaults)
                  }
                >
                  <RotateCcw />
                  恢复默认
                </button>
                <button
                  disabled={!good}
                  onClick={() => {
                    D(home);
                    save("draft", home, true);
                    screen(true);
                  }}
                >
                  <Presentation />
                  演示模式
                </button>
              </>
            ) : (
              <>
                <button onClick={() => screen(!show)}>
                  {show ? "分栏试算" : "全屏演示"}
                </button>
                <button onClick={exit}>退出演示</button>
              </>
            )}
            {actions}
          </>
        )}
      </header>
      {!pub && !show && (
        <nav className="chapters">
          {chapters.map((l, i) => (
            <button
              key={l}
              title={l}
              aria-pressed={page === i}
              className={page === i ? "primary" : ""}
              onClick={() => G(i)}
            >
              {[<Wallet />, <ChartNoAxesCombined />, <TrendingUp />][i]}
              {l}
            </button>
          ))}
          <small>
            {brand.name}
            <br />
            {notice}
          </small>
        </nav>
      )}
      <main
        key={pub ? "report" : page}
        className={pub ? "report" : show ? "show" : "desk"}
        onTouchStart={(e) => (touch = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          let dx = e.changedTouches[0].clientX - touch;
          if (
            show &&
            Math.abs(dx) > 80 &&
            !(e.target instanceof HTMLInputElement)
          )
            G(Math.max(0, Math.min(2, page - Math.sign(dx))));
        }}
      >
        {!pub && !show && (
          <nav className="mobile">
            {good && <b>{metrics(r).join(" · ")}</b>}
            <button onClick={() => E(true)}>调整参数</button>
            <button onClick={() => E(false)}>查看结果</button>
          </nav>
        )}
        {!pub && !show && <div className={edit ? "" : "hide"}>{controls}</div>}
        <div className={!pub && !show && edit ? "hide" : ""}>
          <h1>
            {sim
              ? "我的投资模拟"
              : pub
                ? p.name
                : show
                  ? [
                      "这家店，需要投入多少？",
                      "每月经营表现如何？",
                      "不同情景下，多久回收？",
                    ][page]
                  : "门店投资测算"}
          </h1>
          <p>
            {brand.name} · {p.city} · {pub ? date + " · " + status : status}　
            {notice}
          </p>
          {show && (
            <nav>
              {chapters.map((l, i) => (
                <button
                  key={l}
                  className={page === i ? "primary" : ""}
                  onClick={() => G(i)}
                >
                  {l}
                </button>
              ))}
              <details>
                <summary>现场调整参数</summary>
                {controls}
              </details>
            </nav>
          )}
          {sim && (
            <>
              <button onClick={() => change(base)}>恢复总部原方案</button>
              {controls}
            </>
          )}
          {good ? (
            <>
              {warning.trim() && <aside>{warning}</aside>}
              {!pub && !show ? (
                analysis
              ) : !pub ? (
                page === 0 ? (
                  <>
                    <article className="hero">
                      启动资金
                      <br />
                      <strong>{wan(r.I)}</strong>
                      <div>静态资金回收期　{time(r.t)}</div>
                    </article>
                    {budget}
                  </>
                ) : page === 2 ? (
                  <>
                    <article className="hero">
                      静态资金回收期
                      <br />
                      <strong>{time(r.t)}</strong>
                    </article>
                    {chart}
                    {scene}
                  </>
                ) : (
                  <>
                    {cards}
                    {chart}
                    <section className="strip">
                      {rows([
                        ["启动资金", wan(r.I)],
                        ["月营业收入", wan(r.r)],
                        ["月经营总支出", wan(r.total)],
                      ])}
                    </section>
                    <article>
                      <h2>经营收支结构</h2>
                      <p>
                        当前每日预计成交 {fmt(r.q)} 单
                        {r.gap === null
                          ? "，新增成交无法形成正经营贡献"
                          : r.gap === 0
                            ? "，恰好达到日保本成交量"
                            : r.gap > 0
                              ? "，较日保本成交量高 " + fmt(r.gap) + " 单"
                              : "，距离日保本成交量还差 " + fmt(-r.gap) + " 单"}
                        。
                      </p>
                      {[
                        ["营业收入", r.r],
                        ["固定支出", r.F],
                        ["变动支出", r.c],
                      ].map(([l, x]) => (
                        <div key={l}>
                          <div className="row">
                            {l}
                            <b>{money(+x)}</b>
                          </div>
                          <div className="track">
                            <div
                              style={{
                                width:
                                  (100 * +x) / Math.max(1, r.r, r.total) + "%",
                              }}
                            />
                          </div>
                        </div>
                      ))}
                      {rows([["经营结余率", r.margin]])}
                      <p>
                        {a[0]} 人 × {a[1]}% × {a[2]} 元 × {a[3]}{" "}
                        天，变动支出按收入的 {r.V}%
                        计提。月经营结余为收入扣除固定和变动支出后的余额。
                      </p>
                    </article>
                  </>
                )
              ) : (
                <>
                  {cards}
                  {sim && (
                    <article>
                      <h2>与总部原方案相比</h2>
                      {table(compare)}
                      <p>
                        月经营结余{compare[6][3]}，静态资金回收期{compare[7][3]}
                        ，日保本成交量{compare[8][3]}。
                      </p>
                    </article>
                  )}

                  {budget}
                  <article>
                    <h2>经营假设</h2>
                    {rows(assumptions)}
                  </article>
                  {oper}
                  {chart}
                  {scene}
                </>
              )}
              <p>{risk}</p>
              <small>由铺算提供测算支持</small>
            </>
          ) : (
            <aside>待补齐参数，暂停测算与导出</aside>
          )}
          {pub && (
            <>
              <p>{[brand.contact, brand.phone, brand.wechat].join(" ")}</p>
              {brand.qr && <img width="150" src={brand.qr} />}
              <footer>
                {good && exports}
                <a href={sim ? back : back + "/simulate"}>
                  {sim ? "返回原报告" : "我要自己算"}
                </a>
              </footer>
            </>
          )}
        </div>
      </main>
      {modal && (
        <div className="overlay" onClick={() => M("")}>
          <article role="dialog" onClick={(e) => e.stopPropagation()}>
            <button style={{ float: "right" }} onClick={() => M("")}>
              关闭
            </button>
            {modal == "exit" ? (
              <>
                <h2>退出临时演示？</h2>
                <button onClick={() => finish(false)}>放弃修改</button>
                <button disabled={!good} onClick={() => finish(true)}>
                  采用并退出
                </button>
                <button onClick={() => M("")}>继续试算</button>
              </>
            ) : modal == "copy" ? (
              <>
                <p>请手动复制</p>
                <textarea
                  autoFocus
                  onFocus={(e) => e.target.select()}
                  readOnly
                  value={manual}
                />
              </>
            ) : modal == "image" ? (
              <>
                <button onClick={() => download(img)}>下载 PNG</button>
                <p>长按图片保存，或发送给招商顾问。</p>
                <img src={img} />
              </>
            ) : (
              <>
                <h2>分享投资测算方案</h2>
                <p>
                  {p.name} · {draft ? "当前试算方案" : "已采用方案"} · {notice}
                </p>
                {rows([
                  ["启动资金", wan(r.I)],
                  ...labels.map((l, i) => [
                    l,
                    i === 0 ? wan(r.s) + "/月" : metrics(r)[i],
                  ]),
                ])}
                {url.length < 2100 ? (
                  <>
                    <div hidden>
                      <QRCodeCanvas value={url} size={984} marginSize={4} />
                    </div>
                    {qr && <img className="qr" src={qr} />}
                  </>
                ) : (
                  <p>链接过长，请使用长图或摘要</p>
                )}
                <button className="primary" onClick={() => copy(url)}>
                  复制链接
                </button>
                {qr && url.length < 2100 && (
                  <button onClick={() => download(qr)}>下载二维码</button>
                )}
                {exports}
                <a target="_blank" rel="noreferrer" href={url}>
                  预览客户报告
                </a>
                <p>
                  持有链接的人可以查看并转发公开测算内容，请确认不包含敏感信息。链接无法撤销或验证真实性。
                </p>
                <small>{risk}</small>
              </>
            )}
          </article>
        </div>
      )}
      {toast && <output>{toast}</output>}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
