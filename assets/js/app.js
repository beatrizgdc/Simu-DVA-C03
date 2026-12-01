(function() {
  "use strict";

  const DISPLAY_LETTERS = ["A", "B", "C", "D", "E", "F"];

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

  function isMultipleChoice(question) {
    return question.type === "multi" || question.type === "multiple";
  }

  function formatDuration(totalSec) {
    const sec = Math.max(0, Math.floor(totalSec));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map(v => String(v).padStart(2, "0")).join(":");
  }

  const App = {
    appConfig: null,
    certification: null,
    state: {
      view: "dashboard", // dashboard | exam | results
      session: null,
      lastResult: null,
      reviewFilter: "all",
      timerInterval: null
    },

    init() {
      const appConfig = window.APP_CONFIG;
      const certification = appConfig && window.CERTIFICATION_CONFIGS &&
        window.CERTIFICATION_CONFIGS[appConfig.defaultCertificationId];
      const configError = this.validateConfiguration(appConfig, certification);
      if (configError) {
        console.error("Simulator configuration is invalid:", configError);
        document.getElementById("appRoot").textContent = "The simulator configuration could not be loaded.";
        return;
      }

      this.appConfig = appConfig;
      this.certification = certification;
      document.documentElement.lang = appConfig.language;
      this.updateShell();
      return window.loadCertificationQuestionBanks(certification.id, certification.questionBanks)
        .then(() => this.initializeFromStorage())
        .catch(error => {
          console.error("Question bank loading failed:", error);
          document.getElementById("appRoot").textContent =
            `Question banks could not be loaded: ${error.message}`;
        });
    },

    initializeFromStorage() {
      this.restoreCustomPacks();
      const savedSession = this.loadJSON(this.storageKey("activeSession"), null);
      if (savedSession && this.getExamBank()[savedSession.examId]) {
        savedSession.certificationId = savedSession.certificationId || this.certification.id;
        savedSession.modality = savedSession.modality || "fullExam";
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

    validateConfiguration(appConfig, certification) {
      if (!appConfig || !appConfig.defaultCertificationId || !appConfig.language) {
        return "Global application settings are missing required values.";
      }
      if (!certification || !certification.id || !certification.code ||
          !certification.name || !certification.storagePrefix ||
          !certification.storageKeys || !Array.isArray(certification.domains) ||
          !certification.modes || !Array.isArray(certification.questionBanks)) {
        return "The default certification settings are incomplete.";
      }
      if (!["activeSession", "history", "customPacks"].every(key => certification.storageKeys[key])) {
        return "Certification storage key suffixes are incomplete.";
      }
      if (!Array.isArray(appConfig.timerWarningsMinutes) ||
          appConfig.timerWarningsMinutes.length !== 2 ||
          !appConfig.timerWarningsMinutes.every(minutes => Number.isFinite(minutes) && minutes > 0) ||
          appConfig.timerWarningsMinutes[0] <= appConfig.timerWarningsMinutes[1]) {
        return "Global timer warning thresholds are invalid.";
      }
      if (!["fullExam", "domainPractice", "warmup"].every(mode => {
        const settings = certification.modes[mode];
        return settings && Number.isInteger(settings.questionCount) && settings.questionCount > 0 &&
          Number.isFinite(settings.durationMinutes) && settings.durationMinutes > 0 &&
          settings.scoring &&
          settings.scoring.scoredQuestionCount + settings.scoring.unscoredQuestionCount === settings.questionCount &&
          (settings.passing === null ||
            (Number.isFinite(settings.passing.thresholdPercent) &&
             ["greater-than", "greater-than-or-equal"].includes(settings.passing.comparison)));
      })) {
        return "One or more modality settings are invalid.";
      }
      const fullExam = certification.modes.fullExam;
      if (!Array.isArray(fullExam.exams) || fullExam.exams.length !== fullExam.simulationCount) {
        return "The full exam catalog does not match its configured simulation count.";
      }
      if (certification.questionBanks.some(bank =>
        !bank || !certification.modes[bank.modality] || !bank.examId || !bank.src
      )) {
        return "The certification question bank manifest is invalid.";
      }
      const bankIds = certification.questionBanks.map(bank => bank.examId);
      if (new Set(bankIds).size !== bankIds.length) {
        return "The certification question bank manifest is invalid.";
      }
      if (certification.domains.reduce((sum, domain) => sum + domain.weightPercent, 0) !== 100) {
        return "Certification domain weights must total 100 percent.";
      }
      if (certification.domains.reduce((sum, domain) => sum + domain.scoredQuestionCount, 0) !==
          fullExam.scoring.scoredQuestionCount) {
        return "Domain scored-question totals must match the full exam scoring configuration.";
      }
      return "";
    },

    updateShell() {
      const { certification, modes } = this;
      const fullExam = modes.fullExam;
      const duration = formatDuration(fullExam.durationMinutes * 60);
      document.title = `${certification.name} (${certification.code}) | Certification Exam Simulator`;
      document.querySelector(".brand-badge").textContent = certification.code;
      document.querySelector(".brand-title").textContent = `${certification.name} Simulator`;
      document.querySelector(".brand-sub").textContent =
        `${fullExam.questionCount} Questions / ${duration}`;
    },

    get modes() {
      return this.certification.modes;
    },

    getExamBank() {
      return window.CERTIFICATION_EXAMS[this.certification.id] || {};
    },

    storageKey(name) {
      return this.certification.storagePrefix + this.certification.storageKeys[name];
    },

    loadJSON(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        console.error("Unable to read localStorage key:", key, e);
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
      const packs = this.loadJSON(this.storageKey("customPacks"), {});
      Object.values(packs).forEach(p => {
        if (p && p.examId && !this.getExamBank()[p.examId]) {
          window.registerCertificationExam(this.certification.id, p);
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
                window.registerCertificationExam(this.certification.id, obj);
                const packs = this.loadJSON(this.storageKey("customPacks"), {});
                packs[obj.examId] = obj;
                this.saveJSON(this.storageKey("customPacks"), packs);
                loadedCount++;
              } else {
                throw new Error("The file does not contain a valid exam pack.");
              }
            } else {
              const fn = new Function(text);
              fn();
              const packs = this.loadJSON(this.storageKey("customPacks"), {});
              Object.keys(this.getExamBank()).forEach(id => {
                packs[id] = this.getExamBank()[id];
              });
              this.saveJSON(this.storageKey("customPacks"), packs);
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
      const history = this.loadJSON(this.storageKey("history"), []);
      if (!Array.isArray(history)) {
        console.error("Stored exam history is not an array.");
        return [];
      }
      return history.filter(entry =>
        !entry.certificationId || entry.certificationId === this.certification.id
      );
    },

    getExamAvailability(examMeta, modality = "fullExam") {
      const exam = this.getExamBank()[examMeta.id];
      const questions = exam && Array.isArray(exam.questions) ? exam.questions : [];
      const settings = this.modes[modality];
      const scoredCount = questions.filter(question => question.scored === true).length;
      const unscoredCount = questions.filter(question => question.scored === false).length;
      const validationErrors = this.validateQuestionBank(examMeta.id, questions);
      const complete = questions.length > 0 &&
        questions.length === settings.questionCount &&
        scoredCount === settings.scoring.scoredQuestionCount &&
        unscoredCount === settings.scoring.unscoredQuestionCount &&
        validationErrors.length === 0;
      return {
        exam,
        questions,
        questionCount: questions.length,
        scoredCount,
        unscoredCount,
        complete,
        status: questions.length === 0 ? "missing" : complete ? "complete" : "incomplete",
        validationErrors
      };
    },

    validateQuestionBank(examId, questions) {
      const questionIds = new Set();
      const domainNames = new Set(this.certification.domains.map(domain => domain.name));
      const errors = [];
      questions.forEach((question, index) => {
        const label = question && question.id ? question.id : `question at index ${index}`;
        if (!question || typeof question !== "object") {
          errors.push(`${label}: question must be an object.`);
          return;
        }
        const optionKeys = question.options && typeof question.options === "object"
          ? Object.keys(question.options)
          : [];
        const fieldsValid =
          typeof question.id === "string" &&
          question.examId === examId &&
          typeof question.domain === "string" &&
          domainNames.has(question.domain) &&
          typeof question.skill === "string" &&
          typeof question.difficulty === "string" &&
          ["single", "multi", "multiple"].includes(question.type) &&
          typeof question.scored === "boolean" &&
          typeof question.question === "string" &&
          optionKeys.length > 0 &&
          Array.isArray(question.correctAnswers) &&
          question.correctAnswers.length > 0 &&
          question.correctAnswers.every(answer => optionKeys.includes(answer)) &&
          typeof question.generalExplanation === "string" &&
          question.explanations &&
          optionKeys.every(key => typeof question.explanations[key] === "string");
        if (!fieldsValid) errors.push(`${label}: one or more required fields are invalid.`);
        if (questionIds.has(question.id)) errors.push(`${label}: duplicate question ID.`);
        questionIds.add(question.id);
      });
      return errors;
    },

    startExam(examId, mode) {
      const exam = this.getExamBank()[examId];
      if (!exam || !Array.isArray(exam.questions) || exam.questions.length === 0) {
        this.showToast("This exam pack has not been loaded yet.", true);
        return;
      }
      const availability = this.getExamAvailability({ id: examId });
      if (availability.validationErrors.length > 0) {
        this.showToast("This exam pack contains invalid question data and cannot be started.", true);
        return;
      }
      if (mode === "simulation" && !availability.complete) {
        this.showToast(
          `This exam pack is incomplete: ${availability.questionCount} of ${this.modes.fullExam.questionCount} questions available.`,
          true
        );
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
          certificationId: this.certification.id,
          examId: examId,
          modality: "fullExam",
          mode: mode, // "study" | "simulation"
          startedAt: Date.now(),
          durationSec: this.modes.fullExam.durationMinutes * 60,
          expectedQuestionCount: this.modes.fullExam.questionCount,
          expectedScoredCount: this.modes.fullExam.scoring.scoredQuestionCount,
          expectedUnscoredCount: this.modes.fullExam.scoring.unscoredQuestionCount,
          currentIndex: 0,
          questionOrder: shuffledQuestions,
          answers: {},      // qid -> array of original option keys e.g. ["B"]
          submitted: {},    // qid -> boolean (used in study mode)
          marked: {},       // qid -> boolean
          timerWarningsShown: {}
        };

        this.state.session = session;
        this.saveJSON(this.storageKey("activeSession"), session);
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
      const s = this.loadJSON(this.storageKey("activeSession"), null);
      if (!s) return;
      s.certificationId = s.certificationId || this.certification.id;
      s.modality = s.modality || "fullExam";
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
      if (!session) return 0;
      const elapsedSec = Math.floor((Date.now() - session.startedAt) / 1000);
      const durationSec = session.durationSec ||
        this.modes[session.modality || "fullExam"].durationMinutes * 60;
      return Math.max(0, durationSec - elapsedSec);
    },

    wasTimerWarningShown(session, minutes, index) {
      if (session.timerWarningsShown && session.timerWarningsShown[minutes]) return true;
      const legacyWarningFlags = [session.warned15, session.warned5];
      if (index < legacyWarningFlags.length && legacyWarningFlags[index]) return true;
      return false;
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
        const warnings = this.appConfig.timerWarningsMinutes;
        const firstWarningSeconds = warnings[0] * 60;
        const finalWarningSeconds = warnings[1] * 60;
        if (timerBox) {
          timerBox.classList.toggle("warn-first", rem <= firstWarningSeconds && rem > finalWarningSeconds);
          timerBox.classList.toggle("warn-final", rem <= finalWarningSeconds);
        }

        warnings.forEach((minutes, index) => {
          const warningSeconds = minutes * 60;
          if (rem <= warningSeconds && rem > (index === warnings.length - 1 ? 0 : warnings[index + 1] * 60) &&
              !this.wasTimerWarningShown(s, minutes, index)) {
            s.timerWarningsShown = s.timerWarningsShown || {};
            s.timerWarningsShown[minutes] = true;
            this.saveJSON(this.storageKey("activeSession"), s);
            this.showToast(
              `${minutes} Minutes Remaining: Review flagged questions and ensure all items are answered.`,
              true
            );
          }
        });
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
      const exam = this.getExamBank()[examId];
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
      this.saveJSON(this.storageKey("activeSession"), s);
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
      this.saveJSON(this.storageKey("activeSession"), s);
      this.render();
    },

    toggleMark(qid) {
      const s = this.state.session;
      if (!s) return;
      s.marked[qid] = !s.marked[qid];
      this.saveJSON(this.storageKey("activeSession"), s);
      this.render();
    },

    goToQuestion(index) {
      const s = this.state.session;
      if (!s) return;
      if (index >= 0 && index < s.questionOrder.length) {
        s.currentIndex = index;
        this.saveJSON(this.storageKey("activeSession"), s);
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

      const exam = this.getExamBank()[s.examId];
      const modeSettings = this.modes[s.modality || "fullExam"];
      const qMap = this.getQuestionMap(s.examId);
      const durationLimitSec = s.durationSec || modeSettings.durationMinutes * 60;
      const timeSpentSec = Math.min(durationLimitSec, Math.max(1, Math.floor((Date.now() - s.startedAt) / 1000)));

      let totalCorrect = 0;
      let totalIncorrect = 0;
      let totalUnanswered = 0;
      let scoredTotal = 0;
      let scoredCorrect = 0;

      const domainStats = {};
      this.certification.domains.forEach(d => {
        domainStats[d.name] = {
          name: d.name,
          weight: `${d.weightPercent}%`,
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

        if (q.scored === true) {
          scoredTotal++;
          if (isCorrect) scoredCorrect++;
        }

        if (!domainStats[q.domain]) {
          domainStats[q.domain] = {
            name: q.domain,
            weight: "",
            totalAll: 0,
            correctAll: 0,
            totalScored: 0,
            correctScored: 0
          };
        }
        domainStats[q.domain].totalAll++;
        if (isCorrect) domainStats[q.domain].correctAll++;
        if (q.scored === true) {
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
      const expectedQuestionCount = s.expectedQuestionCount || modeSettings.questionCount;
      const expectedScoredCount = s.expectedScoredCount || modeSettings.scoring.scoredQuestionCount;
      const expectedUnscoredCount = s.expectedUnscoredCount || modeSettings.scoring.unscoredQuestionCount;
      const isComplete = items.length === expectedQuestionCount &&
        scoredTotal === expectedScoredCount &&
        items.length - scoredTotal === expectedUnscoredCount;
      const passingPercent = modeSettings.passing &&
        modeSettings.passing.appliesTo === "scored-questions" ? scoredPct : overallPct;
      const passStatus = !modeSettings.passing || !isComplete
        ? null
        : modeSettings.passing.comparison === "greater-than"
          ? passingPercent > modeSettings.passing.thresholdPercent
          : passingPercent >= modeSettings.passing.thresholdPercent;

      const resultRecord = {
        attemptId: s.attemptId,
        certificationId: this.certification.id,
        examId: s.examId,
        examTitle: exam ? exam.title : s.examId,
        modality: s.modality || "fullExam",
        mode: s.mode,
        completedAt: new Date().toISOString(),
        autoExpired,
        timeSpentSec,
        allowedDurationSec: durationLimitSec,
        expectedQuestionCount,
        expectedScoredCount,
        expectedUnscoredCount,
        isComplete,
        passStatus,
        passingThresholdPercent: modeSettings.passing ? modeSettings.passing.thresholdPercent : null,
        passingComparison: modeSettings.passing ? modeSettings.passing.comparison : null,
        passingAppliesTo: modeSettings.passing ? modeSettings.passing.appliesTo : null,
        passingScorePercent: passingPercent,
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
        certificationId: resultRecord.certificationId,
        examId: resultRecord.examId,
        mode: resultRecord.mode,
        modality: resultRecord.modality,
        completedAt: resultRecord.completedAt,
        timeSpentSec: resultRecord.timeSpentSec,
        scoredCorrect: resultRecord.scoredCorrect,
        scoredTotal: resultRecord.scoredTotal,
        scoredPct: resultRecord.scoredPct,
        overallPct: resultRecord.overallPct
      });
      this.saveJSON(this.storageKey("history"), history.slice(0, this.appConfig.historyLimit));

      localStorage.removeItem(this.storageKey("activeSession"));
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
      const examSettings = this.modes.fullExam;
      const loadedExams = examSettings.exams.map(exam => this.getExamAvailability(exam));
      const totalLoadedQuestions = loadedExams.reduce((sum, exam) => sum + exam.questionCount, 0);
      const completeExamCount = loadedExams.filter(exam => exam.complete).length;
      const totalExpectedQuestions = examSettings.exams.length * examSettings.questionCount;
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
              <button class="btn btn-secondary btn-sm" onclick="App.openModal('Discard Session?','Discard your active in-progress session?', () => { localStorage.removeItem('${this.storageKey("activeSession")}'); App.state.session = null; App.render(); })">Discard</button>
            </div>
          </div>
        `;
      }

      const cardsHtml = examSettings.exams.map((meta, index) => {
        const availability = loadedExams[index];
        const qList = availability.questions;
        const hasQuestions = availability.questionCount > 0;

        let easy = 0, med = 0, hard = 0;
        qList.forEach(q => {
          if (q.difficulty === "Easy") easy++;
          else if (q.difficulty === "Medium") med++;
          else if (q.difficulty === "Hard") hard++;
        });

        const total = availability.questionCount;
        const easyPct = total ? Math.round((easy / total) * 100) : 0;
        const medPct = total ? Math.round((med / total) * 100) : 0;
        const hardPct = total ? Math.max(0, 100 - easyPct - medPct) : 0;

        const examAttempts = history.filter(h => h.examId === meta.id);
        const bestScore = examAttempts.length ? Math.max(...examAttempts.map(a => a.scoredPct)) + "%" : "—";
        const latestScore = examAttempts.length ? examAttempts[0].scoredPct + "%" : "—";
        const availabilityLabel = availability.complete
          ? `Complete (${total} / ${examSettings.questionCount} Questions)`
          : total
            ? `Incomplete (${total} / ${examSettings.questionCount} Questions)`
            : `Missing (0 / ${examSettings.questionCount} Questions)`;

        return `
          <div class="exam-card ${availability.complete ? "" : "unavailable"}">
            <div>
              <div class="exam-card-head">
                <div>
                  <div class="exam-num">Practice Exam ${meta.number} • ${examSettings.questionCount} Questions</div>
                  <div class="exam-title">${escapeHtml(meta.title)}</div>
                </div>
                <span class="badge ${availability.complete ? "badge-ready" : "badge-pending"}">
                  ${availabilityLabel}
                </span>
              </div>
              <p class="exam-meta">${escapeHtml(meta.description)}</p>
              <div class="diff-strip" title="Difficulty Distribution">
                <div class="diff-seg-easy" style="width:${easyPct}%"></div>
                <div class="diff-seg-med" style="width:${medPct}%"></div>
                <div class="diff-seg-hard" style="width:${hardPct}%"></div>
              </div>
              <div class="diff-legend">
                <span>Easy: ${hasQuestions ? easy + " (" + easyPct + "%)" : "—"}</span>
                <span>Medium: ${hasQuestions ? med + " (" + medPct + "%)" : "—"}</span>
                <span>Hard: ${hasQuestions ? hard + " (" + hardPct + "%)" : "—"}</span>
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
              <button class="btn btn-teal" ${hasQuestions ? "" : "disabled"} onclick="App.startExam('${meta.id}', 'study')">
                ${availability.complete ? "Study Mode" : "Study Available Questions"}
              </button>
              <button class="btn btn-primary" ${availability.complete ? "" : "disabled"} onclick="App.startExam('${meta.id}', 'simulation')">
                Exam Simulation
              </button>
            </div>
          </div>
        `;
      }).join("");

      return `
        <section class="hero-banner">
          <div class="hero-text">
            <h1>${escapeHtml(this.certification.name)} (${escapeHtml(this.certification.code)}) Exam Simulator</h1>
            <p>Practice for your certification using timed exam simulations, study mode, and detailed answer explanations.</p>
            <div class="hero-pills">
              <span class="pill">${examSettings.questionCount} Questions / Exam (${examSettings.scoring.scoredQuestionCount} Scored + ${examSettings.scoring.unscoredQuestionCount} Unscored)</span>
              <span class="pill">${examSettings.durationMinutes}-Minute Exam Timer</span>
              <span class="pill">Single & Multiple Response</span>
              <span class="pill">Full Per-Option Explanations</span>
              <span class="pill">100% Offline Local Storage</span>
            </div>
          </div>
        </section>

        ${activeHtml}

        <section class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">Full Exam Questions Available</div>
            <div class="kpi-value">${totalLoadedQuestions} <span style="font-size:15px;font-weight:600;color:var(--text-muted)">/ ${totalExpectedQuestions}</span></div>
            <div class="kpi-sub">${completeExamCount} of ${examSettings.simulationCount} practice exams complete</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Completed Attempts</div>
            <div class="kpi-value">${history.length}</div>
            <div class="kpi-sub">Across Study & Simulation modes</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Average Scored Accuracy</div>
            <div class="kpi-value">${avgScored !== null ? avgScored + "%" : "—"}</div>
            <div class="kpi-sub">Based on scored questions from completed attempts</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Best Scored Accuracy</div>
            <div class="kpi-value">${bestOverall !== null ? bestOverall + "%" : "—"}</div>
            <div class="kpi-sub">${examSettings.passing ? `Configured benchmark: ${examSettings.passing.comparison === "greater-than" ? ">" : "≥"} ${examSettings.passing.thresholdPercent}%` : "Informational result"}</div>
          </div>
        </section>

        <section class="blueprint-bar">
          <div class="blueprint-header">
            <h2>Content Domain Weighting</h2>
            <span style="font-size:12.5px;color:var(--text-muted);">${examSettings.scoring.scoredQuestionCount} scored questions; ${examSettings.scoring.unscoredQuestionCount} unscored questions</span>
          </div>
          <div class="domain-chips">
            ${this.certification.domains.map(d => `
              <div class="domain-chip">
                <div class="domain-chip-top">
                  <span>${escapeHtml(d.name)}</span>
                  <span style="color:var(--aws-orange)">${d.weightPercent}%</span>
                </div>
                <div class="domain-chip-sub">${d.scoredQuestionCount} scored questions per exam</div>
              </div>
            `).join("")}
          </div>
        </section>

        <div class="section-title">
          <span>Full Exam Practice (${examSettings.exams.length} configured)</span>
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
      const isMulti = isMultipleChoice(q);

      const optionsHtml = entry.optionOrder.map((origKey, optIdx) => {
        const dispLetter = DISPLAY_LETTERS[optIdx];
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
          .map((origKey, i) => q.correctAnswers.includes(origKey) ? DISPLAY_LETTERS[i] : null)
          .filter(Boolean)
          .join(", ");

        const optExpCards = entry.optionOrder.map((origKey, i) => {
          const dispLetter = DISPLAY_LETTERS[i];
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
      const timerWarnings = this.appConfig.timerWarningsMinutes;
      const firstWarningSeconds = timerWarnings[0] * 60;
      const finalWarningSeconds = timerWarnings[timerWarnings.length - 1] * 60;
      const timerHtml = s.mode === "simulation"
        ? `<div class="timer-box ${remSec <= finalWarningSeconds ? "warn-final" : remSec <= firstWarningSeconds ? "warn-first" : ""}" id="examTimerBox">
             <span>⏱</span>
             <span id="examTimerDisplay">${formatDuration(remSec)}</span>
           </div>`
        : `<span class="badge badge-domain">Study Mode • Untimed Immediate Feedback</span>`;

      return `
        <div class="exam-header-bar">
          <div>
            <strong style="font-size:15px;">${escapeHtml(this.certification.code)} • ${escapeHtml(s.examId.toUpperCase())}</strong>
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
      const passingSymbol = r.passingComparison === "greater-than" ? ">" : "≥";
      const passBadge = r.passStatus === null
        ? r.isComplete ? "INFORMATIONAL RESULT" : `INCOMPLETE (${r.totalQuestions} / ${r.expectedQuestionCount} QUESTIONS)`
        : r.passStatus
          ? `PASSING THRESHOLD MET (${passingSymbol} ${r.passingThresholdPercent}%)`
          : `BELOW PASSING THRESHOLD (${passingSymbol} ${r.passingThresholdPercent}%)`;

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
          .map((origKey, i) => item.userAnswers.includes(origKey) ? DISPLAY_LETTERS[i] : null)
          .filter(Boolean)
          .join(", ") || "Unanswered";
        const correctLetters = item.optionOrder
          .map((origKey, i) => q.correctAnswers.includes(origKey) ? DISPLAY_LETTERS[i] : null)
          .filter(Boolean)
          .join(", ");

        const optionsReview = item.optionOrder.map((origKey, i) => {
          const letter = DISPLAY_LETTERS[i];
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
                  ${q.scored === true ? "Scored Item" : "Unscored Item"}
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
              <span class="badge ${r.passStatus === null ? "badge-pending" : r.passStatus ? "badge-ready" : "badge-diff-Hard"}">
                ${passBadge}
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
            <div class="score-box ${r.passStatus === null ? "" : r.passStatus ? "primary-pass" : "primary-fail"}">
              <div class="kpi-label">Scored Accuracy (${r.scoredTotal} Items)</div>
              <div class="kpi-value">${r.scoredPct}%</div>
              <div class="kpi-sub">${r.scoredCorrect} / ${r.scoredTotal} scored questions correct</div>
            </div>
            <div class="score-box">
              <div class="kpi-label">Overall Accuracy (${r.totalQuestions} Items)</div>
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
              <div class="kpi-sub">Out of ${formatDuration(r.allowedDurationSec)}</div>
            </div>
          </div>

          ${r.isComplete ? `
            <div class="disclaimer-note">
              <strong>Scoring Notice:</strong> Practice percentages are diagnostic and do not represent an official certification score.
              ${r.passStatus === null ? "This modality has no mandatory passing threshold." : `The configured passing rule is ${r.passingComparison === "greater-than" ? "greater than" : "at least"} ${r.passingThresholdPercent}% on ${r.passingAppliesTo === "scored-questions" ? "scored questions" : "all questions"}.`}
            </div>
          ` : `
            <div class="disclaimer-note">
              <strong>Incomplete Question Bank:</strong> ${r.totalQuestions} of ${r.expectedQuestionCount} required questions were available. This result is diagnostic only and no passing status is assigned.
            </div>
          `}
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
