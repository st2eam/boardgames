import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

// Run against the production export served by scripts/preview-static.mjs.
const output = process.argv[2] ?? "test-results/dune-table";
const baseURL = process.env.PREVIEW_URL ?? "http://127.0.0.1:3000";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const desktop = [[1920,1080], [1366,768], [1440,900], [2560,1440], [2560,1080]];
const frames = {
  ".dune-play": [0,0,1920,1080],
  ".dune-play > div:first-child": [0,0,1920,64],
  ".dune-seats": [0,64,268,790],
  ".arrakis-map": [268,64,1512,790],
  ".imperium-market": [1780,64,140,790],
  ".dune-dock": [0,854,1920,226],
};
const report = {};
const errors = [];
const resize = async (page,width,height) => {
  await page.setViewportSize({width,height});
  await page.waitForFunction(([w,h]) => {
    // Chrome can expose the new custom property on the root before the
    // transformed board and the native dialog have inherited it.
    const expected = Math.min(w/1920,h/1080);
    const board = document.querySelector(".dune-play");
    const dialog = document.querySelector("dialog[open] > :is(.inspection,.decision)");
    const applied = node => Number(getComputedStyle(node).getPropertyValue("--table-scale"));
    return innerWidth===w && innerHeight===h && Math.abs(applied(board)-expected)<0.0001 &&
      (!dialog || Math.abs(Number(getComputedStyle(dialog).zoom)-expected)<0.0001);
  },[width,height],{timeout:2000});
  // Flush the resize observer's style change before querying Chrome's bounds.
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
};
const targets = ".destination,.watch-post,.shield,.conflict-arena,.public-contracts,.influence,.hand button,.imperium-market button";
const rectangles = page => page.locator(targets).evaluateAll(nodes => nodes.map(node => {
  const {x,y,width,height} = node.getBoundingClientRect();
  return [x,y,width,height];
}));

// Map each outline's largest edge error to a continuous scale from teal to red.
// The first six outlines use the design sizes. Inner items use the measured
// 1920 frame as a reference to catch inconsistent scaling at other sizes.
async function measure(page, width, height, reference) {
  const scale = Math.min(width/1920,height/1080);
  const left = (width-1920*scale)/2, top = (height-1080*scale)/2;
  const actual = await rectangles(page);
  expect(actual.length).toBe(reference.length);
  const metrics = [];
  function record(name, [x,y,w,h], [ax,ay,aw,ah]) {
    const dx = ax-left-x*scale, dy = ay-top-y*scale;
    const delta = Math.max(...[dx,dy,dx+aw-w*scale,dy+ah-h*scale].map(Math.abs));
    metrics.push({ name,x:ax,y:ay,width:aw,height:ah,delta });
  }
  for (const [selector,spec] of Object.entries(frames)) {
    const box = await page.locator(selector).boundingBox();
    record(selector,spec,[box.x,box.y,box.width,box.height]);
  }
  actual.forEach((box,index) => record("element-"+index,reference[index],box));
  const key = width+"x"+height;
  const worst = metrics.reduce((a,b) => a.delta>b.delta ? a : b);
  console.log(key, metrics.length, "max edge drift",worst.delta.toFixed(3),worst.name);
  report[key] = {scale, left, top, metrics};
  const svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'">',
    '<rect width="100%" height="100%" fill="#10171d"/>',
    ...metrics.map(m => {
      const t = Math.min(m.delta/2,1);
      const color = 'rgb('+[50+205*t,210-150*t,190-150*t].map(Math.round).join(',')+')';
      return '<rect x="'+m.x+'" y="'+m.y+'" width="'+m.width+'" height="'+m.height+'" stroke="'+color+'" stroke-width="2" fill="'+color+'" fill-opacity=".1"><title>'+m.name+' '+m.delta.toFixed(3)+' px</title></rect>';
    }),
    '<text x="'+(left+20)+'" y="'+(top+38*scale)+'" font-family="sans-serif" font-size="'+22*scale+'" fill="white">Layout drift / '+key+' / teal 0 px — red 2 px / max '+worst.delta.toFixed(3)+' px</text></svg>'];
  await writeFile(join(output,key+"-drift.svg"), svg.join("\n"));
  expect(worst.delta, JSON.stringify(worst)).toBeLessThanOrEqual(2);
}

try {
  const page = await browser.newPage({ baseURL, viewport:{width:1920,height:1080}, reducedMotion:"reduce", serviceWorkers:"block" });
  page.setDefaultTimeout(15000);
  page.on("pageerror",e=>errors.push(e.message));
  page.on("response",r=>{if (r.status()>=400 && r.url().includes("/images/")) errors.push(new URL(r.url()).pathname);});
  await page.addInitScript(() => {
    const random = crypto.getRandomValues.bind(crypto);
    Object.defineProperty(crypto,"getRandomValues",{configurable:true,value:bytes =>
      bytes instanceof Uint8Array && bytes.length===8 ? bytes.fill(2) : random(bytes)});
  });
  const button = name => page.getByRole("button",{name,exact:true});
  const action = type => page.locator('[data-action="'+type+'"]');
  const confirm = page.getByTestId("confirm-choice");
  const escape = () => page.keyboard.press("Escape");
  const shot = async name => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter(img=>img.complete && img.naturalWidth).map(img=>img.decode()));
    });
    await page.screenshot({path:join(output,name+".png"),animations:"disabled"});
  };
  const modal = async (name,capture=true) => {
    const {width,height} = page.viewportSize();
    const box = await page.getByRole("dialog").evaluate(node=>node.getBoundingClientRect().toJSON());
    expect(Math.abs(box.width-720*Math.min(width/1920,height/1080)),name+" "+width+" "+height+" "+box.width).toBeLessThanOrEqual(2);
    expect(Math.abs(2*box.x+box.width-width)).toBeLessThanOrEqual(2);
    expect(Math.abs(2*box.y+box.height-height)).toBeLessThanOrEqual(2);
    if (capture) await shot(name);
  };
  const checkDialog = async name => {
    for (const [width,height] of desktop) {
      await resize(page,width,height);
      await modal(name,width===1920);
    }
    await resize(page,1920,1080);
  };
  await page.goto("/boardgames/zh/games/dune-imperium-uprising/play/");
  await page.locator('input[value="choam"]').check();
  await button("加 AI").click();
  await button("加 AI").click();
  await shot("lobby");
  await button("开始游戏").click();
  const leader = action("chooseLeader").filter({hasText:"杰西卡"}).first();
  await leader.focus();
  await expect(button("查看背面")).toBeVisible();
  await shot("leaders");
  for (const [width,height] of desktop) {
    await resize(page,width,height);
    const scale = Math.min(width/1920,height/1080);
    const box = await page.locator(".leader-preview").evaluate(node=>node.getBoundingClientRect().toJSON());
    console.log("Leader preview",width,box.x,box.width);
    expect(Math.abs(box.width-552*scale)).toBeLessThanOrEqual(2);
    expect(Math.abs(box.x-(width-1920*scale)/2-300*scale)).toBeLessThanOrEqual(2);
  }
  await resize(page,1920,1080);
  await button("查看背面").press("Enter");
  await expect(page.locator(".leader-preview h2")).toContainText("圣母");
  await shot("reverse");
  await leader.press("Enter");
  await checkDialog("leader-confirm");
  await confirm.click();
  await expect(action("reveal")).toBeEnabled({timeout:22000});
  await page.mouse.move(1,1);
  await expect(page.locator(".destination")).toHaveCount(22);
  await expect(page.locator(".watch-post")).toHaveCount(13);
  const reference = await rectangles(page);
  for (const [width,height] of [...desktop,[390,844],[844,390],[360,640]]) {
    await resize(page,width,height);
    const obstructed = await page.getByTestId("shield-wall").evaluate(button => {
      const ridge = button.getBoundingClientRect();
      return [...document.querySelectorAll(".destination,.watch-post")].filter(node => {
        const area = node.getBoundingClientRect();
        return area.left < ridge.right && area.right > ridge.left &&
          area.top < ridge.bottom && area.bottom > ridge.top;
      }).map(node => node.getAttribute("data-testid") ?? node.getAttribute("aria-label"));
    });
    expect(obstructed, "Shield Wall at "+width+"x"+height).toEqual([]);
    await shot(width+"x"+height);
    if (width>=1051) {
      await measure(page,width,height,reference);
      await button("设置").click();
      await modal(width+"x"+height+"-settings");
      await escape();
    } else {
      await button("放大").click();
      await expect(page.locator(".arrakis-map")).toHaveAttribute("data-zoom","true");
      await shot(width+"x"+height+"-zoom");
      await button("全图").click();
    }
  }
  await writeFile(join(output,"measurements.json"),JSON.stringify(report,null,2));
  await resize(page,1920,1080);
  await button("设置").press("Enter");
  await page.getByRole("checkbox",{name:"跳过棋桌动画"}).check();
  await escape();
  await expect(button("设置")).toBeFocused();
  await page.locator(".imperium-market button").first().hover();
  await expect(page.locator(".market-preview")).toBeVisible();
  await shot("market-hover");
  await button("牌列").click();
  await checkDialog("market");
  await escape();
  await page.locator(".watch-post").first().hover();
  await shot("spy");
  await page.locator(".watch-post").first().click();
  await expect(page.locator(".watch-post").first()).toHaveAttribute("aria-pressed","true");
  await page.locator(".watch-post").first().click();
  await page.getByTestId("shield-wall").click();
  await checkDialog("shield");
  await escape();
  const copies = page.getByTestId("dune-card-dagger");
  await expect(copies).toHaveCount(2);
  await copies.last().click();
  await expect(copies.first()).toHaveAttribute("aria-pressed","false");
  await expect(copies.last()).toHaveAttribute("aria-pressed","true");
  await shot("selection");
  await escape();
  const card = page.getByTestId("dune-card-seekAllies");
  await card.hover();
  await shot("card-preview");
  const place = page.getByTestId("dune-location-dutifulService");
  const initial = await place.boundingBox();
  await card.click();
  await expect(place).toHaveAttribute("data-open","true");
  expect(await place.boundingBox()).toEqual(initial);
  await escape();
  await card.dragTo(place);
  await expect(action("sendAgent").first()).toBeVisible();
  await checkDialog("dispatch");
  await escape();
  await action("reveal").click();
  await checkDialog("reveal");
  await escape();
  await place.click();
  await expect(page.getByRole("checkbox",{name:"选择结算顺序"})).toHaveCount(0);
  await action("sendAgent").first().click();
  await action("resolve").filter({hasText:"地点"}).click();
  await checkDialog("contract-offers");
  await action("contract").first().click();
  await checkDialog("contract-confirm");
  await expect(page.getByRole("dialog")).toContainText("完成奖励");
  await escape();
  await expect(action("contract").first()).toBeVisible();
  expect(errors).toEqual([]);
  console.log("Contract restored, hand selection, keyboard, drag and previews passed.");
} finally {
  await browser.close();
}
