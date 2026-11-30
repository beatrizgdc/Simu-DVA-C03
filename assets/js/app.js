(function() {
  "use strict";

  const STORAGE_KEYS = {
    ACTIVE_SESSION: "dva_c03_active_session_v1",
    HISTORY: "dva_c03_exam_history_v1",
    CUSTOM_PACKS: "dva_c03_custom_packs_v1"
  };

  const EXAM_DURATION_SEC = 160 * 60; // 160 minutes = 9600 seconds

  const EXAM_CATALOG = [
    { id: "exam-01", num: 1, title: "Simulado 01", focus: "Balanced full-blueprint baseline across Lambda, DynamoDB, API Gateway, IAM/KMS, Bedrock security, CI/CD, and X-Ray." },
    { id: "exam-02", num: 2, title: "Simulado 02", focus: "ECS/EKS/Fargate deployments, SQS/SNS/EventBridge patterns, Bedrock Guardrails, and CloudWatch Logs Insights." },
    { id: "exam-03", num: 3, title: "Simulado 03", focus: "DynamoDB GSIs/LSIs/transactions, ElastiCache & DAX, Kinesis Data Streams, and exponential backoff." },
    { id: "exam-04", num: 4, title: "Simulado 04", focus: "Cognito federation, STS AssumeRole, KMS envelope encryption, Bedrock AgentCore HITL & session isolation." },
    { id: "exam-05", num: 5, title: "Simulado 05", focus: "CodePipeline, CodeDeploy canary/blue-green hooks, SAM/CDK testing, ECR lifecycle, and AppConfig." },
    { id: "exam-06", num: 6, title: "Simulado 06", focus: "AWS X-Ray annotations/subsegments, Lambda Power Tuning & Provisioned Concurrency, RDS Proxy." },
    { id: "exam-07", num: 7, title: "Simulado 07", focus: "API Gateway VTL/validation, Kinesis enhanced fan-out, Kiro spec-driven dev, and S3/CloudFront presigned URLs." },
    { id: "exam-08", num: 8, title: "Simulado 08", focus: "Cross-account permissions, VPC Lambda networking, partial batch failures, and CloudFormation rollbacks." },
    { id: "exam-09", num: 9, title: "Simulado 09", focus: "Secrets Manager rotation, PrivateLink for Bedrock, PII/PHI redaction, and ACM/Private CA." },
    { id: "exam-10", num: 10, title: "Simulado 10", focus: "Comprehensive high-rigor synthesis of all 4 DVA-C03 domains and 2026 AI developer workflows." }
  ];

  const DOMAINS = [
    { name: "Domain 1: Development with AWS Services", weight: "30%", scoredTarget: 15 },
    { name: "Domain 2: Security", weight: "26%", scoredTarget: 13 },
    { name: "Domain 3: Testing and Deployment", weight: "22%", scoredTarget: 11 },
    { name: "Domain 4: Troubleshooting and Optimization", weight: "22%", scoredTarget: 11 }
  ];

  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function setsEqual(arrA, arrB) {
    const a = Array.from(new Set(arrA || []));
    const b = Array.from(new Set(arrB || []));
    if (a.length !== b.length) return false;
    const setB = new Set(b);
    return a.every(x => setB.has(x));
  }

  function formatDuration(totalSec) {
    const sec = Math.max(0, Math.floor(totalSec));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map(v => String(v).padStart(2, "0")).join(":");
  }

  const App = {
    state: {
      view: "dashboard", // dashboard | exam | results
      session: null,
      lastResult: null,
      reviewFilter: "all",
      timerInterval: null
    },

    init() {
      this.restoreCustomPacks();
      const savedSession = this.loadJSON(STORAGE_KEYS.ACTIVE_SESSION, null);
      if (savedSession && window.DVA_C03_EXAMS[savedSession.examId]) {
        this.state.session = savedSession;
        if (savedSession.mode === "simulation") {
          const remaining = this.getRemainingSeconds(savedSession);
          if (remaining <= 0) {
            this.submitExam(true);
            return;
          }
          this.state.view = "exam";
          this.startTimerLoop();
        } else {
          this.state.view = "exam";
        }
      }
      this.render();
    },

    loadJSON(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        return fallback;
      }
    },

    saveJSON(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        console.warn("localStorage save failed:", e);
      }
    },

    restoreCustomPacks() {
      const packs = this.loadJSON(STORAGE_KEYS.CUSTOM_PACKS, {});
      Object.values(packs).forEach(p => {
        if (p && p.examId && !window.DVA_C03_EXAMS[p.examId]) {
          window.DVA_C03_EXAMS[p.examId] = p;
        }
      });
    },

    handleFileImport(event) {
      const files = Array.from(event.target.files || []);
      if (!files.length) return;
      let loadedCount = 0;
      files.forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const text = e.target.result;
          try {
            if (file.name.endsWith(".json")) {
              const obj = JSON.parse(text);
              if (obj && obj.examId && Array.isArray(obj.questions)) {
                window.registerDvaExam(obj);
                const packs = this.loadJSON(STORAGE_KEYS.CUSTOM_PACKS, {});
                packs[obj.examId] = obj;
                this.saveJSON(STORAGE_KEYS.CUSTOM_PACKS, packs);
                loadedCount++;
              }
            } else {
              const fn = new Function(text);
              fn();
              const packs = this.loadJSON(STORAGE_KEYS.CUSTOM_PACKS, {});
              Object.keys(window.DVA_C03_EXAMS).forEach(id => {
                packs[id] = window.DVA_C03_EXAMS[id];
              });
              this.saveJSON(STORAGE_KEYS.CUSTOM_PACKS, packs);
              loadedCount++;
            }
            this.showToast("Loaded exam pack: " + file.name);
            this.render();
          } catch (err) {
            this.showToast("Error loading " + file.name + ": " + err.message, true);
          }
        };
        reader.readAsText(file);
      });
      event.target.value = "";
    },

    showToast(msg, urgent = false) {
      const container = document.getElementById("toastContainer");
      const el = document.createElement("div");
      el.className = "toast" + (urgent ? " urgent" : "");
      el.innerHTML = `<span>${escapeHtml(msg)}</span><button style="background:none;border:none;color:#fff;font-weight:bold;cursor:pointer;" onclick="this.parentElement.remove()">✕</button>`;
      container.appendChild(el);
      setTimeout(() => { if (el.parentElement) el.remove(); }, 8000);
    },

    openModal(title, message, onConfirm) {
      document.getElementById("modalTitle").textContent = title;
      document.getElementById("modalMessage").textContent = message;
      const btn = document.getElementById("modalConfirmBtn");
      btn.onclick = () => {
        this.closeModal();
        onConfirm();
      };
      document.getElementById("confirmModal").classList.add("open");
    },

    closeModal() {
      document.getElementById("confirmModal").classList.remove("open");
    },

    goHome() {
      this.stopTimerLoop();
      this.state.view = "dashboard";
      this.render();
    },

    getHistory() {
      return this.loadJSON(STORAGE_KEYS.HISTORY, []);
    },

    startExam(examId, mode) {
      const exam = window.DVA_C03_EXAMS[examId];
      if (!exam || !Array.isArray(exam.questions) || exam.questions.length === 0) {
        this.showToast("This exam pack has not been loaded yet.", true);
        return;
      }

      const doStart = () => {
        this.stopTimerLoop();
        // Randomize question order and option order once per attempt, preserving stable IDs
        const shuffledQuestions = shuffleArray(exam.questions).map(q => {
          const origKeys = Object.keys(q.options);
          const shuffledOrigKeys = shuffleArray(origKeys);
          return {
            qid: q.id,
            optionOrder: shuffledOrigKeys // e.g., ["C", "A", "D", "B"] mapped to display A, B, C, D
          };
        });

        const session = {
          attemptId: "att-" + Date.now(),
          examId: examId,
          mode: mode, // "study" | "simulation"
          startedAt: Date.now(),
          durationSec: EXAM_DURATION_SEC,
          currentIndex: 0,
          questionOrder: shuffledQuestions,
          answers: {},      // qid -> array of original option keys e.g. ["B"]
          submitted: {},    // qid -> boolean (used in study mode)
          marked: {},       // qid -> boolean
          warned15: false,
          warned5: false
        };

        this.state.session = session;
        this.saveJSON(STORAGE_KEYS.ACTIVE_SESSION, session);
        this.state.view = "exam";
        if (mode === "simulation") {
          this.startTimerLoop();
        }
        this.render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };

      if (this.state.session) {
        this.openModal(
          "Replace Active Exam Session?",
          "You currently have an in-progress attempt. Starting a new attempt will overwrite your active session progress.",
          doStart
        );
      } else {
        doStart();
      }
    },

    resumeActiveSession() {
      const s = this.loadJSON(STORAGE_KEYS.ACTIVE_SESSION, null);
      if (!s) return;
      this.state.session = s;
      this.state.view = "exam";
      if (s.mode === "simulation") {
        if (this.getRemainingSeconds(s) <= 0) {
          this.submitExam(true);
          return;
        }
        this.startTimerLoop();
      }
      this.render();
    },

    getRemainingSeconds(session) {
      if (!session) return EXAM_DURATION_SEC;
      const elapsedSec = Math.floor((Date.now() - session.startedAt) / 1000);
      return Math.max(0, session.durationSec - elapsedSec);
    },

    startTimerLoop() {
      this.stopTimerLoop();
      this.state.timerInterval = setInterval(() => {
        const s = this.state.session;
        if (!s || s.mode !== "simulation" || this.state.view !== "exam") return;
        const rem = this.getRemainingSeconds(s);

        const timerEl = document.getElementById("examTimerDisplay");
        const timerBox = document.getElementById("examTimerBox");
        if (timerEl) timerEl.textContent = formatDuration(rem);
        if (timerBox) {
          timerBox.classList.toggle("warn-15", rem <= 900 && rem > 300);
          timerBox.classList.toggle("warn-5", rem <= 300);
        }

        if (rem <= 900 && rem > 300 && !s.warned15) {
          s.warned15 = true;
          this.saveJSON(STORAGE_KEYS.ACTIVE_SESSION, s);
          this.showToast("15 Minutes Remaining: Review flagged questions and ensure all items are answered.", true);
        }
        if (rem <= 300 && rem > 0 && !s.warned5) {
          s.warned5 = true;
          this.saveJSON(STORAGE_KEYS.ACTIVE_SESSION, s);
          this.showToast("5 Minutes Remaining: The exam will automatically submit when the clock reaches 00:00:00.", true);
        }
        if (rem <= 0) {
          this.stopTimerLoop();
          this.showToast("Time expired! Automatically submitting your exam...", true);
          this.submitExam(true);
        }
      }, 500);
    },

    stopTimerLoop() {
      if (this.state.timerInterval) {
        clearInterval(this.state.timerInterval);
        this.state.timerInterval = null;
      }
    },

    getQuestionMap(examId) {
      const exam = window.DVA_C03_EXAMS[examId];
      const map = {};
      if (exam && exam.questions) {
        exam.questions.forEach(q => { map[q.id] = q; });
      }
      return map;
    },

    toggleOption(qid, origOptKey, qType) {
      const s = this.state.session;
      if (!s) return;
      if (s.mode === "study" && s.submitted[qid]) return; // Prevent duplicate submission in Study Mode

      const current = s.answers[qid] ? s.answers[qid].slice() : [];
      if (qType === "single") {
        s.answers[qid] = [origOptKey];
      } else {
        const idx = current.indexOf(origOptKey);
        if (idx >= 0) current.splice(idx, 1);
        else current.push(origOptKey);
        s.answers[qid] = current;
      }
      this.saveJSON(STORAGE_KEYS.ACTIVE_SESSION, s);
      this.render();
    },

    submitStudyAnswer(qid) {
      const s = this.state.session;
      if (!s || s.mode !== "study") return;
      const ans = s.answers[qid] || [];
      if (ans.length === 0) {
        this.showToast("Please select at least one answer option before checking.");
        return;
      }
      if (s.submitted[qid]) return; // Prevent duplicate submission
      s.submitted[qid] = true;
      this.saveJSON(STORAGE_KEYS.ACTIVE_SESSION, s);
      this.render();
    },

    toggleMark(qid) {
      const s = this.state.session;
      if (!s) return;
      s.marked[qid] = !s.marked[qid];
      this.saveJSON(STORAGE_KEYS.ACTIVE_SESSION, s);
      this.render();
    },

    goToQuestion(index) {
      const s = this.state.session;
      if (!s) return;
      if (index >= 0 && index < s.questionOrder.length) {
        s.currentIndex = index;
        this.saveJSON(STORAGE_KEYS.ACTIVE_SESSION, s);
        this.render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },

    confirmFinishExam() {
      const s = this.state.session;
      if (!s) return;
      const total = s.questionOrder.length;
      const answeredCount = s.questionOrder.filter(item => (s.answers[item.qid] || []).length > 0).length;
      const unanswered = total - answeredCount;
      const msg = unanswered > 0
        ? `You have ${unanswered} unanswered question(s) out of ${total}. Unanswered questions are scored as incorrect. Submit now?`
        : `You have answered all ${total} questions. Are you ready to submit and view your complete results and explanations?`;
      this.openModal("Submit Exam for Grading?", msg, () => this.submitExam(false));
    },

    submitExam(autoExpired = false) {
      const s = this.state.session;
      if (!s) return;
      this.stopTimerLoop();

      const exam = window.DVA_C03_EXAMS[s.examId];
      const qMap = this.getQuestionMap(s.examId);
      const timeSpentSec = Math.min(s.durationSec, Math.max(1, Math.floor((Date.now() - s.startedAt) / 1000)));

      let totalCorrect = 0;
      let totalIncorrect = 0;
      let totalUnanswered = 0;
      let scoredTotal = 0;
      let scoredCorrect = 0;

      const domainStats = {};
      DOMAINS.forEach(d => {
        domainStats[d.name] = {
          name: d.name,
          weight: d.weight,
          totalAll: 0,
          correctAll: 0,
          totalScored: 0,
          correctScored: 0
        };
      });

      const items = s.questionOrder.map((entry, idx) => {
        const q = qMap[entry.qid];
        const userAns = s.answers[q.id] || [];
        const isAnswered = userAns.length > 0;
        const isCorrect = isAnswered && setsEqual(userAns, q.correctAnswers);

        if (!isAnswered) totalUnanswered++;
        else if (isCorrect) totalCorrect++;
        else totalIncorrect++;

        if (q.scored) {
          scoredTotal++;
          if (isCorrect) scoredCorrect++;
        }

        if (!domainStats[q.domain]) {
          domainStats[q.domain] = { name: q.domain, weight: "", totalAll: 0, correctAll: 0, totalScored: 0, correctScored: 0 };
        }
        domainStats[q.domain].totalAll++;
        if (isCorrect) domainStats[q.domain].correctAll++;
        if (q.scored) {
          domainStats[q.domain].totalScored++;
          if (isCorrect) domainStats[q.domain].correctScored++;
        }

        return {
          index: idx + 1,
          question: q,
          optionOrder: entry.optionOrder,
          userAnswers: userAns,
          isAnswered,
          isCorrect,
          isMarked: !!s.marked[q.id]
        };
      });

      const scoredPct = scoredTotal > 0 ? Math.round((scoredCorrect / scoredTotal) * 1000) / 10 : 0;
      const overallPct = items.length > 0 ? Math.round((totalCorrect / items.length) * 1000) / 10 : 0;

      const resultRecord = {
        attemptId: s.attemptId,
        examId: s.examId,
        examTitle: exam ? exam.title : s.examId,
        mode: s.mode,
        completedAt: new Date().toISOString(),
        autoExpired,
        timeSpentSec,
        totalQuestions: items.length,
        totalCorrect,
        totalIncorrect,
        totalUnanswered,
        scoredTotal,
        scoredCorrect,
        scoredPct,
        overallPct,
        domainStats: Object.values(domainStats),
        items
      };

      // Save lightweight summary in history
      const history = this.getHistory();
      history.unshift({
        attemptId: resultRecord.attemptId,
        examId: resultRecord.examId,
        mode: resultRecord.mode,
        completedAt: resultRecord.completedAt,
        timeSpentSec: resultRecord.timeSpentSec,
        scoredCorrect: resultRecord.scoredCorrect,
        scoredTotal: resultRecord.scoredTotal,
        scoredPct: resultRecord.scoredPct,
        overallPct: resultRecord.overallPct
      });
      this.saveJSON(STORAGE_KEYS.HISTORY, history.slice(0, 100));

      localStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION);
      this.state.session = null;
      this.state.lastResult = resultRecord;
      this.state.reviewFilter = "all";
      this.state.view = "results";
      this.render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    setReviewFilter(filter) {
      this.state.reviewFilter = filter;
      this.render();
    },

    render() {
      const root = document.getElementById("appRoot");
      if (this.state.view === "exam" && this.state.session) {
        root.innerHTML = this.renderExamView();
      } else if (this.state.view === "results" && this.state.lastResult) {
        root.innerHTML = this.renderResultsView();
      } else {
        root.innerHTML = this.renderDashboardView();
      }
    },

    renderDashboardView() {
      const history = this.getHistory();
      const loadedExams = Object.values(window.DVA_C03_EXAMS);
      const totalLoadedQuestions = loadedExams.reduce((acc, ex) => acc + (ex.questions ? ex.questions.length : 0), 0);
      const avgScored = history.length
        ? Math.round((history.reduce((a, h) => a + h.scoredPct, 0) / history.length) * 10) / 10
        : null;
      const bestOverall = history.length
        ? Math.max(...history.map(h => h.scoredPct))
        : null;

      let activeHtml = "";
      if (this.state.session) {
        const s = this.state.session;
        const answered = s.questionOrder.filter(x => (s.answers[x.qid] || []).length > 0).length;
        const modeLabel = s.mode === "simulation" ? "Exam Simulation Mode" : "Study Mode";
        activeHtml = `
          <div class="resume-banner">
            <div>
              <strong>In-Progress Session Detected:</strong> ${escapeHtml(s.examId.toUpperCase())} (${modeLabel}) —
              Question ${s.currentIndex + 1} of ${s.questionOrder.length} (${answered} answered)
            </div>
            <div style="display:flex;gap:10px;">
              <button class="btn btn-primary btn-sm" onclick="App.resumeActiveSession()">Resume Session</button>
              <button class="btn btn-secondary btn-sm" onclick="App.openModal('Discard Session?','Discard your active in-progress session?', () => { localStorage.removeItem('${STORAGE_KEYS.ACTIVE_SESSION}'); App.state.session = null; App.render(); })">Discard</button>
            </div>
          </div>
        `;
      }

      const cardsHtml = EXAM_CATALOG.map(meta => {
        const loaded = window.DVA_C03_EXAMS[meta.id];
        const qList = loaded && Array.isArray(loaded.questions) ? loaded.questions : [];
        const isReady = qList.length > 0;

        let easy = 0, med = 0, hard = 0, multi = 0;
        qList.forEach(q => {
          if (q.difficulty === "Easy") easy++;
          else if (q.difficulty === "Medium") med++;
          else if (q.difficulty === "Hard") hard++;
          if (q.type === "multiple") multi++;
        });

        const total = qList.length || 65;
        const easyPct = isReady ? Math.round((easy / total) * 100) : 20;
        const medPct = isReady ? Math.round((med / total) * 100) : 50;
        const hardPct = isReady ? Math.max(0, 100 - easyPct - medPct) : 30;

        const examAttempts = history.filter(h => h.examId === meta.id);
        const bestScore = examAttempts.length ? Math.max(...examAttempts.map(a => a.scoredPct)) + "%" : "—";
        const latestScore = examAttempts.length ? examAttempts[0].scoredPct + "%" : "—";

        return `
          <div class="exam-card ${isReady ? "" : "unavailable"}">
            <div>
              <div class="exam-card-head">
                <div>
                  <div class="exam-num">Practice Exam ${meta.num} • ${total} Questions</div>
                  <div class="exam-title">${escapeHtml(meta.title)}</div>
                </div>
                <span class="badge ${isReady ? "badge-ready" : "badge-pending"}">
                  ${isReady ? "Loaded (" + total + " Qs)" : "Pending Pack"}
                </span>
              </div>
              <p class="exam-meta">${escapeHtml(meta.focus)}</p>
              <div class="diff-strip" title="Difficulty Distribution">
                <div class="diff-seg-easy" style="width:${easyPct}%"></div>
                <div class="diff-seg-med" style="width:${medPct}%"></div>
                <div class="diff-seg-hard" style="width:${hardPct}%"></div>
              </div>
              <div class="diff-legend">
                <span>Easy: ${isReady ? easy + " (" + easyPct + "%)" : "20%"}</span>
                <span>Medium: ${isReady ? med + " (" + medPct + "%)" : "50%"}</span>
                <span>Hard: ${isReady ? hard + " (" + hardPct + "%)" : "30%"}</span>
              </div>
              <div class="exam-stats-row">
                <div>
                  <div class="stat-mini-label">Attempts</div>
                  <div class="stat-mini-val">${examAttempts.length}</div>
                </div>
                <div>
                  <div class="stat-mini-label">Best Scored</div>
                  <div class="stat-mini-val">${bestScore}</div>
                </div>
                <div>
                  <div class="stat-mini-label">Latest Scored</div>
                  <div class="stat-mini-val">${latestScore}</div>
                </div>
              </div>
            </div>
            <div class="exam-actions">
              <button class="btn btn-teal" ${isReady ? "" : "disabled"} onclick="App.startExam('${meta.id}', 'study')">
                Study Mode
              </button>
              <button class="btn btn-primary" ${isReady ? "" : "disabled"} onclick="App.startExam('${meta.id}', 'simulation')">
                Exam Simulation
              </button>
            </div>
          </div>
        `;
      }).join("");

      return `
        <section class="hero-banner">
          <div class="hero-text">
            <h1>AWS Certified Developer – Associate (DVA-C03) Exam Simulator</h1>
            <p>Full-fidelity certification practice aligned with the 2026 DVA-C03 Exam Guide—including AI-assisted development (Kiro), Amazon Bedrock & AgentCore security, serverless architectures, containers, and observability.</p>
            <div class="hero-pills">
              <span class="pill">65 Questions / Exam (50 Scored + 15 Unscored)</span>
              <span class="pill">160-Minute Official Timer</span>
              <span class="pill">Single & Multiple Response</span>
              <span class="pill">Full Per-Option Explanations</span>
              <span class="pill">100% Offline Local Storage</span>
            </div>
          </div>
        </section>

        ${activeHtml}

        <section class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">Loaded Question Bank</div>
            <div class="kpi-value">${totalLoadedQuestions} <span style="font-size:15px;font-weight:600;color:var(--text-muted)">/ 650</span></div>
            <div class="kpi-sub">${loadedExams.length} of 10 practice exams ready</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Completed Attempts</div>
            <div class="kpi-value">${history.length}</div>
            <div class="kpi-sub">Across Study & Simulation modes</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Average Scored Accuracy</div>
            <div class="kpi-value">${avgScored !== null ? avgScored + "%" : "—"}</div>
            <div class="kpi-sub">Calculated on 50 scored items/exam</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Best Scored Accuracy</div>
            <div class="kpi-value">${bestOverall !== null ? bestOverall + "%" : "—"}</div>
            <div class="kpi-sub">Official passing benchmark: 720 / 1000</div>
          </div>
        </section>

        <section class="blueprint-bar">
          <div class="blueprint-header">
            <h2>Official DVA-C03 (2026) Content Domain Weighting</h2>
            <span style="font-size:12.5px;color:var(--text-muted);">50 scored questions follow exact domain weights; 15 unscored pretest questions are distributed across domains</span>
          </div>
          <div class="domain-chips">
            ${DOMAINS.map(d => `
              <div class="domain-chip">
                <div class="domain-chip-top">
                  <span>${escapeHtml(d.name)}</span>
                  <span style="color:var(--aws-orange)">${d.weight}</span>
                </div>
                <div class="domain-chip-sub">~${d.scoredTarget} scored questions per exam</div>
              </div>
            `).join("")}
          </div>
        </section>

        <div class="section-title">
          <span>Practice Examinations (10-Exam Suite)</span>
          <span style="font-size:13px;font-weight:500;color:var(--text-muted);">Questions & answer options are randomized on every new attempt</span>
        </div>

        <section class="exam-grid">
          ${cardsHtml}
        </section>
      `;
    },

    renderExamView() {
      const s = this.state.session;
      const qMap = this.getQuestionMap(s.examId);
      const total = s.questionOrder.length;
      const idx = s.currentIndex;
      const entry = s.questionOrder[idx];
      const q = qMap[entry.qid];

      const answeredCount = s.questionOrder.filter(x => (s.answers[x.qid] || []).length > 0).length;
      const progressPct = Math.round((answeredCount / total) * 100);
      const userAns = s.answers[q.id] || [];
      const isStudySubmitted = s.mode === "study" && !!s.submitted[q.id];
      const isMulti = q.type === "multiple";

      // Display letters A, B, C, D, E... mapped to randomized original option keys
      const displayLetters = ["A", "B", "C", "D", "E", "F"];
      const optionsHtml = entry.optionOrder.map((origKey, optIdx) => {
        const dispLetter = displayLetters[optIdx];
        const checked = userAns.includes(origKey);
        const isCorrectOpt = q.correctAnswers.includes(origKey);

        let extraClass = "";
        if (isStudySubmitted) {
          extraClass += " locked";
          if (isCorrectOpt) extraClass += " correct-reveal";
          else if (checked && !isCorrectOpt) extraClass += " incorrect-reveal";
        } else if (checked) {
          extraClass += " selected";
        }

        return `
          <label class="option-item ${extraClass}">
            <input
              type="${isMulti ? "checkbox" : "radio"}"
              name="q_opt_${escapeHtml(q.id)}"
              ${checked ? "checked" : ""}
              ${isStudySubmitted ? "disabled" : ""}
              onchange="App.toggleOption('${escapeHtml(q.id)}', '${escapeHtml(origKey)}', '${q.type}')"
            />
            <span class="option-letter">${dispLetter}.</span>
            <span class="option-text">${escapeHtml(q.options[origKey])}</span>
          </label>
        `;
      }).join("");

      // Study mode immediate explanation
      let explanationHtml = "";
      if (isStudySubmitted) {
        const isUserRight = setsEqual(userAns, q.correctAnswers);
        const correctDispLetters = entry.optionOrder
          .map((origKey, i) => q.correctAnswers.includes(origKey) ? displayLetters[i] : null)
          .filter(Boolean)
          .join(", ");

        const optExpCards = entry.optionOrder.map((origKey, i) => {
          const dispLetter = displayLetters[i];
          const ok = q.correctAnswers.includes(origKey);
          return `
            <div class="exp-opt-card ${ok ? "is-correct" : "is-incorrect"}">
              <div class="exp-opt-head ${ok ? "ok" : "no"}">
                Option ${dispLetter} – ${ok ? "Correct" : "Incorrect"}
              </div>
              <div>${escapeHtml(q.explanations[origKey])}</div>
            </div>
          `;
        }).join("");

        explanationHtml = `
          <div class="explanation-panel">
            <div class="exp-banner ${isUserRight ? "pass" : "fail"}">
              <span>${isUserRight ? "✓ Correct Answer" : "✕ Incorrect Answer"} — Correct choice: ${correctDispLetters}</span>
              <span style="font-size:12px;">Skill: ${escapeHtml(q.skill)}</span>
            </div>
            <div class="exp-general">
              <strong>General Explanation</strong>
              <div>${escapeHtml(q.generalExplanation)}</div>
            </div>
            <div class="exp-opt-list">
              ${optExpCards}
            </div>
          </div>
        `;
      }

      // Navigator grid cells
      const gridCellsHtml = s.questionOrder.map((item, i) => {
        const itemQ = qMap[item.qid];
        const hasAns = (s.answers[item.qid] || []).length > 0;
        const isCurrent = i === idx;
        const isMarked = !!s.marked[item.qid];
        let cls = "q-cell";
        if (s.mode === "study" && s.submitted[item.qid]) {
          cls += setsEqual(s.answers[item.qid], itemQ.correctAnswers) ? " study-correct" : " study-wrong";
        } else if (hasAns) {
          cls += " answered";
        }
        if (isCurrent) cls += " current";
        if (isMarked) cls += " marked";
        return `<button class="${cls}" onclick="App.goToQuestion(${i})">${i + 1}</button>`;
      }).join("");

      const remSec = this.getRemainingSeconds(s);
      const timerHtml = s.mode === "simulation"
        ? `<div class="timer-box ${remSec <= 300 ? "warn-5" : remSec <= 900 ? "warn-15" : ""}" id="examTimerBox">
             <span>⏱</span>
             <span id="examTimerDisplay">${formatDuration(remSec)}</span>
           </div>`
        : `<span class="badge badge-domain">Study Mode • Untimed Immediate Feedback</span>`;

      return `
        <div class="exam-header-bar">
          <div>
            <strong style="font-size:15px;">${escapeHtml(s.examId.toUpperCase())}</strong>
            <span style="color:var(--text-muted);font-size:13px;margin-left:8px;">Question ${idx + 1} of ${total}</span>
          </div>

          <div class="progress-wrap">
            <div class="progress-label">
              <span>Completion Progress</span>
              <span>${answeredCount} / ${total} Answered (${progressPct}%)</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${progressPct}%"></div>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:10px;">
            ${timerHtml}
            <button class="btn btn-danger btn-sm" onclick="App.confirmFinishExam()">Finish & Grade</button>
          </div>
        </div>

        <div class="exam-workspace">
          <div class="question-panel">
            <div class="q-meta-bar">
              <span class="q-number-label">Question ${idx + 1} of ${total}</span>
              <div class="q-tags">
                <span class="badge badge-domain">${escapeHtml(q.domain)}</span>
                <span class="badge badge-diff-${escapeHtml(q.difficulty)}">${escapeHtml(q.difficulty)}</span>
              </div>
            </div>

            <div class="q-stem">${escapeHtml(q.question)}</div>

            <div class="q-instruction">
              ${isMulti ? "Multiple-Response: Select ALL options that apply." : "Single-Choice: Select ONE best answer."}
            </div>

            <div class="options-list">
              ${optionsHtml}
            </div>

            <div class="q-footer-nav">
              <div class="nav-group">
                <button class="btn btn-secondary" ${idx === 0 ? "disabled" : ""} onclick="App.goToQuestion(${idx - 1})">
                  ← Previous
                </button>
                <button class="btn btn-secondary" onclick="App.toggleMark('${escapeHtml(q.id)}')">
                  ${s.marked[q.id] ? "★ Marked for Review" : "☆ Mark for Review"}
                </button>
              </div>

              <div class="nav-group">
                ${s.mode === "study" && !isStudySubmitted ? `
                  <button class="btn btn-teal" onclick="App.submitStudyAnswer('${escapeHtml(q.id)}')">
                    Check Answer
                  </button>
                ` : ""}
                ${idx < total - 1 ? `
                  <button class="btn btn-primary" onclick="App.goToQuestion(${idx + 1})">
                    Next →
                  </button>
                ` : `
                  <button class="btn btn-primary" onclick="App.confirmFinishExam()">
                    Submit Exam →
                  </button>
                `}
              </div>
            </div>

            ${explanationHtml}
          </div>

          <aside class="nav-sidebar">
            <h3>Question Navigator</h3>
            <div class="nav-legend">
              <span><i class="legend-dot" style="background:var(--aws-teal-soft);border:1px solid var(--aws-teal);"></i>Answered</span>
              <span><i class="legend-dot" style="background:#fff;border:1px solid var(--border-color);"></i>Unanswered</span>
              <span><i class="legend-dot" style="background:var(--marked);"></i>Marked</span>
              <span><i class="legend-dot" style="border:2px solid var(--aws-orange);"></i>Current</span>
            </div>
            <div class="q-grid">
              ${gridCellsHtml}
            </div>
            <button class="btn btn-primary" style="width:100%;" onclick="App.confirmFinishExam()">
              Submit & View Results
            </button>
          </aside>
        </div>
      `;
    },

    renderResultsView() {
      const r = this.state.lastResult;
      const passedBenchmark = r.scoredPct >= 72.0;
      const displayLetters = ["A", "B", "C", "D", "E", "F"];

      const domainBarsHtml = r.domainStats.map(d => {
        const scoredRate = d.totalScored > 0 ? Math.round((d.correctScored / d.totalScored) * 100) : 0;
        const allRate = d.totalAll > 0 ? Math.round((d.correctAll / d.totalAll) * 100) : 0;
        return `
          <div class="domain-bar-row">
            <div class="domain-bar-top">
              <span>${escapeHtml(d.name)} ${d.weight ? "(" + d.weight + ")" : ""}</span>
              <span>Scored: ${d.correctScored}/${d.totalScored} (${scoredRate}%) • All: ${d.correctAll}/${d.totalAll} (${allRate}%)</span>
            </div>
            <div class="domain-bar-track">
              <div class="domain-bar-fill" style="width:${scoredRate}%"></div>
            </div>
          </div>
        `;
      }).join("");

      const filteredItems = r.items.filter(item => {
        if (this.state.reviewFilter === "incorrect") return !item.isCorrect;
        if (this.state.reviewFilter === "correct") return item.isCorrect;
        if (this.state.reviewFilter === "marked") return item.isMarked;
        if (this.state.reviewFilter === "scored") return item.question.scored;
        return true;
      });

      const reviewHtml = filteredItems.map(item => {
        const q = item.question;
        const userLetters = item.optionOrder
          .map((origKey, i) => item.userAnswers.includes(origKey) ? displayLetters[i] : null)
          .filter(Boolean)
          .join(", ") || "Unanswered";
        const correctLetters = item.optionOrder
          .map((origKey, i) => q.correctAnswers.includes(origKey) ? displayLetters[i] : null)
          .filter(Boolean)
          .join(", ");

        const optionsReview = item.optionOrder.map((origKey, i) => {
          const letter = displayLetters[i];
          const isCorr = q.correctAnswers.includes(origKey);
          const isUser = item.userAnswers.includes(origKey);
          return `
            <div class="exp-opt-card ${isCorr ? "is-correct" : "is-incorrect"}">
              <div class="exp-opt-head ${isCorr ? "ok" : "no"}">
                Option ${letter} – ${isCorr ? "Correct" : "Incorrect"} ${isUser ? "(Your Selection)" : ""}
              </div>
              <div style="font-weight:600;margin-bottom:4px;">${escapeHtml(q.options[origKey])}</div>
              <div style="color:var(--text-secondary);">${escapeHtml(q.explanations[origKey])}</div>
            </div>
          `;
        }).join("");

        return `
          <div class="review-card">
            <div class="q-meta-bar">
              <div>
                <strong>Question #${item.index}</strong>
                <span class="badge ${item.isCorrect ? "badge-ready" : "badge-diff-Hard"}" style="margin-left:8px;">
                  ${item.isCorrect ? "✓ Correct" : item.isAnswered ? "✕ Incorrect" : "— Unanswered"}
                </span>
                <span class="badge badge-pending" style="margin-left:6px;">
                  ${q.scored ? "Scored Item" : "Unscored Pretest Item"}
                </span>
                ${item.isMarked ? `<span class="badge" style="background:var(--marked-bg);color:var(--marked);margin-left:6px;">★ Marked</span>` : ""}
              </div>
              <div class="q-tags">
                <span class="badge badge-domain">${escapeHtml(q.domain)}</span>
                <span class="badge badge-diff-${escapeHtml(q.difficulty)}">${escapeHtml(q.difficulty)}</span>
              </div>
            </div>

            <div class="q-stem">${escapeHtml(q.question)}</div>

            <div style="font-size:13.5px;margin-bottom:12px;">
              <strong>Your Selection:</strong> ${escapeHtml(userLetters)} &nbsp;|&nbsp;
              <strong>Correct Answer:</strong> <span style="color:var(--success);font-weight:700;">${escapeHtml(correctLetters)}</span> &nbsp;|&nbsp;
              <span style="color:var(--text-muted);">ID: ${escapeHtml(q.id)} (${escapeHtml(q.skill)})</span>
            </div>

            <div class="exp-general">
              <strong>General Explanation</strong>
              <div>${escapeHtml(q.generalExplanation)}</div>
            </div>

            <div class="exp-opt-list">
              ${optionsReview}
            </div>
          </div>
        `;
      }).join("");

      return `
        <section class="results-hero">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:14px;">
            <div>
              <span class="badge ${passedBenchmark ? "badge-ready" : "badge-diff-Hard"}">
                ${passedBenchmark ? "BENCHMARK MET (≥ 72% SCORED)" : "BELOW BENCHMARK (< 72% SCORED)"}
              </span>
              <h1 style="font-size:22px;margin-top:8px;">${escapeHtml(r.examTitle)}</h1>
              <p style="font-size:13.5px;color:var(--text-secondary);">
                Mode: ${r.mode === "simulation" ? "Exam Simulation Mode" : "Study Mode"} • Time Spent: ${formatDuration(r.timeSpentSec)}
                ${r.autoExpired ? " (Auto-submitted at time limit)" : ""}
              </p>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button class="btn btn-secondary" onclick="App.goHome()">← Back to Dashboard</button>
              <button class="btn btn-primary" onclick="App.startExam('${escapeHtml(r.examId)}', '${escapeHtml(r.mode)}')">Retake Exam</button>
            </div>
          </div>

          <div class="score-cards-row">
            <div class="score-box ${passedBenchmark ? "primary-pass" : "primary-fail"}">
              <div class="kpi-label">Primary Scored Accuracy (50 Items)</div>
              <div class="kpi-value">${r.scoredPct}%</div>
              <div class="kpi-sub">${r.scoredCorrect} / ${r.scoredTotal} scored questions correct (Ref. Passing: 720/1000)</div>
            </div>
            <div class="score-box">
              <div class="kpi-label">Overall Accuracy (All 65 Items)</div>
              <div class="kpi-value">${r.overallPct}%</div>
              <div class="kpi-sub">${r.totalCorrect} / ${r.totalQuestions} total questions correct</div>
            </div>
            <div class="score-box">
              <div class="kpi-label">Response Breakdown</div>
              <div class="kpi-value" style="font-size:22px;">
                <span style="color:var(--success)">${r.totalCorrect} ✓</span> &nbsp;
                <span style="color:var(--danger)">${r.totalIncorrect} ✕</span> &nbsp;
                <span style="color:var(--text-muted)">${r.totalUnanswered} —</span>
              </div>
              <div class="kpi-sub">Correct • Incorrect • Unanswered</div>
            </div>
            <div class="score-box">
              <div class="kpi-label">Time Spent</div>
              <div class="kpi-value" style="font-size:24px;">${formatDuration(r.timeSpentSec)}</div>
              <div class="kpi-sub">Out of 02:40:00 (160 minutes)</div>
            </div>
          </div>

          <div class="disclaimer-note">
            <strong>Scoring Notice:</strong> The official AWS Certified Developer – Associate (DVA-C03) exam uses a compensatory scaled scoring model (100–1,000, passing score 720) across 50 scored questions, while 15 unscored pretest questions do not count toward your score. Raw practice percentages shown here are diagnostic indicators and do not directly convert to an official AWS scaled score or guarantee exam passage.
          </div>
        </section>

        <section class="blueprint-bar">
          <div class="blueprint-header">
            <h2>Performance by Content Domain</h2>
          </div>
          ${domainBarsHtml}
        </section>

        <div class="section-title">
          <span>Question-by-Question Review & Explanations (${filteredItems.length})</span>
          <div class="review-filters">
            <button class="btn btn-sm ${this.state.reviewFilter === "all" ? "btn-primary" : "btn-secondary"}" onclick="App.setReviewFilter('all')">All (${r.items.length})</button>
            <button class="btn btn-sm ${this.state.reviewFilter === "incorrect" ? "btn-primary" : "btn-secondary"}" onclick="App.setReviewFilter('incorrect')">Incorrect (${r.items.filter(x => !x.isCorrect).length})</button>
            <button class="btn btn-sm ${this.state.reviewFilter === "correct" ? "btn-primary" : "btn-secondary"}" onclick="App.setReviewFilter('correct')">Correct (${r.items.filter(x => x.isCorrect).length})</button>
            <button class="btn btn-sm ${this.state.reviewFilter === "marked" ? "btn-primary" : "btn-secondary"}" onclick="App.setReviewFilter('marked')">Marked (${r.items.filter(x => x.isMarked).length})</button>
            <button class="btn btn-sm ${this.state.reviewFilter === "scored" ? "btn-primary" : "btn-secondary"}" onclick="App.setReviewFilter('scored')">Scored Only (${r.scoredTotal})</button>
          </div>
        </div>

        <section>
          ${reviewHtml}
        </section>
      `;
    }
  };

  window.App = App;
  document.addEventListener("DOMContentLoaded", () => App.init());
})();
