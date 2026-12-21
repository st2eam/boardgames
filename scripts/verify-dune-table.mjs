import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

// Run against the production export served by scripts/preview-static.mjs.
const output = process.argv[2] ?? "test-results/dune-table";
const baseURL = process.env.PREVIEW_URL ?? "http://127.0.0.1:3000";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const desktop = [[1920,1080],[2560,1440],[5120,2386],[4669,2176],[2560,1080],[1366,768],[1440,900]];
const phones = [[390,844],[844,390],[360,640]];
const frames = {
  ".dune-play": [0,0,1920,1080],
  ".dune-seats": [0,56,260,520],
  ".arrakis-map": [260,56,1300,800],
  ".imperium-market": [1560,56,360,520],
  ".dune-public-panel-desktop": [1560,576,360,280],
  ".dune-dock": [0,856,1920,224],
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
const targets = ".destination,.watch-post,.shield,.conflict-arena,.dune-public-panel-desktop .public-contracts,.influence,.hand button,.imperium-market button";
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
  const containment = await page.evaluate(() => {
    const parentFits = (selector) => {
      const parent = document.querySelector(selector);
      if (!parent) return false;
      const box = parent.getBoundingClientRect();
      const children = parent.querySelectorAll(selector === ".imperium-market"
        ? "button"
        : ".public-contracts > button, .expansion-supply-card, .expansion-supply-empty");
      return [...children].every(node => {
        const child = node.getBoundingClientRect();
        return child.left >= box.left - 1 && child.top >= box.top - 1 &&
          child.right <= box.right + 1 && child.bottom <= box.bottom + 1;
      }) && parent.scrollWidth <= parent.clientWidth + 1 && parent.scrollHeight <= parent.clientHeight + 1;
    };
    return { panel: parentFits(".dune-public-panel-desktop"), market: parentFits(".imperium-market") };
  });
  expect(containment).toEqual({ panel: true, market: true });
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

// Intentional modal backgrounds and decorative crops are not action targets.
// Inspect the active layer including the non-modal order strip in the dock.
const audits = [];
async function audit(page,state) {
  const row = await page.evaluate(state=>{
    const dialog = document.querySelector("dialog[open]");
    const root = dialog ?? document.querySelector(".dune-play");
    const errors = [];
    const name = node=>node.getAttribute("data-testid") || node.className || node.innerText.slice(0,18);
    const box = n=>n.getBoundingClientRect();
    const visible = n=>box(n).width>0 && box(n).height>0 && getComputedStyle(n).visibility==="visible";
    const nodes = selector=>[...root.querySelectorAll(selector)].filter(visible);
    const buttons=nodes("button,select,input");
    for (const node of buttons) {
      const {left,top,right,bottom} = box(node);
      if (left < -1 || top < -1 || right>innerWidth+1 || bottom>innerHeight+1) errors.push(["outside",name(node)]);
      const hit=document.elementFromPoint((left+right)/2,(top+bottom)/2);
      if (!node.contains(hit)) errors.push(["obstructed",name(node),hit && name(hit)]);
      for(let parent=node.parentElement;parent && parent!==root;parent=parent.parentElement) {
        const style=getComputedStyle(parent), bounds=box(parent);
        if (style.display==="contents") continue;
        if ((style.overflowY!=="visible" && (top<bounds.top-1 || bottom>bounds.bottom+1)) ||
            (style.overflowX!=="visible" && (left<bounds.left-1 || right>bounds.right+1))) {
          errors.push(["clipped",name(node),name(parent)]);
          break;
        }
      }
    }
    const texts=nodes(".destination>b,.seat-id,.seat-leader,.leader-roster-summary,.rank-row,.turn-prompt,.offer-name,.event-options,.dune-contract-face>span,.hand .face-title,.hand .face-reveal,.hand .face-action,.public-contracts,.expansion-supply-body,.dock-actions,.recent-events,.market-offers");
    for (const text of texts) {
      if (text.scrollWidth>text.clientWidth+1 || text.scrollHeight>text.clientHeight+1)
        errors.push(["overflow",name(text),text.innerText.slice(0,20),text.scrollWidth-text.clientWidth,text.scrollHeight-text.clientHeight]);
    }
    for(const selector of [".destination,.watch-post,.shield,.conflict-arena,.influence",
      ".table-tool,.turn-prompt,.turn-owner",".seat-id>span:not(.sr-only)",".dune-seats button",
      ".market-preview,.hover-card,.recent-events,.dune-seats,.arrakis-map,.dune-public-panel-desktop,.imperium-market,.dune-dock",
      ".hand button,.event-bar,.dock-actions,.personal-tray,.forecast,.intrigue-rack,.spent-hand"]) {
      const items=nodes(selector);
      items.forEach((n,i)=>items.slice(i+1).forEach(m=>{
        const a=box(n),b=box(m);
        if (Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)
          errors.push(["overlap",name(n),name(m)]);
      }));
    }
    return {state,width:innerWidth,height:innerHeight,buttons:buttons.length,texts:texts.length,errors};
  },state);
  if (row.errors.length) console.log("Audit",state,row.width,JSON.stringify(row.errors.slice(0,4)));
  audits.push(row);
}

// Run each combination in an isolated context. This also guards against
// conditional rendering of the mobile supply being mistaken for a desktop rail.
async function matrix(seats,modules,locale="zh") {
  const zh=locale==="zh";
  const page=await browser.newPage({baseURL,viewport:{width:1920,height:1080},serviceWorkers:"block"});
  const key=[locale,seats,...modules].join("-");
  try {
    await page.addInitScript(()=>{
      const random=crypto.getRandomValues.bind(crypto);
      Object.defineProperty(crypto,"getRandomValues",{configurable:true,value:bytes=>
        bytes instanceof Uint8Array && bytes.length===8 ? bytes.fill(2) : random(bytes)});
      localStorage.setItem("dune.table.preferences.v2",JSON.stringify({speed:"off",size:"large"}));
    });
    await page.goto("/boardgames/"+locale+"/games/dune-imperium-uprising/play/");
    for (const expansion of modules) await page.locator('input[value="'+expansion+'"]').check();
    for (let i=1;i<seats;i++) await page.getByRole("button",{name:zh?"加 AI":"Add AI",exact:true}).click();
    await page.getByRole("button",{name:zh?"开始游戏":/Start/i}).first().click();
    const leader=page.locator('[data-action="chooseLeader"]').filter({hasText:/杰西卡|Jessica/}).first();
    await expect(leader).toBeEnabled({timeout:20000});
    await audit(page,key+"-leaders");
    await leader.click();
    await page.getByTestId("confirm-choice").click();
    await expect(page.locator('[data-action="reveal"]')).toBeEnabled({timeout:30000});
    await page.mouse.move(1,1);
    await expect(page.locator(".dune-seats button")).toHaveCount(seats);
    await expect(page.locator(".rank-row:not(.rank-heading)")).toHaveCount(seats);
    await expect(page.getByTestId("dune-public-panel")).toHaveCount(Number(!!modules.length));
    await expect(page.getByTestId("dune-public-panel-mobile")).toBeHidden();
    await expect(page.locator(".dune-public-panel-desktop [data-expansion-section=technology]")).toHaveCount(Number(modules.includes("technology")));
    await expect(page.locator(".dune-public-panel-desktop [data-expansion-section=bloodlines]")).toHaveCount(Number(modules.includes("bloodlines")));
    await expect(page.locator(".dune-public-panel-desktop .public-contracts")).toHaveCount(Number(modules.includes("choam")));
    for (const [width,height] of desktop.slice(0,4)) {
      await resize(page,width,height);
      await audit(page,key);
      if (width===1920) await page.screenshot({path:join(output,key+".png")});
    }
    if (seats===3 && modules.length===1 && modules[0]==="choam") {
      await resize(page,1920,1080);
      await page.getByTestId("dune-card-duneTheDesertPlanet").first().click();
      await page.getByTestId("dune-location-haggaBasin").click();
      const bar=page.getByTestId("dune-event-bar");
      await bar.locator('[data-action="sendAgent"]').first().click();
      await bar.locator('[data-action="resolve"]').filter({hasText:"地点"}).click();
      await page.getByTestId("dune-battle").press("Enter");
      await page.getByRole("button",{name:"全派"}).click();
      for (const [width,height] of desktop.slice(0,4)) {
        await resize(page,width,height);
        await audit(page,"deployment");
        if (width===1920) await page.screenshot({path:join(output,"deployment.png")});
      }
      await page.locator('[data-action="deploy"]').click();
      await expect(page.locator(".deployment")).toHaveCount(0);
    }
    if (modules.length===3) {
      await resize(page,1920,1080);
      await page.locator('[data-action="reveal"]').click();
      await page.getByTestId("confirm-choice").click();
      const offer=page.getByTestId("dune-market").locator('[data-action="buyCard"]').first();
      await offer.hover();
      await expect(page.locator(".reveal-preview")).toBeVisible();
      await audit(page,key+"-buy-hover");
      await offer.click();
      await expect(page.getByTestId("confirm-choice")).toBeEnabled();
      for (const [width,height] of desktop.slice(0,4)) {
        await resize(page,width,height);
        await audit(page,key+"-buy");
        if (width===1920) await page.screenshot({path:join(output,key+"-buy.png")});
      }
    }
  } finally {await page.close();}
}
async function expansionMatrix(){
  for (const modules of [[],["choam"],["bloodlines"],["choam","bloodlines"],["bloodlines","technology"],["choam","bloodlines","technology"]]) {
    await Promise.all([matrix(3,modules),matrix(4,modules)]);
    console.log("3 and 4 seats",modules.join("+")||"base");
  }
  await matrix(4,["choam","bloodlines","technology"],"en");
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
    await audit(page,name);
    const box = await page.getByRole("dialog").evaluate(node=>node.getBoundingClientRect().toJSON());
    if (name==="dispatch") {
      expect(box.y).toBeGreaterThanOrEqual((await page.locator(".dune-dock").boundingBox()).y-1);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x+box.width).toBeLessThanOrEqual(width+1);
      expect(box.y+box.height).toBeLessThanOrEqual(height+1);
      if (capture) await shot(name);
      return;
    }
    const logicalWidth = name.startsWith("contract-") ? 864 : name==="player" ? 1080 : 720;
    expect(Math.abs(box.width-logicalWidth*Math.min(width/1920,height/1080)),name+" "+width+" "+height+" "+box.width).toBeLessThanOrEqual(2);
    expect(Math.abs(2*box.x+box.width-width)).toBeLessThanOrEqual(2);
    expect(box.y).toBeGreaterThanOrEqual(-1);
    expect(box.y+box.height).toBeLessThanOrEqual(height+1);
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
  await page.locator('input[value="bloodlines"]').check();
  await page.locator('input[value="technology"]').check();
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
    await audit(page,"leaders");
    const scale = Math.min(width/1920,height/1080);
    const box = await page.locator(".leader-preview").evaluate(node=>node.getBoundingClientRect().toJSON());
    console.log("Leader preview",width,box.x,box.width);
    const contentWidth = await page.locator(".leader-draft").evaluate(node=>{
      const style=getComputedStyle(node);
      return node.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
    });
    expect(Math.abs(box.width-Math.min(440,contentWidth*.27)*scale)).toBeLessThanOrEqual(2);
    const logicalLeft = (box.x-(width-1920*scale)/2)/scale;
    const logicalRight = logicalLeft + box.width/scale;
    expect(logicalLeft).toBeGreaterThanOrEqual(0);
    expect(logicalRight).toBeLessThanOrEqual(1920);
  }
  await resize(page,1920,1080);
  await leader.evaluate(node => node.blur());
  await leader.focus();
  await expect(button("查看背面")).toBeVisible();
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
  for (const [width,height] of [...desktop,...phones]) {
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
    await expect(page.locator(".dune-public-panel-mobile")).toBeVisible({visible:width<1051});
    await expect(page.locator(".dune-public-panel-desktop")).toBeVisible({visible:width>=1051});
    await shot(width+"x"+height);
    if (width>=1051) {
      await audit(page,"board");
      await measure(page,width,height,reference);
      await button("设置").click();
      await modal(width+"x"+height+"-settings");
      await escape();
      await page.waitForFunction(() => {
        const destination = document.querySelector(".destination");
        return destination && destination.getBoundingClientRect().width > 0;
      }, { timeout: 2000 });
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
  for (const size of ["large","compact","normal"]) {
    await button("设置").click();
    await page.getByLabel("界面缩放").selectOption(size);
    await escape();
    await expect(page.getByTestId("dune-table")).toHaveAttribute("data-size",size);
    await audit(page,size);
  }
  await button("设置").click();
  await page.getByLabel("堆叠重复手牌").check();
  await button("收起棋桌").click();
  await expect(page.getByTestId("dune-table")).toHaveAttribute("data-expanded","false");
  await audit(page,"embedded");
  await button("设置").click();
  await button("展开棋桌").click();
  await expect(page.getByTestId("dune-card-dagger")).toHaveCount(1);
  await page.getByTestId("dune-card-dagger").press("Enter");
  await expect(page.getByTestId("dune-card-dagger")).toHaveCount(2);
  await button("全屏").click();
  await expect(button("退出全屏")).toBeVisible();
  await audit(page,"fullscreen");
  await button("设置").click();
  await page.getByLabel("堆叠重复手牌").uncheck();
  await page.getByLabel("游戏音效").check();
  await page.getByLabel("游戏音效").uncheck();
  await page.getByLabel("动效速度").selectOption("quick");
  await escape();
  await button("退出全屏").click();
  await expect(button("全屏")).toBeVisible();
  await expect(page.getByTestId("dune-table")).toHaveAttribute("data-speed","quick");
  await resize(page,1920,1080);
  const desert=page.getByTestId("dune-card-duneTheDesertPlanet");
  await desert.press("Enter");
  const hagga=page.getByTestId("dune-location-haggaBasin");
  await hagga.focus();
  await expect(hagga).toHaveAttribute("data-open","true");
  await expect(page.getByTestId("action-preview").locator("[data-resource=water]")).toHaveAttribute("data-value","-1");
  await expect(page.getByTestId("action-preview").locator("[data-resource=spice]")).toHaveAttribute("data-value","2");
  await page.getByTestId("dune-location-deepDesert").hover();
  await expect(page.getByTestId("action-preview")).toContainText("还差 2 水");
  await shot("shortage");
  await escape();
  await page.locator(".imperium-market [data-slot]").first().hover();
  await expect(page.locator(".market-preview")).toBeVisible();
  await audit(page,"market-hover");
  await shot("market-hover");
  await page.locator(".toggle-market").click();
  await expect(page.locator(".imperium-market [data-slot]")).toHaveCount(0);
  await expect(page.getByTestId("dune-public-panel")).toBeVisible();
  await page.locator(".toggle-market").click();
  await page.locator(".dune-seats [data-self=true]").click();
  await checkDialog("player");
  await escape();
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
  await audit(page,"card-preview");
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
  await expect(page.locator(".hand [aria-pressed=true]")).toHaveCount(1);
  await escape();
  await expect(action("reveal")).toBeEnabled();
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
  await action("contract").first().click();
  await confirm.click();
  await expect(page.getByTestId("dune-contracts")).toHaveCount(0);
  await expansionMatrix();
  expect(audits.flatMap(row=>row.errors).slice(0,10)).toEqual([]);
  expect(errors).toEqual([]);
  console.log("Contract restored, hand selection, keyboard, drag and previews passed.");
} finally {
  await writeFile(join(output,"visibility.json"),JSON.stringify(audits,null,2));
  await browser.close();
}
