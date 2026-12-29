// منصة هويتي الرقمية - المنطق التفاعلي
const state = {
  faceVerified: false,
  fingerVerified: false,
  cameraStream: null,
  legalRecords: [
    { entity: "الأحوال المدنية (الرقم القومي)", ref: "CIV-904821", updated: "2026/12/15", status: "سارية ومطابقة" },
    { entity: "السجل الجنائي والفيش الرقمي", ref: "SEC-118204", updated: "2026/12/01", status: "نظيف / لا توجد سوابق" },
    { entity: "الجوازات والهجرة", ref: "PAS-552019", updated: "2026/11/20", status: "ساري المفعول" },
    { entity: "الموقف الضريبي والقانوني", ref: "TAX-774100", updated: "2026/12/10", status: "خالي من المخالفات" }
  ],
  familyMembers: [
    { name: "عبد الله سعيد", relation: "رب الأسرة (المسؤول)", age: 31, status: "موثق" },
    { name: "عضو عائلة 2", relation: "زوجة / شريك", age: 28, status: "موثق" },
    { name: "عضو عائلة 3", relation: "ابن / ابنة", age: 6, status: "مسجل" },
    { name: "عضو عائلة 4", relation: "والد / والدة", age: 58, status: "موثق" }
  ],
  auditLog: [
    "تم تحميل لوحة الهوية الرقمية بنجاح",
    "تم التحقق من صلاحيات حساب المسؤول الشخصي"
  ]
};

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 3000);
}

function addAudit(entry) {
  const time = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  state.auditLog.unshift(`[${time}] ${entry}`);
  renderAudit();
}

function switchTab(tabId) {
  document.querySelectorAll(".nav-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tabId);
  });
  document.querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `tab-${tabId}`);
  });
}

function renderLegal() {
  const tbody = document.getElementById("legalTableBody");
  tbody.innerHTML = state.legalRecords
    .map(
      (r) => `<tr>
        <td>${r.entity}</td>
        <td>${r.ref}</td>
        <td>${r.updated}</td>
        <td><span class="badge verified">${r.status}</span></td>
      </tr>`
    )
    .join("");
}

function renderFamily() {
  const grid = document.getElementById("familyGrid");
  grid.innerHTML = state.familyMembers
    .map(
      (m) => `<div class="family-card">
        <strong>${m.name}</strong>
        <span class="muted">${m.relation} — العمر: ${m.age}</span>
        <span class="badge verified">${m.status}</span>
      </div>`
    )
    .join("");
  document.getElementById("familyCountStat").textContent = `${state.familyMembers.length} أفراد`;
}

function renderAudit() {
  const list = document.getElementById("auditList");
  list.innerHTML = state.auditLog.slice(0, 8).map((item) => `<li>${item}</li>`).join("");
}

function updateBiometricSummary() {
  const bioStat = document.getElementById("bioStatusStat");
  const badge = document.getElementById("overallVerifyBadge");
  if (state.faceVerified && state.fingerVerified) {
    bioStat.textContent = "مكتمل 100%";
    badge.textContent = "تم التحقق البيومتري الكامل";
    badge.classList.add("verified");
  } else if (state.faceVerified || state.fingerVerified) {
    bioStat.textContent = "جزئي (1 من 2)";
  } else {
    bioStat.textContent = "غير مكتمل";
  }
}

// كاميرا بصمة الوجه
async function startCamera() {
  const video = document.getElementById("faceVideo");
  const hint = document.getElementById("faceHint");
  try {
    state.cameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = state.cameraStream;
    hint.textContent = "الكاميرا جاهزة — اضغط بدء مسح الوجه والعين";
    addAudit("تم تشغيل معاينة الكاميرا المحلية لبصمة الوجه");
    showToast("تم تشغيل الكاميرا بنجاح (معاينة محلية فقط)");
  } catch {
    hint.textContent = "تعذر الوصول للكاميرا — يمكنك تجربة المحاكاة مباشرة";
    showToast("سيتم استخدام وضع المحاكاة بدون كاميرا");
  }
}

function stopCamera() {
  if (state.cameraStream) {
    state.cameraStream.getTracks().forEach((t) => t.stop());
    state.cameraStream = null;
    document.getElementById("faceVideo").srcObject = null;
    document.getElementById("faceHint").textContent = "تم إيقاف الكاميرا";
    addAudit("تم إيقاف معاينة الكاميرا");
  }
}

function scanFace() {
  const line = document.getElementById("faceScanLine");
  const bar = document.getElementById("faceProgress");
  const hint = document.getElementById("faceHint");
  const badge = document.getElementById("faceStatusBadge");

  line.classList.add("active");
  hint.textContent = "جارٍ مسح ملامح الوجه ومحاكاة العين...";
  let pct = 0;
  const timer = setInterval(() => {
    pct += 20;
    bar.style.width = `${pct}%`;
    if (pct >= 100) {
      clearInterval(timer);
      line.classList.remove("active");
      state.faceVerified = true;
      hint.textContent = "تم التحقق ببصمة الوجه بنجاح (محاكاة آمنة)";
      badge.textContent = "تم التحقق";
      badge.classList.add("verified");
      addAudit("اكتمال التحقق التجريبي ببصمة الوجه");
      updateBiometricSummary();
      showToast("تم التحقق ببصمة الوجه بنجاح");
    }
  }, 300);
}

// بصمة الإصبع
function scanFingerprint() {
  const pad = document.getElementById("fingerprintPad");
  const bar = document.getElementById("fingerProgress");
  const text = document.getElementById("fpText");
  const note = document.getElementById("fingerNote");
  const badge = document.getElementById("fingerStatusBadge");

  pad.classList.add("scanning");
  text.textContent = "جارٍ القراءة...";
  note.textContent = "محاكاة قراءة البصمة دون حفظ أي قوالب";
  let pct = 0;
  const timer = setInterval(() => {
    pct += 25;
    bar.style.width = `${pct}%`;
    if (pct >= 100) {
      clearInterval(timer);
      pad.classList.remove("scanning");
      state.fingerVerified = true;
      text.textContent = "تم التحقق ✅";
      note.textContent = "تمت مطابقة البصمة بنجاح (تجريبي)";
      badge.textContent = "تم التحقق";
      badge.classList.add("verified");
      addAudit("اكتمال التحقق التجريبي ببصمة الإصبع");
      updateBiometricSummary();
      showToast("تم التحقق ببصمة الإصبع بنجاح");
    }
  }, 260);
}

// التهيئة والأحداث
document.addEventListener("DOMContentLoaded", () => {
  renderLegal();
  renderFamily();
  renderAudit();
  document.getElementById("lastLoginText").textContent = new Date().toLocaleString("ar-EG");

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll("[data-go]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.go));
  });

  document.getElementById("adminBadgeBtn").addEventListener("click", () => switchTab("admin"));
  document.getElementById("startCameraBtn").addEventListener("click", startCamera);
  document.getElementById("stopCameraBtn").addEventListener("click", stopCamera);
  document.getElementById("scanFaceBtn").addEventListener("click", scanFace);
  document.getElementById("fingerprintPad").addEventListener("click", scanFingerprint);

  document.getElementById("addFamilyBtn").addEventListener("click", () => {
    const idx = state.familyMembers.length + 1;
    state.familyMembers.push({
      name: `فرد عائلة إضافي ${idx}`,
      relation: "قريب مضاف",
      age: 20,
      status: "قيد المراجعة"
    });
    renderFamily();
    addAudit(`إضافة فرد عائلة تجريبي رقم ${idx}`);
    showToast("تمت إضافة فرد العائلة التجريبي بنجاح");
  });
});
