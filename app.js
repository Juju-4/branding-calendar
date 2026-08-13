(() => {
  "use strict";

  const STORAGE_KEY = "brandingCalendarData_v1";
  const CHANNEL_COLORS = {
    "사람인/잡코리아": "#3b6ea5",
    "잡플래닛": "#e08a2c",
    "링크드인": "#2867b2",
    "인스타그램": "#c0348a",
    "그리팅": "#3f8f5f",
    "기타": "#7a7a7a",
  };
  const MAX_IMAGE_BYTES = 500_000; // ~500KB safety cap (Firestore documents are limited to ~1MB)

  // ---------- state ----------
  let data = loadData();
  let viewYear, viewMonth; // month is 0-indexed
  let selectedDateKey = null;
  let editingEntryId = null;
  let pendingImageDataUrl = null;
  let editingMemoId = null;
  const expandedMemoIds = new Set();
  let cloudEnabled = false;
  let db = null;

  const today = new Date();

  function init() {
    viewYear = today.getFullYear();
    viewMonth = today.getMonth();
    initCloudSync();
    renderCalendar();
    renderMemos();
    renderLegend();
    bindEvents();
    updateSyncBadge();
    if (cloudEnabled) subscribeCloud();
  }

  // ---------- storage ----------
  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.warn("데이터를 불러오는 중 문제가 발생했습니다.", e);
    }
    return { entries: {}, memos: [] };
  }

  function persistLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      showToast("저장 공간이 부족합니다. 이미지 크기를 줄이거나 오래된 항목을 정리해주세요.");
    }
  }

  // ---------- cloud sync (Firebase Firestore, optional) ----------
  function initCloudSync() {
    const cfg = window.FIREBASE_CONFIG;
    const isConfigured = cfg && cfg.apiKey && cfg.apiKey !== "YOUR_API_KEY";
    if (!isConfigured || typeof firebase === "undefined") {
      cloudEnabled = false;
      return;
    }
    try {
      firebase.initializeApp(cfg);
      db = firebase.firestore();
      cloudEnabled = true;
    } catch (e) {
      console.warn("Firebase 초기화 실패, 이 브라우저에만 저장되는 모드로 동작합니다.", e);
      cloudEnabled = false;
    }
  }

  function subscribeCloud() {
    db.collection("brandingCalendar").doc("entries").onSnapshot(
      (doc) => {
        data.entries = doc.exists ? doc.data().byDate || {} : {};
        persistLocal();
        renderCalendar();
        if (selectedDateKey) renderEntryList();
      },
      (err) => {
        console.warn("entries sync error", err);
        showToast("실시간 동기화 연결에 문제가 있어요. 인터넷 연결을 확인해주세요.");
      }
    );

    db.collection("brandingCalendar").doc("memos").onSnapshot(
      (doc) => {
        data.memos = doc.exists ? doc.data().list || [] : [];
        persistLocal();
        renderMemos();
      },
      (err) => {
        console.warn("memos sync error", err);
      }
    );
  }

  function saveEntries() {
    persistLocal();
    if (cloudEnabled) {
      db.collection("brandingCalendar")
        .doc("entries")
        .set({ byDate: data.entries })
        .catch(() => showToast("동기화 저장에 실패했어요. 인터넷 연결을 확인해주세요."));
    } else {
      renderCalendar();
      if (selectedDateKey) renderEntryList();
    }
  }

  function saveMemos() {
    persistLocal();
    if (cloudEnabled) {
      db.collection("brandingCalendar")
        .doc("memos")
        .set({ list: data.memos })
        .catch(() => showToast("동기화 저장에 실패했어요. 인터넷 연결을 확인해주세요."));
    } else {
      renderMemos();
    }
  }

  function updateSyncBadge() {
    const el = document.getElementById("syncBadge");
    if (!el) return;
    if (cloudEnabled) {
      el.textContent = "🔗 실시간 동기화 중";
      el.className = "sync-badge sync-on";
      el.title = "여러 기기에서 같은 내용을 실시간으로 보고 있어요.";
    } else {
      el.textContent = "💾 이 브라우저에만 저장됨";
      el.className = "sync-badge sync-off";
      el.title = "다른 기기와 동기화하려면 README의 Firebase 연동 안내를 참고하세요.";
    }
  }

  function dateKey(y, m, d) {
    return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  // ---------- calendar rendering ----------
  function renderCalendar() {
    document.getElementById("monthLabel").textContent = `${viewYear}년 ${viewMonth + 1}월`;
    const grid = document.getElementById("calendarGrid");
    grid.innerHTML = "";

    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstOfMonth.getDay(); // 0 = Sun
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];

    // leading days from previous month
    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const pm = viewMonth === 0 ? 11 : viewMonth - 1;
      const py = viewMonth === 0 ? viewYear - 1 : viewYear;
      cells.push({ y: py, m: pm, d, otherMonth: true });
    }
    // current month days
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ y: viewYear, m: viewMonth, d, otherMonth: false });
    }
    // trailing days to fill last week
    let trail = 1;
    while (cells.length % 7 !== 0) {
      const nm = viewMonth === 11 ? 0 : viewMonth + 1;
      const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
      cells.push({ y: ny, m: nm, d: trail++, otherMonth: true });
    }

    cells.forEach((cell) => {
      const key = dateKey(cell.y, cell.m, cell.d);
      const dow = new Date(cell.y, cell.m, cell.d).getDay();
      const cellEl = document.createElement("div");
      cellEl.className = "day-cell";
      if (cell.otherMonth) cellEl.classList.add("other-month");
      if (dow === 0) cellEl.classList.add("sun");
      if (dow === 6) cellEl.classList.add("sat");
      if (
        cell.y === today.getFullYear() &&
        cell.m === today.getMonth() &&
        cell.d === today.getDate()
      ) {
        cellEl.classList.add("today");
      }

      const numEl = document.createElement("div");
      numEl.className = "day-num";
      numEl.textContent = cell.d;
      cellEl.appendChild(numEl);

      const tagsEl = document.createElement("div");
      tagsEl.className = "day-tags";
      const entries = data.entries[key] || [];
      const shown = entries.slice(0, 3);
      shown.forEach((entry) => {
        const tag = document.createElement("span");
        tag.className = "day-tag";
        tag.style.background = CHANNEL_COLORS[entry.channel] || CHANNEL_COLORS["기타"];
        tag.textContent = entry.title || entry.channel;
        tagsEl.appendChild(tag);
      });
      if (entries.length > 3) {
        const more = document.createElement("div");
        more.className = "day-more";
        more.textContent = `+${entries.length - 3}개 더`;
        tagsEl.appendChild(more);
      }
      cellEl.appendChild(tagsEl);

      cellEl.addEventListener("click", () => openDayModal(key));
      grid.appendChild(cellEl);
    });
  }

  function renderLegend() {
    const legend = document.getElementById("legend");
    legend.innerHTML = "";
    Object.entries(CHANNEL_COLORS).forEach(([name, color]) => {
      const item = document.createElement("span");
      item.className = "legend-item";
      item.innerHTML = `<span class="legend-dot" style="background:${color}"></span>${name}`;
      legend.appendChild(item);
    });
  }

  // ---------- day modal ----------
  function openDayModal(key) {
    selectedDateKey = key;
    const [y, m, d] = key.split("-").map(Number);
    const labelDate = new Date(y, m - 1, d);
    document.getElementById("modalDateLabel").textContent =
      `${y}년 ${m}월 ${d}일 (${["일", "월", "화", "수", "목", "금", "토"][labelDate.getDay()]})`;
    renderEntryList();
    hideEntryForm();
    document.getElementById("dayModal").classList.remove("hidden");
  }

  function closeDayModal() {
    document.getElementById("dayModal").classList.add("hidden");
    selectedDateKey = null;
  }

  function renderEntryList() {
    const listEl = document.getElementById("entryList");
    listEl.innerHTML = "";
    const entries = data.entries[selectedDateKey] || [];

    if (entries.length === 0) {
      const empty = document.createElement("div");
      empty.className = "entry-empty";
      empty.textContent = "아직 등록된 항목이 없습니다.";
      listEl.appendChild(empty);
      return;
    }

    entries.forEach((entry) => {
      const card = document.createElement("div");
      card.className = "entry-card";

      const head = document.createElement("div");
      head.className = "entry-card-head";
      const tag = document.createElement("span");
      tag.className = "entry-channel-tag";
      tag.style.background = CHANNEL_COLORS[entry.channel] || CHANNEL_COLORS["기타"];
      tag.textContent = entry.channel;
      const actions = document.createElement("div");
      actions.className = "entry-card-actions";
      actions.innerHTML = `<button data-act="edit">수정</button><button data-act="del">삭제</button>`;
      head.appendChild(tag);
      head.appendChild(actions);
      card.appendChild(head);

      if (entry.title) {
        const t = document.createElement("p");
        t.className = "entry-title";
        t.textContent = entry.title;
        card.appendChild(t);
      }

      const img = entry.imageDataUrl || entry.imageUrl;
      if (img) {
        const mediaWrap = document.createElement("div");
        mediaWrap.className = "entry-media";
        const imgEl = document.createElement("img");
        imgEl.src = img;
        imgEl.alt = entry.title || "첨부 이미지";
        mediaWrap.appendChild(imgEl);
        card.appendChild(mediaWrap);
      }

      if (entry.text) {
        const p = document.createElement("p");
        p.className = "entry-text";
        p.textContent = entry.text;
        card.appendChild(p);
      }

      const links = document.createElement("div");
      links.className = "entry-links";
      if (entry.videoUrl) {
        const a = document.createElement("a");
        a.href = entry.videoUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = "▶ 영상 보기";
        links.appendChild(a);
      }
      if (entry.linkUrl) {
        const a = document.createElement("a");
        a.href = entry.linkUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = `🔗 ${entry.linkLabel || "참고 링크"}`;
        links.appendChild(a);
      }
      if (links.children.length) card.appendChild(links);

      actions.querySelector('[data-act="edit"]').addEventListener("click", () => {
        showEntryForm(entry);
      });
      actions.querySelector('[data-act="del"]').addEventListener("click", () => {
        if (confirm("이 항목을 삭제할까요?")) {
          data.entries[selectedDateKey] = data.entries[selectedDateKey].filter((e) => e.id !== entry.id);
          if (data.entries[selectedDateKey].length === 0) delete data.entries[selectedDateKey];
          saveEntries();
          renderEntryList();
          renderCalendar();
        }
      });

      listEl.appendChild(card);
    });
  }

  function showEntryForm(entry) {
    const form = document.getElementById("entryForm");
    form.classList.remove("hidden");
    pendingImageDataUrl = null;

    if (entry) {
      editingEntryId = entry.id;
      document.getElementById("entryId").value = entry.id;
      document.getElementById("entryChannel").value = entry.channel;
      document.getElementById("entryTitle").value = entry.title || "";
      document.getElementById("entryText").value = entry.text || "";
      document.getElementById("entryImageUrl").value = entry.imageUrl || "";
      document.getElementById("entryVideoUrl").value = entry.videoUrl || "";
      document.getElementById("entryLinkUrl").value = entry.linkUrl || "";
      document.getElementById("entryLinkLabel").value = entry.linkLabel || "";
      pendingImageDataUrl = entry.imageDataUrl || null;
      updateImagePreview(entry.imageDataUrl || entry.imageUrl);
    } else {
      editingEntryId = null;
      form.reset();
      updateImagePreview(null);
    }
    form.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function hideEntryForm() {
    const form = document.getElementById("entryForm");
    form.classList.add("hidden");
    form.reset();
    editingEntryId = null;
    pendingImageDataUrl = null;
    updateImagePreview(null);
  }

  function updateImagePreview(src) {
    const wrap = document.getElementById("imagePreview");
    const img = document.getElementById("imagePreviewImg");
    if (src) {
      img.src = src;
      wrap.classList.remove("hidden");
    } else {
      img.src = "";
      wrap.classList.add("hidden");
    }
  }

  function handleEntrySubmit(e) {
    e.preventDefault();
    const channel = document.getElementById("entryChannel").value;
    const title = document.getElementById("entryTitle").value.trim();
    const text = document.getElementById("entryText").value.trim();
    const imageUrl = document.getElementById("entryImageUrl").value.trim();
    const videoUrl = document.getElementById("entryVideoUrl").value.trim();
    const linkUrl = document.getElementById("entryLinkUrl").value.trim();
    const linkLabel = document.getElementById("entryLinkLabel").value.trim();

    if (!title && !text && !imageUrl && !pendingImageDataUrl && !videoUrl && !linkUrl) {
      alert("최소 하나 이상의 내용을 입력해주세요.");
      return;
    }

    const entry = {
      id: editingEntryId || `e_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      channel,
      title,
      text,
      imageUrl: imageUrl || null,
      imageDataUrl: pendingImageDataUrl || null,
      videoUrl: videoUrl || null,
      linkUrl: linkUrl || null,
      linkLabel: linkLabel || null,
      createdAt: new Date().toISOString(),
    };

    if (!data.entries[selectedDateKey]) data.entries[selectedDateKey] = [];
    if (editingEntryId) {
      const idx = data.entries[selectedDateKey].findIndex((en) => en.id === editingEntryId);
      if (idx >= 0) data.entries[selectedDateKey][idx] = entry;
    } else {
      data.entries[selectedDateKey].push(entry);
    }

    saveEntries();
    hideEntryForm();
    renderEntryList();
    renderCalendar();
    showToast("저장되었습니다.");
  }

  function handleImageFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      alert("이미지 용량이 너무 큽니다 (500KB 이하 권장). 이미지 URL을 사용해주세요.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      pendingImageDataUrl = reader.result;
      document.getElementById("entryImageUrl").value = "";
      updateImagePreview(pendingImageDataUrl);
    };
    reader.readAsDataURL(file);
  }

  // ---------- idea memos ----------
  function renderMemos() {
    const list = document.getElementById("memoList");
    list.innerHTML = "";
    if (!data.memos || data.memos.length === 0) {
      const empty = document.createElement("li");
      empty.className = "memo-empty";
      empty.textContent = "아직 메모가 없습니다.";
      list.appendChild(empty);
      return;
    }
    [...data.memos].reverse().forEach((memo) => {
      const li = document.createElement("li");
      li.className = "memo-item";

      if (editingMemoId === memo.id) {
        renderMemoEditForm(li, memo);
      } else {
        renderMemoView(li, memo);
      }

      list.appendChild(li);
    });
  }

  function renderMemoView(li, memo) {
    if (memo.title) {
      const titleEl = document.createElement("div");
      titleEl.className = "memo-title";
      titleEl.textContent = memo.title;
      li.appendChild(titleEl);
    }

    if (memo.text) {
      const textEl = document.createElement("div");
      textEl.className = "memo-text";
      textEl.textContent = memo.text;
      li.appendChild(textEl);
    }

    const meta = document.createElement("div");
    meta.className = "memo-meta";

    const expanded = expandedMemoIds.has(memo.id);
    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "memo-time-toggle";
    toggleBtn.textContent = expanded ? "▾ 기록" : "▸ 기록";
    toggleBtn.addEventListener("click", () => {
      if (expandedMemoIds.has(memo.id)) expandedMemoIds.delete(memo.id);
      else expandedMemoIds.add(memo.id);
      renderMemos();
    });

    const actions = document.createElement("div");
    actions.className = "memo-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "memo-edit";
    editBtn.textContent = "수정";
    editBtn.addEventListener("click", () => {
      editingMemoId = memo.id;
      renderMemos();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "memo-del";
    delBtn.textContent = "삭제";
    delBtn.addEventListener("click", () => {
      data.memos = data.memos.filter((m) => m.id !== memo.id);
      expandedMemoIds.delete(memo.id);
      saveMemos();
      renderMemos();
    });

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);
    meta.appendChild(toggleBtn);
    meta.appendChild(actions);
    li.appendChild(meta);

    if (expanded) {
      const timeDetail = document.createElement("div");
      timeDetail.className = "memo-time-detail";
      let text = `작성 ${formatDateTime(memo.createdAt)}`;
      if (memo.updatedAt && memo.updatedAt !== memo.createdAt) {
        text += ` · 수정 ${formatDateTime(memo.updatedAt)}`;
      }
      timeDetail.textContent = text;
      li.appendChild(timeDetail);
    }
  }

  function renderMemoEditForm(li, memo) {
    li.classList.add("memo-item-editing");

    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.className = "memo-edit-title";
    titleInput.placeholder = "제목 (선택)";
    titleInput.value = memo.title || "";

    const textInput = document.createElement("textarea");
    textInput.className = "memo-edit-text";
    textInput.rows = 3;
    textInput.placeholder = "세부 내용을 입력하세요...";
    textInput.value = memo.text || "";

    const actions = document.createElement("div");
    actions.className = "memo-edit-actions";

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn btn-ghost btn-sm";
    cancelBtn.textContent = "취소";
    cancelBtn.addEventListener("click", () => {
      editingMemoId = null;
      renderMemos();
    });

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "btn btn-primary btn-sm";
    saveBtn.textContent = "저장";
    saveBtn.addEventListener("click", () => {
      const newTitle = titleInput.value.trim();
      const newText = textInput.value.trim();
      if (!newTitle && !newText) {
        showToast("제목이나 내용을 입력해주세요.");
        return;
      }
      memo.title = newTitle;
      memo.text = newText;
      memo.updatedAt = new Date().toISOString();
      editingMemoId = null;
      saveMemos();
      renderMemos();
    });

    actions.appendChild(cancelBtn);
    actions.appendChild(saveBtn);

    li.appendChild(titleInput);
    li.appendChild(textInput);
    li.appendChild(actions);
  }

  function formatDateTime(iso) {
    const d = new Date(iso);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function handleMemoSubmit(e) {
    e.preventDefault();
    const titleInput = document.getElementById("memoTitleInput");
    const input = document.getElementById("memoInput");
    const title = titleInput.value.trim();
    const text = input.value.trim();
    if (!title && !text) {
      showToast("제목이나 내용을 입력해주세요.");
      return;
    }
    if (!data.memos) data.memos = [];
    const now = new Date().toISOString();
    data.memos.push({
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title,
      text,
      createdAt: now,
      updatedAt: now,
    });
    saveMemos();
    titleInput.value = "";
    input.value = "";
    renderMemos();
  }

  // ---------- export / import ----------
  function handleExport() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `branding-calendar-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function handleImport(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || typeof parsed !== "object") throw new Error("invalid");
        data = {
          entries: parsed.entries || {},
          memos: parsed.memos || [],
        };
        saveEntries();
        saveMemos();
        renderCalendar();
        renderMemos();
        showToast("데이터를 불러왔습니다.");
      } catch (err) {
        alert("파일을 읽을 수 없습니다. 올바른 JSON 백업 파일인지 확인해주세요.");
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  }

  // ---------- toast ----------
  let toastTimer = null;
  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add("hidden"), 2200);
  }

  // ---------- events ----------
  function bindEvents() {
    document.getElementById("prevMonth").addEventListener("click", () => {
      viewMonth--;
      if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      renderCalendar();
    });
    document.getElementById("nextMonth").addEventListener("click", () => {
      viewMonth++;
      if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      renderCalendar();
    });
    document.getElementById("btnToday").addEventListener("click", () => {
      viewYear = today.getFullYear();
      viewMonth = today.getMonth();
      renderCalendar();
    });

    document.getElementById("modalClose").addEventListener("click", closeDayModal);
    document.getElementById("dayModal").addEventListener("click", (e) => {
      if (e.target.id === "dayModal") closeDayModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeDayModal();
    });

    document.getElementById("btnAddEntry").addEventListener("click", () => showEntryForm(null));
    document.getElementById("btnCancelEntry").addEventListener("click", hideEntryForm);
    document.getElementById("entryForm").addEventListener("submit", handleEntrySubmit);
    document.getElementById("entryImageFile").addEventListener("change", handleImageFile);
    document.getElementById("removeImage").addEventListener("click", () => {
      pendingImageDataUrl = null;
      document.getElementById("entryImageFile").value = "";
      document.getElementById("entryImageUrl").value = "";
      updateImagePreview(null);
    });
    document.getElementById("entryImageUrl").addEventListener("input", (e) => {
      pendingImageDataUrl = null;
      document.getElementById("entryImageFile").value = "";
      updateImagePreview(e.target.value || null);
    });

    document.getElementById("memoForm").addEventListener("submit", handleMemoSubmit);

    document.getElementById("btnExport").addEventListener("click", handleExport);
    document.getElementById("fileImport").addEventListener("change", handleImport);
  }

  init();
})();
