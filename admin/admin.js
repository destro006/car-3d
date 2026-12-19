import { FLEET_VEHICLES } from "/js/fleetData.js";
import { readContent, sections } from "/js/siteContent.js";
import { editVehicle } from "./vehicles.js";

const $ = id => document.getElementById(id);
const frame = $("preview");
const clone = value => structuredClone(value);
const snapshot = value => JSON.stringify(value);
const storageKey = "proto.editor.draft.v1";
const history = [];
const future = [];
let saved;
let draft;
let editing = true;
let pending = false;
let finishText = null;
let ready = false;

async function request(path, body, method = "POST") {
  const file = body instanceof Blob;
  const response = await fetch("/api/" + path, {
    method, headers: {"Content-Type":file ? "image/webp" : "application/json"},
    body: file ? body : JSON.stringify(body), cache:"no-store"
  });
  const result = await response.json();
  if (!response.ok) {
    if (response.status === 401 && path !== "login") showLogin("Oturum süresi doldu. Taslağınıza devam etmek için giriş yapın.");
    throw new Error(result.error || "İşlem tamamlanamadı.");
  }
  return result;
}

async function uploadImage(file) {
  if (!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size > 20 * 1024 * 1024) {
    throw new Error("En fazla 20 MB boyutunda JPG, PNG veya WebP seçin.");
  }
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("Görsel açılamadı.");
  const canvas = document.createElement("canvas");
  const factor = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * factor));
  canvas.height = Math.max(1, Math.round(bitmap.height * factor));
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.9, 0.78, 0.6]) {
    const image = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", quality));
    if (image?.type === "image/webp" && image.size <= 2 * 1024 * 1024) {
      return (await request("upload", image)).url;
    }
  }
  throw new Error("Görseli küçültüp tekrar deneyin.");
}

function status(message, error = false) {
  $("state").classList.toggle("error", error);
  $("state").textContent = message;
}

function changed() {
  return draft && snapshot(draft) !== snapshot(saved);
}

function updateControls() {
  const dirty = changed();
  $("publish").disabled = pending || !dirty || !ready;
  $("undo").disabled = pending || !history.length;
  $("redo").disabled = pending || !future.length;
  $("editor").inert = pending;
  status(pending ? "Yayımlanıyor…" : dirty ? "Taslak · Yayımlanmadı" : "Yayındaki sürüm");
  if (ready) {
    try {
      if (dirty) sessionStorage.setItem(storageKey, snapshot(draft));
      else sessionStorage.removeItem(storageKey);
    } catch {
      if (dirty) status("Taslak bu sayfada açık. Kapatmadan önce yayımlayın.", true);
    }
  }
}

function refresh() {
  if (!ready) return;
  frame.contentWindow.protoPreview.displayContent(clone(draft));
  frame.contentDocument.documentElement.classList.toggle("design", editing);
  updateControls();
}

function change(edit, render = true) {
  const next = clone(draft);
  edit(next);
  if (snapshot(next) === snapshot(draft)) return;
  history.push(draft);
  if (history.length > 60) history.shift();
  future.length = 0;
  draft = next;
  if (render) refresh();
  else updateControls();
}

function travel(from, to) {
  finishText?.();
  if (!from.length) return;
  to.push(draft);
  draft = from.pop();
  refresh();
}
$("undo").onclick = () => travel(history, future);
$("redo").onclick = () => travel(future, history);

function editText(node) {
  if (node.isContentEditable) return;
  finishText?.();
  const key = node.dataset.edit;
  const initial = node.textContent.trim();
  node.setAttribute("contenteditable", "plaintext-only");
  node.setAttribute("spellcheck","true");
  const finish = (cancel = false) => {
    if (!node.isContentEditable) return;
    node.removeEventListener("blur", blur);
    node.removeEventListener("keydown", keydown);
    node.removeAttribute("contenteditable");
    node.removeAttribute("spellcheck");
    finishText = null;
    updateControls();
    const text = node.textContent.trim();
    const invalid = !text || /[<>]/.test(text) || text.length > 4000;
    node.textContent = cancel || invalid ? initial : text;
    if (cancel) return;
    if (invalid) {
      status("Metni boş bırakmayın. En fazla 4.000 karakter kullanın ve HTML eklemeyin.", true);
    } else if (text !== initial) {
      change(next => { next.texts[key] = text; }, false);
    }
  };
  function blur() { finish(); }
  function keydown(event) {
    event.stopPropagation();
    if (!event.isComposing && (event.key === "Enter" || event.key === "Escape")) {
      event.preventDefault();
      finish(event.key === "Escape");
    }
  }
  finishText = finish;
  node.addEventListener("input", () => { $("publish").disabled = false; }, {once:true});
  node.addEventListener("keydown", keydown);
  node.addEventListener("blur", blur);
  node.focus({preventScroll:true});
  const selection = frame.contentWindow.getSelection();
  selection.selectAllChildren(node);
  status("Yazın ve Enter’a basın. Esc ile vazgeçin.");
}

function vehicleEditor(id) {
  finishText?.();
  const vehicle = draft.vehicles.find(car => car.id === id) || FLEET_VEHICLES.find(car => car.id === id);
  editVehicle({
    vehicle: vehicle ? clone(vehicle) : null,
    isNew: !vehicle, isCustom: !!id?.startsWith("custom-"), uploadImage,
    onSave(item) {
      change(next => {
        const index = next.vehicles.findIndex(car => car.id === item.id);
        if (index < 0) next.vehicles.push(item);
        else next.vehicles[index] = item;
      });
      const doc = frame.contentDocument;
      doc.getElementById("filter-all").click();
      doc.querySelector(`[data-vehicle-id="${item.id}"]`)?.scrollIntoView({block:"center"});
    },
    onRemove() {
      change(next => { next.vehicles = next.vehicles.filter(car => car.id !== id); });
    }
  });
}

const dialog = $("block-dialog");
let block;
let localPreview;
function previewPhoto() {
  if (localPreview) URL.revokeObjectURL(localPreview);
  const file = $("block-file").files[0];
  localPreview = file && URL.createObjectURL(file);
  const image = localPreview || block.image;
  $("image-row").hidden = !image;
  if (image) $("block-image").src = image;
  else $("block-image").removeAttribute("src");
}
function blockEditor(section, existing) {
  finishText?.();
  block = existing ? clone(existing) : {id:crypto.randomUUID(),section,title:"",body:"",image:""};
  $("block-form").reset();
  $("block-section").value = block.section;
  $("block-heading").textContent = existing ? "İçeriği düzenle" : "İçerik ekle";
  $("block-title").value = block.title;
  $("block-body").value = block.body;
  $("delete-block").hidden = !existing;
  $("block-error").textContent = "";
  previewPhoto();
  dialog.showModal();
  $("block-title").focus();
}
$("block-file").onchange = previewPhoto;
$("clear-image").onclick = () => {
  block.image = "";
  $("block-file").value = "";
  previewPhoto();
};
dialog.onclose = () => { if (localPreview) URL.revokeObjectURL(localPreview); };
$("delete-block").onclick = () => {
  change(next => { next.blocks = next.blocks.filter(item => item.id !== block.id); });
  dialog.close();
};
function modalSubmit(id, save) {
  const form = $(id + "-form");
  const panel = $(id + "-dialog");
  panel.oncancel = event => { if (form.inert) event.preventDefault(); };
  form.onsubmit = async event => {
    event.preventDefault();
    if (form.inert) return;
    form.inert = true;
    const button = form.querySelector("button[type=submit]");
    const label = button.textContent;
    button.textContent = "Kaydediliyor…";
    try {
      await save();
      panel.close();
    } catch (error) {
      $(id + "-error").textContent = error.message;
    } finally {
      form.inert = false;
      button.textContent = label;
    }
  };
}
modalSubmit("block", async () => {
  block.title = $("block-title").value.trim();
  block.body = $("block-body").value.trim();
  block.section = $("block-section").value;
  if (/[<>]/.test(block.title + block.body)) throw new Error("Düz metin girin. HTML etiketleri desteklenmiyor.");
  const file = $("block-file").files[0];
  if (file) block.image = await uploadImage(file);
  if (!block.image && !block.title && !block.body) throw new Error("Başlık, metin veya görsel ekleyin.");
  change(next => {
    const index = next.blocks.findIndex(item => item.id === block.id);
    if (index < 0) next.blocks.push(clone(block));
    else next.blocks[index] = clone(block);
  });
  frame.contentDocument.querySelector(`[data-block="${block.id}"]`)?.scrollIntoView({block:"center"});
});
let imageKey;
function imageEditor(key) {
  imageKey = key;
  $("image-form").reset();
  $("image-error").textContent = "";
  $("reset-image").disabled = !draft.images[key];
  $("image-dialog").showModal();
}
modalSubmit("image", async () => {
  const url = await uploadImage($("image-file").files[0]);
  change(next => { next.images[imageKey] = url; });
});
$("reset-image").onclick = () => {
  change(next => { delete next.images[imageKey]; });
  $("image-dialog").close();
};
document.querySelectorAll(".dismiss").forEach(button => {
  button.onclick = () => button.closest("dialog").close();
});

function attachEditor() {
  const doc = frame.contentDocument;
  if (!doc || !frame.contentWindow.protoPreview || doc.documentElement.dataset.installed) return;
  doc.documentElement.dataset.installed = "true";
  const css = doc.createElement("link");
  css.rel = "stylesheet";
  css.href = "/admin/canvas.css";
  doc.head.append(css);
  function tool(label, className, action) {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.onclick = action;
    return button;
  }
  for (const area of doc.querySelectorAll("[data-area]")) {
    const slot = doc.createElement("div");
    slot.className = "editor-insert";
    const button = tool("+ İçerik ekle", "", () => blockEditor(area.dataset.area));
    button.dataset.add = area.dataset.area;
    button.title = sections[area.dataset.area] + " altına ekle";
    slot.append(button);
    area.after(slot);
  }
  doc.getElementById("fleet-grid").before(tool("+ Araç ekle", "editor-new-car", () => vehicleEditor()));
  doc.querySelector(".atlas-visual").append(tool("Fotoğrafı değiştir", "editor-image",
    () => imageEditor(doc.querySelector(".atlas-visual img").dataset.image)));
  doc.addEventListener("click", event => {
    if (!editing || !event.isTrusted) return;
    const el = event.target;
    const text = el.closest("[data-edit]");
    const card = el.closest(".fleet-card:not(.fleet-card--studio)");
    const item = el.closest("[data-block]");
    const photo = el.closest("[data-image]");
    if (!text && !card && !item && !photo) return;
    event.preventDefault();
    event.stopPropagation();
    if (text) editText(text);
    else if (card) vehicleEditor(card.dataset.vehicleId);
    else if (item) blockEditor(null, draft.blocks.find(block => block.id === item.dataset.block));
    else imageEditor(photo.dataset.image);
  }, true);
  ready = true;
  refresh();
}

frame.addEventListener("load", () => {
  if (frame.contentWindow.protoPreview) attachEditor();
  else frame.contentWindow.addEventListener("proto-ready", attachEditor, {once:true});
});

for (const [key, label] of Object.entries(sections)) {
  $("jump").add(new Option(label, key));
  $("block-section").add(new Option(label, key));
}
$("jump").onchange = () => {
  const key = $("jump").value;
  if (key) frame.contentDocument.getElementById(key)?.scrollIntoView({block:"start",behavior:"instant"});
  $("jump").value = "";
};
$("add").onclick = () => {
  const doc = frame.contentDocument;
  const current = Object.keys(sections).filter(key =>
    doc.getElementById(key).getBoundingClientRect().top <= frame.clientHeight / 2).pop();
  blockEditor(current || "hero");
};
$("add-car").onclick = () => vehicleEditor();
$("device").onclick = () => {
  const mobile = frame.parentElement.classList.toggle("mobile");
  $("device").setAttribute("aria-pressed", String(mobile));
  $("device").textContent = mobile ? "Masaüstü" : "Mobil";
};
function showMode() {
  $("preview-toggle").setAttribute("aria-pressed", String(!editing));
  $("preview-toggle").textContent = editing ? "Önizle" : "Düzenle";
  $("hint").textContent = editing
    ? "Metne veya araç kartına tıklayın. Yeni içerik için + işaretini kullanın."
    : "Önizleme açık. Bağlantıları ve formları ziyaretçiler gibi deneyebilirsiniz.";
}
$("preview-toggle").onclick = () => {
  finishText?.();
  editing = !editing;
  showMode();
  refresh();
};
$("publish").onclick = async () => {
  finishText?.();
  if (!changed() || pending) return;
  pending = true;
  updateControls();
  let message;
  try {
    const revision = await request("content", draft, "PUT");
    saved = clone(revision);
    draft = clone(revision);
    history.length = 0;
    future.length = 0;
    refresh();
  } catch (error) {
    message = error.message;
  } finally {
    pending = false;
    updateControls();
    status(message || "Değişiklikler yayımlandı.", !!message);
  }
};

function showLogin(message = "") {
  $("editor").hidden = true;
  $("login").hidden = false;
  $("login-error").textContent = message;
  $("password").focus();
}

async function start() {
  saved = await readContent();
  draft = clone(saved);
  history.length = 0;
  future.length = 0;
  try {
    const previous = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    if (previous && previous.revision === saved.revision) {
      history.push(clone(saved));
      draft = previous;
    }
  } catch {
    draft = clone(saved);
  }
  $("login").hidden = true;
  $("editor").hidden = false;
  ready = false;
  editing = true;
  finishText = null;
  showMode();
  updateControls();
  status("Önizleme yükleniyor…");
  frame.src = "/?editor=1";
}

$("login-form").onsubmit = async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector("button");
  button.disabled = true;
  $("login-error").textContent = "";
  try {
    await request("login", {password:$("password").value.trim()});
    $("password").value = "";
    await start();
  } catch (error) {
    showLogin(error.message);
  } finally {
    button.disabled = false;
  }
};
$("logout").onclick = async () => {
  finishText?.();
  if (changed() && !confirm("Yayımlanmamış taslağı silip çıkmak istiyor musunuz?")) return;
  try {
    await request("logout",{});
    draft = saved = null;
    try { sessionStorage.removeItem(storageKey); } catch { /* Private storage may be disabled. */ }
    location.replace("/admin");
  } catch (error) {
    status(error.message, true);
  }
};
window.addEventListener("beforeunload", event => {
  if (changed()) {
    event.preventDefault();
    event.returnValue = true;
  }
});
try {
  const response = await fetch("/api/session", {cache:"no-store"});
  if ((await response.json()).authenticated) await start();
  else showLogin();
} catch {
  showLogin("Bağlantı kurulamadı. Lütfen yeniden deneyin.");
}
