export function download(url: string) {
  let a = document.createElement("a");
  a.href = url;
  a.download = "铺算.png";
  a.click();
}
export async function poster(lines: string[]) {
  await Promise.race([
    document.fonts.ready,
    new Promise((r) => setTimeout(r, 1500)),
  ]);
  let c = document.createElement("canvas"),
    g = c.getContext("2d")!,
    rows: [string, number, number][] = [];
  let y = 48;
  lines.forEach((line, i) => {
    let size = i < 2 ? 26 : line.startsWith("◆") ? 21 : 17;
    g.font = size + "px Microsoft YaHei";
    let t = "";
    for (let ch of line) {
      if (g.measureText(t + ch).width > 460) {
        rows.push([t, y, size]);
        y += size + 14;
        t = "";
      }
      t += ch;
    }
    rows.push([t, y, size]);
    y += size + 15;
  });
  let scale = y > 4000 ? 1 : 2;
  c.width = 540 * scale;
  c.height = (y + 24) * scale;
  g.scale(scale, scale);
  g.fillStyle = "white";
  g.fillRect(0, 0, 540, y + 24);
  for (let [t, h, z] of rows) {
    g.fillStyle = z > 18 ? "#174b3b" : "#263a31";
    g.font = (z > 18 ? "bold " : "") + z + "px Microsoft YaHei";
    g.fillText(t, 36, h);
  }
  let url = c.toDataURL();
  if (url.length < 100) throw Error();
  return url;
}
