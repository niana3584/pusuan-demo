import { preview } from "vite";
let server = await preview({
  preview: { host: "127.0.0.1", port: 4186, strictPort: true },
});
import { chromium } from "playwright";
import assert from "node:assert/strict";
let b = await chromium.launch({ channel: "msedge" });
try {
  let p = await b.newPage();
  p.setDefaultTimeout(5000);
  let watch = (p) => p.on("pageerror", console.error);
  watch(p);
  let click = (t) => p.getByText(t, { exact: true }).first().click(),
    check = async () => {
      for (let [width, height] of [
        [1440, 900],
        [1366, 768],
        [1024, 768],
        [768, 1024],
        [390, 844],
        [375, 812],
        [320, 568],
      ]) {
        await p.setViewportSize({ width, height });
        await p.waitForTimeout(120);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          String(width),
        );
      }
    };
  await p.goto("http://127.0.0.1:4186");
  await p.waitForSelector("#i4");
  await check();
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (s) => (window.summary = s) },
    }),
  );
  await p.reload();
  await p.waitForSelector(".ribbon");
  await p.waitForTimeout(350);
  await p.screenshot({ path: "desktop.png" });
  await p.selectOption("select", "12");
  assert((await p.locator(".forecast").innerText()).includes("超出"));
  await p.selectOption("select", "0");
  await click("情景对比");
  await p.waitForSelector(".ledger table");
  await click("收支明细");
  await p.locator(".ledger summary").first().click();
  await p.setViewportSize({ width: 390, height: 844 });
  await click("查看结果");
  await p.waitForSelector(".forecast");
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await click("调整参数");
  await p.setViewportSize({ width: 1440, height: 900 });
  async function verify(amount, raw, months) {
    assert((await p.locator(".metrics").innerText()).includes(amount));
    await click("分享方案");
    let dialog = await p.locator("[role=dialog]").innerText();
    assert(dialog.includes(amount) && dialog.includes(months), dialog);
    await click("复制文字摘要");
    assert((await p.evaluate(() => window.summary)).includes(raw));
    let report = await b.newPage({ viewport: { width: 390, height: 844 } });
    await report.goto(await p.getAttribute("a", "href"));
    assert((await report.locator(".metrics").innerText()).includes(amount));
    await report.close();
    await click("关闭");
  }
  await verify("2.40", "24,000", "15");
  await p.fill("#i4", "14000");
  await verify("2.00", "20,000", "18");
  await click("投资概算");
  await p.fill("#i12", "200000");
  await check();
  await p.setViewportSize({ width: 1440, height: 900 });
  await click("情景回本");
  assert.equal(await p.inputValue("#i4"), "14000");
  await p.fill("#i0", "20");
  await check();
  await p.setViewportSize({ width: 1440, height: 900 });
  await click("投资概算");
  assert.equal(await p.inputValue("#i12"), "200000");
  await p.fill("#i12", "140000");
  await click("经营测算");
  await p.fill("#i4", "10000");
  await verify("-0.84", "-8,400", "无法回收");
  await p.fill("#i0", "50");
  await click("其他固定支出");
  await p.fill("#i8", "21700");
  await verify("0.23", "2,300", "157");
  await p.fill("#i8", "0");
  for (let t of ["放弃修改", "采用并退出"]) {
    await click("演示模式");
    await click("现场调整参数");
    await p.fill("#i4", "14000");
    await click("退出演示");
    await click(t);
    assert.equal(
      await p.inputValue("#i4"),
      t.startsWith("放") ? "10000" : "14000",
    );
  }
  await p.fill("#i4", "10000");
  await click("分享方案");
  await p.waitForSelector(".qr");
  let url = await p.getAttribute("a", "href");
  await click("导出测算长图");
  await p.waitForSelector("[role=dialog] img");
  await click("关闭");
  await p.fill("#i4", "16000");
  p = await b.newPage();
  watch(p);
  await p.goto(url);
  await p.waitForSelector(".metrics");
  await check();
  await click("我要自己算");
  assert.equal(await p.inputValue("#i4"), "10000");
  await p.fill("#i4", "14000");
  await check();
  await p.reload();
  assert.equal(await p.inputValue("#i4"), "14000");
  await click("导出测算长图");
  await p.waitForSelector("[role=dialog] img");
  await click("关闭");
  await click("返回原报告");
  await p.waitForSelector("text=2.40");
  await p.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error();
      },
    }),
  );
  await p.goto("http://127.0.0.1:4186/");
  await p.reload();
  await p.waitForSelector("#i4");
  console.log("browser OK");
} finally {
  await b.close();
  server.httpServer.close();
}
