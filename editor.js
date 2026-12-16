const STORAGE_KEY = "wreg-personal-site-content-v1";
const fields = ["name", "realName", "headline", "intro", "summary", "university", "school", "degree", "email", "researchDirection"];
const jsonEditor = document.getElementById("jsonEditor");
const validation = document.getElementById("validation");
const statusNode = document.getElementById("status");

function clone(value) { return JSON.parse(JSON.stringify(value)); }

function currentData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.site?.schemaVersion === 3 && Array.isArray(parsed.minecraft?.sections)) return parsed;
    }
    return clone(window.WREG_SITE_CONTENT);
  } catch {
    return clone(window.WREG_SITE_CONTENT);
  }
}

function setStatus(message, kind = "") {
  statusNode.textContent = message;
  statusNode.className = `status ${kind}`;
}

function fillForm(data) {
  const base = window.WREG_SITE_CONTENT;
  data.identity = { ...base.identity, ...data.identity };
  data.minecraft = { ...base.minecraft, ...data.minecraft };
  data.research = { ...base.research, ...data.research };
  fields.forEach((field) => {
    document.getElementById(field).value = data.identity[field] || "";
  });
  jsonEditor.value = JSON.stringify(data, null, 2);
  validateJSON();
}

function syncBasicFields() {
  let data;
  try { data = JSON.parse(jsonEditor.value); } catch { return; }
  data.identity ||= {};
  fields.forEach((field) => { data.identity[field] = document.getElementById(field).value.trim(); });
  jsonEditor.value = JSON.stringify(data, null, 2);
  validateJSON();
  setStatus("存在尚未保存的修改", "pending");
}

function validateJSON() {
  try {
    const data = JSON.parse(jsonEditor.value);
    if (data.site?.schemaVersion !== 3 || !data.identity || !Array.isArray(data.works) ||
        !Array.isArray(data.minecraft?.sections) || !Array.isArray(data.minecraft.introduction) ||
        !Array.isArray(data.minecraft.tags) || !Array.isArray(data.research?.projects) ||
        !Array.isArray(data.research.topics) || !Array.isArray(data.links)) {
      throw new Error("必须是版本3资料，并包含 identity、minecraft.sections、research 和 works 字段");
    }
    validation.textContent = "JSON格式正确，可以保存";
    validation.className = "validation valid";
    return data;
  } catch (error) {
    validation.textContent = `格式错误：${error.message}`;
    validation.className = "validation invalid";
    return null;
  }
}

function download(name, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

fields.forEach((field) => document.getElementById(field).addEventListener("input", syncBasicFields));
jsonEditor.addEventListener("input", () => {
  const data = validateJSON();
  if (data) {
    fields.forEach((field) => { document.getElementById(field).value = data.identity?.[field] || ""; });
  }
  setStatus("存在尚未保存的修改", "pending");
});

document.getElementById("saveButton").addEventListener("click", () => {
  const data = validateJSON();
  if (!data) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  setStatus("本机草稿已保存。重新打开或刷新主页即可看到修改。", "success");
});

document.getElementById("exportJsButton").addEventListener("click", () => {
  const data = validateJSON();
  if (!data) return;
  download("site-content.js", `window.WREG_SITE_CONTENT = ${JSON.stringify(data, null, 2)};\n`, "text/javascript;charset=utf-8");
  setStatus("已导出可替换的 site-content.js", "success");
});

document.getElementById("exportJsonButton").addEventListener("click", () => {
  const data = validateJSON();
  if (!data) return;
  download("wreg-site-content.json", `${JSON.stringify(data, null, 2)}\n`, "application/json;charset=utf-8");
  setStatus("已导出 JSON 备份", "success");
});

document.getElementById("importInput").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.site?.schemaVersion !== 3 || !data.identity || !data.research || !Array.isArray(data.minecraft?.sections)) {
      throw new Error("请选择版本 3 的个人站资料备份");
    }
    fillForm(data);
    setStatus(`已载入 ${file.name}，尚未保存`, "pending");
  } catch (error) {
    setStatus(`导入失败：${error.message}`, "error");
  }
  event.target.value = "";
});

document.getElementById("resetButton").addEventListener("click", () => {
  if (!confirm("确定清除当前浏览器保存的个人资料草稿吗？项目默认文件不会被删除。")) return;
  localStorage.removeItem(STORAGE_KEY);
  fillForm(clone(window.WREG_SITE_CONTENT));
  setStatus("已恢复项目默认内容", "success");
});

fillForm(currentData());
