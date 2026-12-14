// Uji sementara: buka aplikasi di Chrome headless lewat DevTools Protocol.
import { existsSync } from "node:fs";

const PORT = 9223;
const URL_APP = "http://localhost:5173/";
const PROFILE = ".tmp-chrome";


const sleep = ms => new Promise(r => setTimeout(r, ms));

async function version() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) return res.json();
    } catch {}
    await sleep(250);
  }
  throw new Error("DevTools tidak siap");
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.addEventListener("message", ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    } else if (msg.method) {
      listeners.forEach(fn => fn(msg));
    }
  });
  const send = (method, params = {}, sid) =>
    new Promise((resolve, reject) => {
      const mid = ++id;
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params, ...(sid ? { sessionId: sid } : {}) }));
    });
  const opened = new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", () => reject(new Error("ws error")), { once: true });
  });
  return { send, on: fn => listeners.push(fn), opened, close: () => ws.close() };
}

const errors = [];
const dialogs = [];

try {
  const step = label => console.error("[step] " + label);
  step("ambil versi");
  const info = await version();
  const cdp = connect(info.webSocketDebuggerUrl);
  await cdp.opened;
  step("ws terbuka");

  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  step("target " + targetId);
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  step("sesi " + sessionId);

  // Semua perintah sesi dikirim dengan sessionId.
  const session = (method, params = {}) => cdp.send(method, params, sessionId);
  const onSess = fn => cdp.on(msg => { if (msg.sessionId === sessionId) fn(msg); });

  onSess(msg => {
    if (msg.method === "Runtime.exceptionThrown") {
      errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
    }
    if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
      errors.push(msg.params.args.map(a => a.value ?? a.description ?? a.type).join(" "));
    }
    if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
      errors.push(msg.params.entry.text + " " + (msg.params.entry.url || ""));
    }
    if (msg.method === "Page.javascriptDialogOpening") {
      dialogs.push(msg.params.type + ": " + msg.params.message);
      session("Page.handleJavaScriptDialog", { accept: true }).catch(() => {});
    }
  });

  await session("Page.enable");
  await session("Runtime.enable");
  await session("Log.enable");
  step("domain aktif");

  await session("Page.navigate", { url: URL_APP });
  step("navigasi dikirim");

  const evaluate = async expression => {
    const res = await session("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    return res.result.value;
  };

  // Tunggu React selesai render.
  for (let i = 0; i < 80; i++) {
    const ready = await evaluate("Boolean(document.querySelector('nav') && document.querySelector('main, .wrap, .page, body')?.innerText.length > 50)");
    if (ready) break;
    await sleep(250);
  }
  await sleep(1500);

  const state = await evaluate(`(() => {
    const text = document.body.innerText;
    const buttons = [...document.querySelectorAll("button")].map(b => b.innerText.trim()).filter(Boolean);
    return {
      judul: document.title,
      adaNav: Boolean(document.querySelector("nav")),
      tombolNav: [...document.querySelectorAll("nav button")].map(b => b.innerText.trim()),
      menuTambah: buttons.filter(b => /Tambah/i.test(b)),
      barisTabel: document.querySelectorAll("table tbody tr").length,
      cuplikan: text.slice(0, 400),
      readOnly: document.body.classList.contains("read-only"),
      layoutTampak: getComputedStyle(document.body).display
    };
  })()`);

  console.log("STATE:", JSON.stringify(state, null, 2));
  console.log("DIALOG:", JSON.stringify(dialogs));
  console.log("ERRORS:", JSON.stringify([...new Set(errors)], null, 2));

  cdp.close();
} catch (err) {
  console.log("FATAL:", err.message);
  process.exitCode = 1;
}
