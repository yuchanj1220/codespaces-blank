const STORAGE_KEY = "wrong-answer-notes-v1";

const seedQuestions = [
  { id: "seed-1", question: "TCP의 3-way handshake에서 SYN, SYN+ACK, ACK 순서로 연결을 설정한다.", subject: "네트워크", difficulty: "중", myAnswer: "맞음", answer: "맞습니다. 클라이언트의 SYN 요청, 서버의 SYN+ACK 응답, 클라이언트의 ACK 순서로 연결을 설정합니다.", memo: "연결 설정 과정", status: "learning", interval: 1, due: new Date().toISOString(), createdAt: new Date().toISOString() },
  { id: "seed-2", question: "프로세스와 스레드의 가장 큰 차이는 무엇인가?", subject: "운영체제", difficulty: "상", myAnswer: "둘 다 독립적인 메모리를 가진다", answer: "프로세스는 독립적인 자원을 가지며 스레드는 프로세스의 자원과 메모리 공간을 공유합니다.", memo: "자원 공유가 핵심", status: "learning", interval: 1, due: new Date().toISOString(), createdAt: new Date().toISOString() },
  { id: "seed-3", question: "데이터베이스 정규화의 주된 목적은?", subject: "데이터베이스", difficulty: "중", myAnswer: "조회 속도 향상", answer: "데이터 중복과 이상 현상을 줄여 데이터 일관성과 무결성을 높이는 것이 목적입니다.", memo: "중복 제거와 이상 현상", status: "learning", interval: 1, due: new Date().toISOString(), createdAt: new Date().toISOString() }
];

let questions = loadQuestions();
let reviewQueue = [];
let reviewIndex = 0;
let sessionCompleted = 0;

function loadQuestions() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return JSON.parse(saved);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seedQuestions));
  return seedQuestions;
}

function save(shouldRender = true) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(questions));
  if (shouldRender) renderAll();
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[char]));
}

function dueQuestions() {
  const now = Date.now();
  return questions.filter(q => q.status !== "mastered" && (!q.due || new Date(q.due).getTime() <= now));
}

function switchView(view) {
  document.querySelectorAll(".view").forEach(el => el.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(el => el.classList.toggle("active", el.dataset.view === view));
  document.getElementById(`${view}View`).classList.add("active");
  document.getElementById("pageTitle").textContent = { dashboard: "대시보드", questions: "내 문제", review: "복습하기" }[view];
  if (view === "review") prepareReview();
}

function renderAll() {
  renderStats();
  renderToday();
  renderSubjects();
  renderQuestions();
  renderFilters();
  if (document.getElementById("reviewView").classList.contains("active")) prepareReview();
}

function renderStats() {
  const due = dueQuestions().length;
  const mastered = questions.filter(q => q.status === "mastered").length;
  document.getElementById("totalStat").textContent = questions.length;
  document.getElementById("dueStat").textContent = due;
  document.getElementById("masteredStat").textContent = mastered;
  const target = 5;
  const percent = Math.min(100, Math.round((sessionCompleted / target) * 100));
  document.getElementById("heroPercent").textContent = `${percent}%`;
  document.getElementById("heroRing").style.background = `conic-gradient(var(--coral) ${percent}%, #d8d1c5 ${percent}%`;
  document.getElementById("goalText").textContent = `복습 ${target}문제`;
  document.getElementById("goalBar").style.width = `${percent}%`;
}

function renderToday() {
  const list = document.getElementById("todayList");
  const items = dueQuestions().slice(0, 4);
  list.innerHTML = items.length ? items.map((q, i) => `
    <div class="today-item"><span class="number">${String(i + 1).padStart(2, "0")}</span><div><strong>${escapeHtml(q.question)}</strong><small>${escapeHtml(q.subject)}</small></div><span class="difficulty">${escapeHtml(q.difficulty)} 난이도</span></div>
  `).join("") : '<div class="empty-state">오늘 복습할 문제가 없습니다.</div>';
}

function renderSubjects() {
  const container = document.getElementById("subjectStats");
  const counts = questions.reduce((acc, q) => ((acc[q.subject] = (acc[q.subject] || 0) + 1), acc), {});
  const max = Math.max(1, ...Object.values(counts));
  container.innerHTML = Object.entries(counts).length ? Object.entries(counts).map(([subject, count]) => `
    <div class="subject-row"><span>${escapeHtml(subject)}</span><div class="bar"><i style="width:${count / max * 100}%"></i></div><span>${count}</span></div>
  `).join("") : '<div class="empty-state">등록된 과목이 없습니다.</div>';
}

function renderFilters() {
  const select = document.getElementById("subjectFilter");
  const current = select.value;
  const subjects = [...new Set(questions.map(q => q.subject))].sort();
  select.innerHTML = '<option value="">전체 과목</option>' + subjects.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");
  select.value = subjects.includes(current) ? current : "";
}

function renderQuestions() {
  const search = document.getElementById("searchInput").value.trim().toLowerCase();
  const subject = document.getElementById("subjectFilter").value;
  const status = document.getElementById("statusFilter").value;
  const filtered = questions.filter(q =>
    (!subject || q.subject === subject) &&
    (!status || q.status === status) &&
    (!search || [q.question, q.subject, q.answer, q.memo].join(" ").toLowerCase().includes(search))
  );
  const container = document.getElementById("questionsList");
  container.innerHTML = filtered.length ? filtered.map(q => `
    <article class="question-card">
      <div class="question-card-head"><span>${escapeHtml(q.subject)}</span><span>${q.status === "mastered" ? "완벽 이해" : "학습 중"} · ${escapeHtml(q.difficulty)}</span></div>
      <h3>${escapeHtml(q.question)}</h3>
      <p>${escapeHtml(q.answer)}</p>
      <div class="card-actions">
        ${q.status !== "mastered" ? `<button data-master="${q.id}">완벽 이해</button>` : ""}
        <button data-delete="${q.id}" class="delete">삭제</button>
      </div>
    </article>
  `).join("") : '<div class="empty-state">조건에 맞는 문제가 없습니다.</div>';
}

function prepareReview() {
  reviewQueue = dueQuestions();
  if (!reviewQueue.length) {
    document.getElementById("reviewEmpty").style.display = "grid";
    document.getElementById("reviewEmpty").textContent = "복습할 문제가 없습니다.";
    document.getElementById("reviewContent").hidden = true;
    return;
  }
  if (reviewIndex >= reviewQueue.length) reviewIndex = 0;
  document.getElementById("reviewEmpty").style.display = "none";
  document.getElementById("reviewContent").hidden = false;
  showReviewQuestion();
}

function showReviewQuestion() {
  const q = reviewQueue[reviewIndex];
  document.getElementById("reviewSubject").textContent = q.subject;
  document.getElementById("reviewCount").textContent = `${reviewIndex + 1} / ${reviewQueue.length}`;
  document.getElementById("reviewQuestion").textContent = q.question;
  document.getElementById("reviewAnswer").textContent = q.answer;
  document.getElementById("answerContent").hidden = true;
  document.getElementById("showAnswer").hidden = false;
  document.getElementById("reviewActions").hidden = true;
  document.getElementById("sessionCompleted").textContent = sessionCompleted;
}

function gradeQuestion(grade) {
  const q = reviewQueue[reviewIndex];
  const days = grade === "again" ? 0 : grade === "hard" ? 1 : Math.min(30, (q.interval || 1) * 2);
  q.interval = days || 1;
  q.due = grade === "again" ? new Date(Date.now() - 1000).toISOString() : new Date(Date.now() + days * 86400000).toISOString();
  if (grade === "good" && q.interval >= 8) q.status = "mastered";
  sessionCompleted++;
  save(false);
  renderStats();
  renderToday();
  renderSubjects();
  renderQuestions();
  renderFilters();
  reviewIndex++;
  if (reviewIndex < reviewQueue.length) showReviewQuestion();
  else prepareReview();
  showToast("복습 결과가 저장되었습니다.");
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1800);
}

document.querySelectorAll(".nav-item").forEach(btn => btn.addEventListener("click", () => switchView(btn.dataset.view)));
document.querySelectorAll("[data-go]").forEach(btn => btn.addEventListener("click", () => switchView(btn.dataset.go)));
document.getElementById("openAddModal").addEventListener("click", () => document.getElementById("questionModal").showModal());
document.getElementById("closeModal").addEventListener("click", () => document.getElementById("questionModal").close());
document.getElementById("questionForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  questions.unshift({
    id: `q-${Date.now()}`, question: data.get("question").trim(), subject: data.get("subject").trim(),
    difficulty: data.get("difficulty"), myAnswer: data.get("myAnswer").trim(), answer: data.get("answer").trim(),
    memo: data.get("memo").trim(), status: "learning", interval: 1, due: new Date().toISOString(), createdAt: new Date().toISOString()
  });
  event.currentTarget.reset();
  document.getElementById("questionModal").close();
  save();
  showToast("오답 문제가 추가되었습니다.");
});
document.getElementById("showAnswer").addEventListener("click", () => {
  document.getElementById("showAnswer").hidden = true;
  document.getElementById("answerContent").hidden = false;
  document.getElementById("reviewActions").hidden = false;
});
document.querySelectorAll("[data-grade]").forEach(btn => btn.addEventListener("click", () => gradeQuestion(btn.dataset.grade)));
["searchInput", "subjectFilter", "statusFilter"].forEach(id => document.getElementById(id).addEventListener(id === "searchInput" ? "input" : "change", renderQuestions));
document.getElementById("questionsList").addEventListener("click", event => {
  const masterId = event.target.dataset.master;
  const deleteId = event.target.dataset.delete;
  if (masterId) {
    const q = questions.find(item => item.id === masterId);
    if (q) q.status = "mastered";
  } else if (deleteId) {
    questions = questions.filter(item => item.id !== deleteId);
  } else return;
  save();
});

renderAll();
