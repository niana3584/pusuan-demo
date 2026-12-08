import D from "decimal.js";
import { unit, defaults } from "./config.ts";
D.set({ precision: 48 });
export type Plan = typeof defaults;
export function valid(x: string, i: number, external = false) {
  return (
    /^\d+(\.\d{1,2})?$/.test(x) &&
    +x <=
      (unit(i) == "%"
        ? external && i == 9
          ? 300
          : 100
        : external && i == 5
          ? 4e9
          : 1e9) &&
    (i != 2 || +x > 0) &&
    ((i != 0 && i != 3) || Number.isInteger(+x)) &&
    (i != 3 || (+x >= 1 && +x <= 31))
  );
}
export function ok(p: Plan, e = false) {
  return (
    [p.name, p.city].every(
      (s) =>
        typeof s == "string" &&
        s.trim() &&
        s.length <= 40 &&
        !/[<>\x00-\x1f]/.test(s),
    ) &&
    p.a.length === 19 &&
    p.a.every((x, i) => typeof x == "string" && valid(x, i, e)) &&
    p.a.slice(12).some(Number)
  );
}
export function calc(a: string[], f = [1, 1]) {
  const d = a.map((x) => new D(x)),
    sum = (i: number, j: number) => D.sum(...d.slice(i, j)),
    I = sum(12, 19),
    F = sum(4, 9),
    V = sum(9, 12),
    G = new D(100).minus(V).div(100),
    n = d[0].mul(f[0]),
    p = d[2].mul(f[1]),
    q = n.mul(d[1]).div(100),
    r = q.mul(p).mul(d[3]),
    c = r.mul(V).div(100),
    s = r.minus(c).minus(F),
    t = s.gt(0) ? I.div(s).ceil().toNumber() : null,
    b = F.eq(0)
      ? 0
      : G.gt(0)
        ? F.div(p.mul(G).mul(d[3])).ceil().toNumber()
        : null;
  return {
    shares: d.slice(12).map((x) => x.div(I).mul(100).toFixed(2)),
    gap: G.gt(0) && b !== null ? +q.minus(b) : null,
    I: +I,
    F: +F,
    V: +V,
    other: +F.minus(d[4]),
    n: +n,
    p: +p,
    q: +q,
    r: +r,
    c: +c,
    total: +F.add(c),
    s: +s,
    t,
    b,
    margin: r.eq(0) ? "—" : s.div(r).mul(100).toFixed(2) + "%",
    curve: Array.from({ length: 61 }, (_, m) => ({
      m,
      y: +s.mul(m).minus(I).div(10000),
    })),
  };
}
