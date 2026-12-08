import { calc } from "./calculator.ts";
import { factors } from "./config.ts";
export const scenarios = (a: string[]) => factors.map((f) => calc(a, f));
