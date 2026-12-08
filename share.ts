import { calc, ok, type Plan } from "./calculator.ts";
import { publicIndices as ids } from "./config.ts";
export function encode(p: Plan,date=new Date().toISOString().slice(0,10)) {
  let r = calc(p.a);
  return btoa(
    Array.from(
      new TextEncoder().encode(
        JSON.stringify([
          1,
          p.name,
          p.city,
          date,
          ...ids.map((i) => +p.a[i]),
          r.other,
          r.V,
        ]),
      ),
      (x) => String.fromCharCode(x),
    ).join(""),
  )
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}
export function decode(s: string) {
  try {
    if (!/^[\w-]{1,1800}$/.test(s)) return;
    let data = JSON.parse(
      new TextDecoder("utf8", { fatal: true }).decode(
        Uint8Array.from(
          atob(s.replaceAll("-", "+").replaceAll("_", "/")),
          (x) => x.charCodeAt(0),
        ),
      ),
    );
    if (!Array.isArray(data)) return;
    let [v, name, city, date, ...nums] = data;
    if (
      v !== 1 ||
      typeof date != "string" ||
      !/^\d{4}-\d\d-\d\d$/.test(date) ||
      nums.length !== 14 ||
      !nums.every(Number.isFinite)
    )
      return;
    let a = Array(19).fill("0");
    [...ids, 5, 9].forEach((i, j) => (a[i] = String(nums[j])));
    let p = { name, city, date, a };
    if (ok(p, true)) return p;
  } catch {}
}
