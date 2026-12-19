const listFields = [
  { key: "pills", label: "Kart etiketleri", max: 20, fields: [["Etiket", 150]] },
  { key: "metrics", label: "Teknik bilgiler", max: 30, fields: [["Başlık", 150], ["Değer", 500]] },
  { key: "features", label: "Donanım ve teslimat", max: 40, fields: [["Özellik", 500]] }
];

function button(text, className) {
  const element = document.createElement("button");
  element.type = "button";
  element.className = className;
  element.textContent = text;
  return element;
}

function addList(parent, { key, label, max, fields }, entries) {
  const group = document.createElement("section");
  group.className = "ve-list";
  const header = document.createElement("div");
  header.className = "ve-row";
  const title = document.createElement("h3");
  const add = button("+ Ekle", "ve-small");
  add.setAttribute("aria-label", `${label} bölümüne satır ekle`);
  header.append(title, add);
  const rows = document.createElement("div");
  rows.className = "ve-rows";
  group.append(header, rows);
  parent.append(group);

  function updateCount() {
    const count = rows.childElementCount;
    title.textContent = `${label} (${count}/${max})`;
    add.disabled = count >= max;
  }

  function addRow(item, focus) {
    const row = document.createElement("div");
    row.className = "ve-item";
    if (key === "metrics") row.classList.add("ve-metric");
    const values = key === "metrics" ? [item?.label, item?.value] : [item];
    fields.forEach(([name, limit], index) => {
      const field = document.createElement("input");
      field.type = "text";
      field.value = values[index] ?? "";
      field.maxLength = limit;
      field.required = true;
      field.placeholder = name;
      field.setAttribute("aria-label", name);
      row.append(field);
    });
    const remove = button("×", "ve-icon");
    remove.setAttribute("aria-label", `${label} satırını kaldır`);
    remove.addEventListener("click", () => {
      const next = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      updateCount();
      (next?.querySelector("input") || add).focus();
    });
    row.append(remove);
    rows.append(row);
    updateCount();
    if (focus) row.firstElementChild.focus();
  }

  add.addEventListener("click", () => addRow(null, true));
  entries.forEach((item) => addRow(item, false));
  updateCount();
  return () => [...rows.children].map((row) => {
    const [first, second] = [...row.querySelectorAll("input")].map((input) => input.value.trim());
    return key === "metrics" ? { label: first, value: second } : first;
  });
}

function validateText(input) {
  const value = input.value.trim();
  if (input.required && !value) input.setCustomValidity("Lütfen bu alanı doldurun.");
  else if (/[<>]/.test(value)) input.setCustomValidity("Açılı ayraçları metinden çıkarın.");
  else input.setCustomValidity("");
}

export function editVehicle({ vehicle, isNew, isCustom, uploadImage, onSave, onRemove }) {
  const id = isNew ? `custom-${crypto.randomUUID()}` : vehicle.id;
  const dialog = document.createElement("dialog");
  dialog.className = "vehicle-editor";
  dialog.setAttribute("aria-labelledby", "ve-title");
  // Dynamic values are assigned to DOM properties, never interpolated as markup.
  dialog.innerHTML = `
    <form autocomplete="off">
      <div class="ve-header ve-row">
        <h2 id="ve-title"></h2>
        <button type="button" class="ve-icon" aria-label="Pencereyi kapat">×</button>
      </div>
      <div class="ve-content">
        <div class="ve-intro">
          <div class="ve-photo">
            <div class="ve-preview"><img alt="Araç fotoğrafı önizlemesi" hidden></div>
            <label><span class="ve-photo-label">Araç fotoğrafı</span>
              <span class="ve-file">
                <span aria-hidden="true">Fotoğraf seç</span>
                <span class="ve-file-name" aria-hidden="true"></span>
                <input type="file" name="image" accept="image/jpeg,image/png,image/webp" />
              </span>
            </label>
            <small>JPG, PNG veya WebP · Yatay fotoğraf önerilir.</small>
          </div>
          <div class="ve-fields">
            <label>Marka ve model *
              <input type="text" name="name" maxlength="150" required autofocus />
            </label>
            <div class="ve-pair">
              <label>Sınıf *
                <select name="category" required>
                  <option value="executive">Executive &amp; GT</option>
                  <option value="suv">SUV &amp; 4×4</option>
                  <option value="vip">VIP 7 kişilik</option>
                  <option value="compact">Compact &amp; şehir</option>
                </select>
              </label>
              <label>Günlük ücret (₺) *
                <input type="number" name="dailyRate" min="1" max="9999999" step="1" inputmode="numeric" required />
              </label>
            </div>
            <label>Alt başlık
              <input type="text" name="subtitle" maxlength="250" />
            </label>
            <label>Rota etiketi
              <input type="text" name="routeTag" maxlength="250" />
            </label>
          </div>
        </div>
        <label>Açıklama
          <textarea name="summary" rows="3" maxlength="4000"></textarea>
        </label>
        <div class="ve-lists"></div>
      </div>
      <div class="ve-footer">
        <div role="alert" class="ve-error" hidden></div>
        <div class="ve-actions">
          <button type="button" class="ve-cancel">İptal</button>
          <button type="submit" class="ve-save">Kaydet</button>
        </div>
      </div>
    </form>
  `;
  const form = dialog.querySelector("form");
  const fields = form.elements;
  const error = form.querySelector(".ve-error");
  const save = form.querySelector(".ve-save");
  const photo = fields.namedItem("image");
  const preview = form.querySelector(".ve-preview img");
  const lists = form.querySelector(".ve-lists");
  const getRows = {};
  let image = /^(?:assets\/|\/media\/)[\w-]+\.webp$/i.test(vehicle?.image) ? vehicle.image : "";
  let previewUrl = "";
  let pending = false;
  let uploadedFile = null;

  form.querySelector("h2").textContent = isNew ? "Yeni araç" : "Aracı düzenle";
  if (vehicle) {
    for (const name of ["name", "category", "dailyRate", "subtitle", "routeTag", "summary"]) {
      fields.namedItem(name).value = vehicle[name] ?? "";
    }
  }
  for (const field of listFields) {
    getRows[field.key] = addList(lists, field, vehicle?.[field.key] || []);
  }

  photo.required = isNew || !image;
  if (photo.required) form.querySelector(".ve-photo-label").textContent += " *";
  function showPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const file = photo.files[0];
    const valid = !file || ["image/jpeg", "image/png", "image/webp"].includes(file.type);
    photo.setCustomValidity(valid ? "" : "JPG, PNG veya WebP biçiminde bir fotoğraf seçin.");
    form.querySelector(".ve-file-name").textContent = file?.name || (image ? "Mevcut fotoğraf" : "Dosya seçilmedi");
    previewUrl = file && valid ? URL.createObjectURL(file) : "";
    const source = previewUrl || (image.startsWith("assets/") ? "/" + image : image);
    preview.hidden = !source;
    if (source) preview.src = source;
    else preview.removeAttribute("src");
  }
  showPreview();
  photo.addEventListener("change", showPreview);

  function dismiss() {
    if (!pending) dialog.close();
  }
  form.querySelector(".ve-icon").addEventListener("click", dismiss);
  form.querySelector(".ve-cancel").addEventListener("click", dismiss);
  dialog.addEventListener("cancel", (event) => {
    if (pending) event.preventDefault();
  });
  dialog.addEventListener("close", () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    dialog.remove();
  }, { once: true });

  async function commit(action) {
    if (pending) return;
    pending = true;
    form.inert = true;
    form.setAttribute("aria-busy", "true");
    save.textContent = "Kaydediliyor…";
    error.hidden = true;
    try {
      const result = await action();
      if (result === false) throw new Error("Değişiklikler kaydedilemedi.");
      dialog.close();
    } catch (cause) {
      error.textContent = cause?.message || "İşlem tamamlanamadı. Lütfen yeniden deneyin.";
      error.hidden = false;
    } finally {
      pending = false;
      form.inert = false;
      form.removeAttribute("aria-busy");
      save.textContent = "Kaydet";
      if (dialog.open) save.focus();
    }
  }

  if (!isNew) {
    const remove = button(isCustom ? "Aracı sil" : "Varsayılana dön", "ve-remove");
    remove.addEventListener("click", () => {
      const message = isCustom
        ? `${vehicle.name} filodan silinsin mi?`
        : `${vehicle.name} için varsayılan bilgiler geri yüklensin mi?`;
      if (window.confirm(message)) commit(() => onRemove());
    });
    form.querySelector(".ve-actions").prepend(remove);
  }

  form.addEventListener("input", (event) => {
    if (event.target.matches('input[type="text"], textarea')) validateText(event.target);
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    form.querySelectorAll('input[type="text"], textarea').forEach(validateText);
    if (!form.reportValidity()) return;
    const value = (key) => fields.namedItem(key).value.trim();
    await commit(async () => {
      const file = photo.files[0];
      if (file && file !== uploadedFile) {
        const uploaded = await uploadImage(file);
        if (!/^\/media\/[a-f0-9-]+\.webp$/i.test(uploaded)) {
          throw new Error("Fotoğraf yüklenemedi. Lütfen yeniden deneyin.");
        }
        image = uploaded;
        uploadedFile = file;
      }
      return onSave({
        id,
        name: value("name"),
        subtitle: value("subtitle"),
        category: value("category"),
        dailyRate: Number(value("dailyRate")),
        summary: value("summary"),
        image,
        routeTag: value("routeTag"),
        pills: getRows.pills(),
        features: getRows.features(),
        metrics: getRows.metrics()
      });
    });
  });

  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
