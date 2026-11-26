/* ===============================
   VoiceCraft — Main Script
================================ */

let recognition = null;
let finalText = "";
let langCode = "";
let langName = "";
let isRecording = false;

// ===== INIT =====
function init(lang, name) {
  langCode = lang;
  langName = name;
  const titleEl = document.getElementById("title");
  if (titleEl) {
    titleEl.innerHTML = `<span>${name.charAt(0).toUpperCase() + name.slice(1)}</span> Speech Recognition`;
  }

  // RTL for Urdu
  const output = document.getElementById("output");
  if (output && langName === "urdu") {
    output.style.direction = "rtl";
    output.style.textAlign = "right";
    output.style.fontFamily = "'Noto Nastaliq Urdu', serif";
    output.style.fontSize = "1.2rem";
  }

  // Char counter
  if (output) {
    output.addEventListener("input", updateCharCount);
  }

  // Highlight active nav language
  document.querySelectorAll(".nav-lang-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.lang === name);
  });
}

// ===== CHAR COUNT =====
function updateCharCount() {
  const output = document.getElementById("output");
  const counter = document.getElementById("charCount");
  if (output && counter) {
    counter.textContent = output.value.length + " chars";
  }
}

// ===== ENGLISH FORMATTER =====
function formatEnglishText(text) {
  if (!text) return "";
  text = text.trim();
  text = text.charAt(0).toUpperCase() + text.slice(1);
  text = text.replace(/\b(and|but|so|however|therefore)\b/gi, ", $1");
  if (!/[.!?]$/.test(text)) text += ".";
  if (/\b(amazing|great|excellent|awesome|wonderful|fantastic|incredible)\b/i.test(text)) {
    text = text.replace(/[.]$/, "!");
  }
  return text;
}

// ===== START RECOGNITION =====
function startRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    showToast("Speech recognition is not supported in this browser. Use Chrome.", "error");
    return;
  }

  if (isRecording) return;

  recognition = new SpeechRecognition();
  recognition.lang = langCode;
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onstart = () => {
    isRecording = true;
    updateMicUI(true);
  };

  recognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const t = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        let formatted = langName === "english" ? formatEnglishText(t) : t.trim();
        finalText += (finalText ? " " : "") + formatted;
      } else {
        interim = t;
      }
    }
    const output = document.getElementById("output");
    if (output) {
      output.value = finalText + (interim ? " " + interim : "");
      updateCharCount();
    }
  };

  recognition.onerror = (e) => {
    showToast("Recognition error: " + e.error, "error");
    stopRecognition();
  };

  recognition.onend = () => {
    if (isRecording) recognition.start(); // keep going
  };

  recognition.start();
}

// ===== STOP RECOGNITION =====
function stopRecognition() {
  if (recognition) {
    isRecording = false;
    recognition.onend = null;
    recognition.stop();
    recognition = null;
    updateMicUI(false);
  }
}

// ===== TOGGLE =====
function toggleRecognition() {
  if (isRecording) stopRecognition();
  else startRecognition();
}

// ===== UPDATE MIC UI =====
function updateMicUI(recording) {
  const micBtn = document.getElementById("micBtn");
  const statusEl = document.getElementById("micStatus");
  const waveEl = document.getElementById("waveViz");
  const panel = document.getElementById("transcriptPanel");

  if (micBtn) {
    micBtn.classList.toggle("recording", recording);
    micBtn.querySelector(".mic-label").textContent = recording ? "Stop" : "Speak";
  }
  if (statusEl) {
    statusEl.textContent = recording ? "● Recording..." : "Click mic to start";
    statusEl.className = "mic-status " + (recording ? "recording" : "");
  }
  if (waveEl) waveEl.classList.toggle("active", recording);
  if (panel) panel.classList.toggle("recording-active", recording);
}

// ===== SAVE TEXT (opens in Notepad) =====
async function saveText() {
  const output = document.getElementById("output");
  const text = output ? output.value.trim() : "";
  if (!text) { showToast("Nothing to save yet!", "error"); return; }

  try {
    const res = await fetch("/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language: langName, openNotepad: true })
    });
    const data = await res.json();
    if (data.success) showToast("✓ Saved & opened in Notepad: " + data.filename, "success");
    else showToast("Save failed: " + data.message, "error");
  } catch (e) {
    showToast("Cannot reach backend server.", "error");
  }
}

// ===== SAVE IN ALL LANGUAGES =====
async function saveAllLanguages() {
  const output = document.getElementById("output");
  const text = output ? output.value.trim() : "";
  if (!text) { showToast("Nothing to save yet!", "error"); return; }

  const btn = document.getElementById("saveAllBtn");
  if (btn) { btn.textContent = "Saving all..."; btn.disabled = true; }

  showToast("⏳ Translating & saving in all 7 languages...", "success");

  try {
    const res = await fetch("/save-all-languages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language: langName, openNotepad: true })
    });
    const data = await res.json();
    if (data.success) {
      showToast(`✓ Saved & opened in Notepad for all ${data.saved.length} languages!`, "success");
    } else {
      showToast("Save-all failed: " + data.message, "error");
    }
  } catch (e) {
    showToast("Cannot reach backend server.", "error");
  } finally {
    if (btn) {
      btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> Save All Languages`;
      btn.disabled = false;
    }
  }
}

// ===== COPY TEXT =====
async function copyText() {
  const output = document.getElementById("output");
  const text = output ? output.value.trim() : "";
  if (!text) { showToast("Nothing to copy!", "error"); return; }
  try {
    await navigator.clipboard.writeText(text);
    showToast("✓ Copied to clipboard", "success");
  } catch {
    showToast("Copy failed", "error");
  }
}

// ===== CLEAR TEXT =====
function clearText() {
  finalText = "";
  const output = document.getElementById("output");
  if (output) { output.value = ""; updateCharCount(); }
  const transOut = document.getElementById("translateOutput");
  if (transOut) { transOut.textContent = ""; transOut.classList.remove("visible"); }
  showToast("Cleared", "success");
}

// ===== TRANSLATE =====
async function translateText() {
  const output = document.getElementById("output");
  const text = output ? output.value.trim() : "";
  if (!text) { showToast("No text to translate!", "error"); return; }

  const targetLang = document.getElementById("targetLang")?.value;
  const btn = document.getElementById("translateBtn");
  if (btn) { btn.textContent = "Translating..."; btn.disabled = true; }

  try {
    const res = await fetch("/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, targetLang })
    });
    const data = await res.json();
    const transOut = document.getElementById("translateOutput");
    if (data.success && transOut) {
      transOut.textContent = data.translatedText;
      transOut.classList.add("visible");
      showToast("✓ Translation complete", "success");
    } else {
      showToast("Translation error: " + (data.error || "Unknown"), "error");
    }
  } catch {
    showToast("Cannot reach backend server.", "error");
  } finally {
    if (btn) { btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 8l6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg> Translate`; btn.disabled = false; }
  }
}

// ===== NAVIGATE =====
function go(page) { window.location.href = page; }
function goHome() { window.location.href = "index.html"; }
function openSavedFilesPage() { window.location.href = "saved_files.html"; }

// ===== TOAST =====
let toastTimer = null;
function showToast(msg, type = "success") {
  let toast = document.getElementById("globalToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "globalToast";
    toast.className = "toast";
    toast.innerHTML = `<span class="toast-icon">●</span><span class="toast-msg"></span>`;
    document.body.appendChild(toast);
  }
  toast.className = "toast " + type;
  toast.querySelector(".toast-msg").textContent = msg;
  void toast.offsetWidth;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

// ===== SAVED FILES PAGE =====
async function loadFiles() {
  const container = document.getElementById("filesContainer");
  if (!container) return;

  container.innerHTML = `<div class="loading-spinner"></div>`;

  try {
    const res = await fetch("/files");
    const data = await res.json();
    const files = data.files || [];

    if (!files.length) {
      container.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          <h3>No transcripts yet</h3>
          <p>Start recording and save your first transcript</p>
        </div>`;
      return;
    }

    container.innerHTML = `<div class="files-grid">${files.map(f => fileCardHTML(f)).join("")}</div>`;
  } catch {
    container.innerHTML = `<div class="empty-state"><h3>Backend not running</h3><p>Start the Flask server: <code>python backend/app.py</code></p></div>`;
  }
}

function fileCardHTML(file) {
  const lang = file.name.split("_")[0];
  const langEmoji = { english:"🇬🇧", telugu:"🔶", hindi:"🇮🇳", tamil:"🌺", malayalam:"🌴", kannada:"🏛️", urdu:"🌙" }[lang] || "📄";
  return `
    <div class="file-card">
      <div class="file-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      </div>
      <div class="file-info">
        <div class="file-name">${langEmoji} ${file.name}</div>
        <div class="file-meta">${file.modified} · ${file.size} bytes</div>
      </div>
      <div class="file-actions">
        <button title="Preview" onclick="previewFile('${file.name}')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        <button class="delete" title="Delete" onclick="deleteFile('${file.name}')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
        </button>
      </div>
    </div>`;
}

async function previewFile(filename) {
  try {
    const res = await fetch(`/file/${filename}`);
    const data = await res.json();
    if (data.success) {
      // Create modal
      let modal = document.getElementById("previewModal");
      if (!modal) {
        modal = document.createElement("div");
        modal.id = "previewModal";
        modal.style.cssText = `position:fixed;inset:0;background:rgba(0,0,0,0.7);backdrop-filter:blur(10px);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;`;
        modal.innerHTML = `
          <div style="background:#14171f;border:1px solid rgba(255,255,255,0.1);border-radius:20px;max-width:600px;width:100%;max-height:80vh;overflow:hidden;display:flex;flex-direction:column;">
            <div style="display:flex;align-items:center;justify-content:space-between;padding:20px 24px;border-bottom:1px solid rgba(255,255,255,0.08);">
              <span style="font-family:'Syne',sans-serif;font-weight:700;font-size:0.9rem;color:#fff;" id="modalTitle"></span>
              <button onclick="document.getElementById('previewModal').remove()" style="background:transparent;border:none;color:rgba(255,255,255,0.5);cursor:pointer;font-size:1.2rem;">✕</button>
            </div>
            <div style="padding:24px;overflow-y:auto;color:rgba(255,255,255,0.8);font-family:'DM Sans',sans-serif;font-size:0.95rem;line-height:1.8;white-space:pre-wrap;" id="modalContent"></div>
          </div>`;
        document.body.appendChild(modal);
        modal.addEventListener("click", (e) => { if (e.target === modal) modal.remove(); });
      }
      document.getElementById("modalTitle").textContent = filename;
      document.getElementById("modalContent").textContent = data.content;
    }
  } catch { showToast("Cannot load file", "error"); }
}

async function deleteFile(filename) {
  if (!confirm(`Delete "${filename}"?`)) return;
  try {
    const res = await fetch(`/delete/${filename}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) { showToast("✓ File deleted", "success"); loadFiles(); }
    else showToast("Delete failed", "error");
  } catch { showToast("Cannot reach server", "error"); }
}
