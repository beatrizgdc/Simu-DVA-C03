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
      navigation: {
        page: "home",
        technologyId: null,
        certificationId: null,
        modality: null,
        domainId: null
      },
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
      this.restoreActiveSession();
      this.render();
    },

    restoreActiveSession() {
      this.state.session = null;
      this.state.view = "dashboard";
      const savedSession = this.loadJSON(this.storageKey("activeSession"), null);
      if (savedSession && this.getExamBank()[savedSession.examId]) {
        savedSession.certificationId = savedSession.certificationId || this.certification.id;
        savedSession.modality = savedSession.modality || "fullExam";
        const savedExam = this.getModeExams(savedSession.modality, savedSession.domainId)
          .find(exam => exam.id === savedSession.examId);
        savedSession.bankComplete = savedSession.bankComplete === undefined
          ? !!savedExam && this.getExamAvailability(
            savedExam,
            savedSession.modality,
            savedSession.domainId
          ).complete
          : savedSession.bankComplete;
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
      const domainPractice = certification.modes.domainPractice;
      if (!Array.isArray(domainPractice.domains) ||
          domainPractice.domains.length !== certification.domains.length ||
          domainPractice.domains.some(domain =>
            !certification.domains.some(certificationDomain => certificationDomain.id === domain.id) ||
            !Array.isArray(domain.exams) || domain.exams.length !== domainPractice.simulationsPerDomain
          )) {
        return "The domain-practice catalog does not match its configured domains and exam count.";
      }
      const warmup = certification.modes.warmup;
      if (!Array.isArray(warmup.exams) || warmup.exams.length !== warmup.simulationCount) {
        return "The Warmup catalog does not match its configured simulation count.";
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
      this.state.navigation = {
        page: "home",
        technologyId: null,
        certificationId: null,
        modality: null,
        domainId: null
      };
      this.render();
    },

    openTechnology(technologyId) {
      const technology = this.appConfig.technologies.find(item => item.id === technologyId);
      if (!technology) return;
      this.stopTimerLoop();
      this.state.navigation = { page: "technology", technologyId, certificationId: null, modality: null, domainId: null };
      this.state.view = "dashboard";
      this.render();
    },

    openCertification(certificationId) {
      const certification = window.CERTIFICATION_CONFIGS[certificationId];
      if (!certification) return;
      const configError = this.validateConfiguration(this.appConfig, certification);
      if (configError) {
        this.showToast(`Certification configuration is invalid: ${configError}`, true);
        return;
      }
      this.stopTimerLoop();
      return window.loadCertificationQuestionBanks(certificationId, certification.questionBanks)
        .then(() => {
          this.certification = certification;
          this.restoreCustomPacks();
          this.restoreActiveSession();
          this.state.navigation = {
            page: "certification",
            technologyId: this.state.navigation.technologyId,
            certificationId,
            modality: null,
            domainId: null
          };
          if (this.state.session && this.state.session.mode === "simulation") {
            this.startTimerLoop();
          }
          this.render();
        })
        .catch(error => {
          console.error("Certification question bank loading failed:", error);
          this.showToast(`Unable to open certification: ${error.message}`, true);
        });
    },

    openMode(modality) {
      if (!this.modes[modality]) return;
      this.stopTimerLoop();
      this.state.navigation = {
        ...this.state.navigation,
        page: modality === "domainPractice" ? "domain-list" : "exam-list",
        modality,
        domainId: null
      };
      this.state.view = "dashboard";
      this.render();
    },

    openDomain(domainId) {
      if (!this.certification.domains.some(domain => domain.id === domainId)) return;
      this.stopTimerLoop();
      this.state.navigation = { ...this.state.navigation, page: "exam-list", domainId };
      this.render();
    },

    goBack() {
      const navigation = this.state.navigation;
      if (navigation.page === "technology") {
        this.goHome();
      } else if (navigation.page === "certification") {
        this.openTechnology(navigation.technologyId);
      } else if (navigation.page === "domain-list" || navigation.page === "exam-list") {
        if (navigation.modality === "domainPractice" && navigation.domainId) {
          this.state.navigation = { ...navigation, page: "domain-list", domainId: null };
          this.render();
        } else if (navigation.modality) {
          this.openCertification(navigation.certificationId);
        } else {
          this.goHome();
        }
      } else {
        this.goHome();
      }
    },

    backToCatalog() {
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

    getExamAvailability(examMeta, modality = "fullExam", domainId = null) {
      const bankId = examMeta.bankId || examMeta.id;
      const exam = this.getExamBank()[bankId];
      const questions = exam && Array.isArray(exam.questions) ? exam.questions : [];
      const settings = this.modes[modality];
      if (!settings) {
        return {
          exam: null, questions: [], bankId, questionCount: 0,
          scoredCount: 0, unscoredCount: 0, complete: false,
          status: "missing", validationErrors: ["The modality is not configured."]
        };
      }
      const scoredCount = questions.filter(question => question && question.scored === true).length;
      const unscoredCount = questions.filter(question => question && question.scored === false).length;
      const validationErrors = this.validateQuestionBank(bankId, questions, modality, domainId);
      const distributionMet = settings.distribution && settings.distribution.domainScoped
        ? questions.every(question =>
          question && question.domain === this.certification.domains.find(domain => domain.id === domainId)?.name
        )
        : settings.distribution && settings.distribution.requireAllDomains
          ? this.certification.domains.every(domain =>
            questions.some(question => question && question.domain === domain.name)
          )
          : settings.distribution && settings.distribution.useCertificationScoredDomainCounts
            ? this.certification.domains.every(domain =>
                questions.filter(question =>
                  question && question.domain === domain.name && question.scored === true
                ).length === domain.scoredQuestionCount
              )
            : true;
      const complete = questions.length > 0 &&
        questions.length === settings.questionCount &&
        scoredCount === settings.scoring.scoredQuestionCount &&
        unscoredCount === settings.scoring.unscoredQuestionCount &&
        validationErrors.length === 0 &&
        distributionMet;
      return {
        exam,
        questions,
        bankId,
        questionCount: questions.length,
        scoredCount,
        unscoredCount,
        complete,
        status: !exam ? "missing" : complete ? "complete" : "incomplete",
        validationErrors
      };
    },

    validateQuestionBank(examId, questions, modality = "fullExam", domainId = null) {
      const questionIds = new Set();
      const domainByName = new Map(this.certification.domains.map(domain => [domain.name, domain]));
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
          domainByName.has(question.domain) &&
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

        const questionDomain = domainByName.get(question.domain);
        if (questionDomain && this.modes[modality].distribution?.domainScoped &&
            questionDomain.id !== domainId) {
          errors.push(`${label}: question belongs to a different practice domain.`);
        }
      });
      return errors;
    },

    getModeExams(modality, domainId = null) {
      const settings = this.modes[modality];
      let exams = [];
      if (modality === "domainPractice") {
        const domain = settings.domains.find(item => item.id === domainId);
        exams = domain ? domain.exams : [];
      } else {
        exams = settings.exams || [];
      }
      return exams.map(exam => ({ ...exam, bankId: exam.bankId || exam.id }));
    },

    startExam(examId, mode, modality = null, domainId = null) {
      if (!["study", "simulation"].includes(mode)) {
        this.showToast("Choose a valid study or simulation mode.", true);
        return;
      }
      const navigation = this.state.navigation;
      modality = modality || navigation.modality || "fullExam";
      domainId = domainId || navigation.domainId || null;
      const settings = this.modes[modality];
      if (!settings) {
        this.showToast("This exam modality is not configured.", true);
        return;
      }
      const examMeta = this.getModeExams(modality, domainId).find(item => item.id === examId);
      if (!examMeta) {
        this.showToast("This practice exam is not configured.", true);
        return;
      }
      const availability = this.getExamAvailability(examMeta, modality, domainId);
      const exam = availability.exam;
      if (!exam || !Array.isArray(exam.questions) || exam.questions.length === 0) {
        this.showToast("Questions for this practice exam are not available yet.", true);
        return;
      }
      if (availability.validationErrors.length > 0) {
        this.showToast("This exam bank does not meet the requirements for this practice.", true);
        return;
      }
      if (mode === "simulation" && !availability.complete) {
        this.showToast(
          `This practice exam is incomplete: ${availability.questionCount} of ${settings.questionCount} questions available.`,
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
          modality,
          domainId,
          mode: mode, // "study" | "simulation"
          startedAt: Date.now(),
          durationSec: settings.durationMinutes * 60,
          expectedQuestionCount: settings.questionCount,
          expectedScoredCount: settings.scoring.scoredQuestionCount,
          expectedUnscoredCount: settings.scoring.unscoredQuestionCount,
          bankComplete: availability.complete,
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
      if (s.bankComplete === undefined) {
        const examMeta = this.getModeExams(s.modality, s.domainId)
          .find(exam => exam.id === s.examId);
        s.bankComplete = !!examMeta && this.getExamAvailability(
          examMeta,
          s.modality,
          s.domainId
        ).complete;
      }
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
      const isComplete = s.bankComplete === true &&
        items.length === expectedQuestionCount &&
        scoredTotal === expectedScoredCount &&
        items.length - scoredTotal === expectedUnscoredCount;
      const passingPercent = modeSettings.passing
        ? modeSettings.passing.appliesTo === "scored-questions" ? scoredPct : overallPct
        : null;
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
        domainId: s.domainId || null,
        mode: s.mode,
        completedAt: new Date().toISOString(),
        autoExpired,
        timeSpentSec,
        allowedDurationSec: durationLimitSec,
        expectedQuestionCount,
        expectedScoredCount,
        expectedUnscoredCount,
        answeredCount: items.filter(item => item.isAnswered).length,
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
        domainId: resultRecord.domainId,
        completedAt: resultRecord.completedAt,
        timeSpentSec: resultRecord.timeSpentSec,
        answeredCount: resultRecord.answeredCount,
        totalQuestions: resultRecord.totalQuestions,
        totalCorrect: resultRecord.totalCorrect,
        totalIncorrect: resultRecord.totalIncorrect,
        totalUnanswered: resultRecord.totalUnanswered,
        overallPct: resultRecord.overallPct,
        passStatus: resultRecord.passStatus,
        expectedQuestionCount: resultRecord.expectedQuestionCount,
        expectedScoredCount: resultRecord.expectedScoredCount,
        expectedUnscoredCount: resultRecord.expectedUnscoredCount,
        passingThresholdPercent: resultRecord.passingThresholdPercent,
        passingComparison: resultRecord.passingComparison,
        passingScorePercent: resultRecord.passingScorePercent,
        domainStats: resultRecord.domainStats,
        scoredCorrect: resultRecord.scoredCorrect,
        scoredTotal: resultRecord.scoredTotal,
        scoredPct: resultRecord.scoredPct,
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
      const { page } = this.state.navigation;
      if (page === "home") return this.renderHomeView();
      if (page === "technology") return this.renderTechnologyView();
      if (page === "certification") return this.renderCertificationView();
      if (page === "domain-list") return this.renderDomainListView();
      return this.renderExamCatalogView();
    },

    renderBreadcrumb() {
      const nav = this.state.navigation;
      const technology = this.appConfig.technologies.find(item => item.id === nav.technologyId);
      const parts = [{ label: "Home", action: "App.goHome()" }];
      if (technology) parts.push({ label: technology.name, action: `App.openTechnology('${technology.id}')` });
      if (nav.certificationId) {
        parts.push({ label: this.certification.name, action: `App.openCertification('${nav.certificationId}')` });
      }
      if (nav.modality) {
        const mode = this.modes[nav.modality];
        parts.push({
          label: mode.label,
          action: `App.openMode('${nav.modality}')`
        });
      }
      if (nav.domainId) {
        const domain = this.certification.domains.find(item => item.id === nav.domainId);
        if (domain) parts.push({ label: domain.shortName, action: null });
      }
      return `
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          ${parts.map((part, index) => `
            ${index ? `<span aria-hidden="true">/</span>` : ""}
            ${part.action && index < parts.length - 1
              ? `<button class="breadcrumb-link" onclick="${part.action}">${escapeHtml(part.label)}</button>`
              : `<span aria-current="page">${escapeHtml(part.label)}</span>`}
          `).join("")}
        </nav>
      `;
    },

    renderActiveSessionBanner() {
      const session = this.state.session;
      if (!session) return "";
      const answered = session.questionOrder.filter(item =>
        (session.answers[item.qid] || []).length > 0
      ).length;
      return `
        <div class="resume-banner">
          <div><strong>In-Progress Session:</strong> ${escapeHtml(session.examId.toUpperCase())} —
            Question ${session.currentIndex + 1} of ${session.questionOrder.length} (${answered} answered)</div>
          <button class="btn btn-primary btn-sm" onclick="App.resumeActiveSession()">Resume Session</button>
        </div>
      `;
    },

    renderHomeView() {
      const technologies = this.appConfig.technologies.map(technology => `
        <button class="navigation-card" onclick="App.openTechnology('${technology.id}')">
          <span class="navigation-card-eyebrow">Certification technology</span>
          <strong>${escapeHtml(technology.name)}</strong>
          <span>${technology.certificationIds.length} certification available</span>
        </button>
      `).join("");
      return `
        ${this.renderBreadcrumb()}
        <section class="hero-banner">
          <div class="hero-text">
            <h1>Certification Exam Simulator</h1>
            <p>Choose a technology to explore its certification practice exams.</p>
          </div>
        </section>
        ${this.renderActiveSessionBanner()}
        <section class="navigation-grid">${technologies}</section>
      `;
    },

    renderTechnologyView() {
      const technology = this.appConfig.technologies.find(item =>
        item.id === this.state.navigation.technologyId
      );
      if (!technology) return this.renderHomeView();
      const certifications = technology.certificationIds
        .map(id => window.CERTIFICATION_CONFIGS[id])
        .filter(Boolean);
      return `
        ${this.renderBreadcrumb()}
        <section class="hero-banner">
          <div class="hero-text">
            <h1>${escapeHtml(technology.name)} Certifications</h1>
            <p>Select a certification to choose a practice mode.</p>
          </div>
        </section>
        <section class="navigation-grid">
          ${certifications.map(certification => `
            <button class="navigation-card" onclick="App.openCertification('${certification.id}')">
              <span class="navigation-card-eyebrow">${escapeHtml(certification.code)}</span>
              <strong>${escapeHtml(certification.name)}</strong>
              <span>${escapeHtml(certification.provider)}</span>
            </button>
          `).join("")}
        </section>
      `;
    },

    renderCertificationView() {
      return `
        ${this.renderBreadcrumb()}
        <section class="hero-banner">
          <div class="hero-text">
            <h1>${escapeHtml(this.certification.name)} (${escapeHtml(this.certification.code)})</h1>
            <p>Choose a practice mode. Each mode has independent question, timing, and scoring requirements.</p>
          </div>
        </section>
        ${this.renderActiveSessionBanner()}
        <section class="navigation-grid">
          ${Object.entries(this.modes).map(([id, settings]) => {
            const examCount = settings.domains
              ? settings.domains.reduce((count, domain) => count + domain.exams.length, 0)
              : settings.exams.length;
            return `
              <button class="navigation-card" onclick="App.openMode('${id}')">
                <span class="navigation-card-eyebrow">${examCount} planned practice exams</span>
                <strong>${escapeHtml(settings.label)}</strong>
                <span>${escapeHtml(settings.description)}</span>
                <span>${settings.questionCount} questions · ${settings.durationMinutes} minutes${settings.passing ? ` · Pass ${settings.passing.comparison === "greater-than" ? ">" : "≥"} ${settings.passing.thresholdPercent}%` : " · Informational result"}</span>
              </button>
            `;
          }).join("")}
        </section>
      `;
    },

    renderDomainListView() {
      const settings = this.modes.domainPractice;
      const cards = settings.domains.map(domainSettings => {
        const domain = this.certification.domains.find(item => item.id === domainSettings.id);
        const availability = domainSettings.exams.map(exam =>
          this.getExamAvailability(exam, "domainPractice", domainSettings.id)
        );
        const complete = availability.filter(item => item.status === "complete").length;
        const available = availability.filter(item => item.questionCount > 0).length;
        return `
          <button class="navigation-card" onclick="App.openDomain('${domainSettings.id}')">
            <span class="navigation-card-eyebrow">${complete} complete · ${available} with questions</span>
            <strong>${escapeHtml(domain.shortName)}</strong>
            <span>${escapeHtml(domain.name)}</span>
            <span>${domainSettings.exams.length} exams · ${settings.questionCount} questions · ${settings.durationMinutes} minutes</span>
          </button>
        `;
      }).join("");
      return `
        ${this.renderBreadcrumb()}
        <section class="section-title"><span>Choose a Domain</span></section>
        ${this.renderActiveSessionBanner()}
        <section class="navigation-grid">${cards}</section>
      `;
    },

    renderExamCatalogView() {
      const nav = this.state.navigation;
      const modality = nav.modality || "fullExam";
      const settings = this.modes[modality];
      const exams = this.getModeExams(modality, nav.domainId);
      const domain = nav.domainId
        ? this.certification.domains.find(item => item.id === nav.domainId)
        : null;
      const attempts = this.getHistory().filter(item =>
        (item.modality || "fullExam") === modality &&
        (!domain || item.domainId === domain.id)
      );
      const recentAttempts = attempts.slice(0, 5);
      const historyHtml = recentAttempts.length ? `
        <section class="history-panel">
          <h2>Recent ${escapeHtml(settings.label)} Results</h2>
          <div class="history-list">
            ${recentAttempts.map(attempt => `
              <div class="history-row">
                <span>${new Date(attempt.completedAt).toLocaleDateString(this.appConfig.language)}</span>
                <span>${escapeHtml(attempt.examId)} · ${attempt.mode === "simulation" ? "Timed" : "Study"}</span>
                <strong>${modality === "fullExam" ? attempt.scoredPct : attempt.overallPct}%${modality === "warmup" ? " informational" : ""}</strong>
                <span>${attempt.passStatus === null || attempt.passStatus === undefined
                  ? "Informational"
                  : attempt.passStatus ? "Pass" : "Below threshold"}</span>
              </div>
            `).join("")}
          </div>
        </section>
      ` : "";
      const cards = exams.map(examMeta => {
        const availability = this.getExamAvailability(examMeta, modality, nav.domainId);
        const exam = availability.exam;
        const attemptsForExam = attempts.filter(item => item.examId === examMeta.id);
        const label = availability.status === "complete"
          ? `Complete · ${availability.questionCount}/${settings.questionCount} questions`
          : availability.status === "incomplete"
            ? `Incomplete · ${availability.questionCount}/${settings.questionCount} questions`
            : `Missing · 0/${settings.questionCount} questions`;
        const statusClass = availability.status === "complete"
          ? "badge-ready"
          : availability.status === "incomplete" ? "badge-incomplete" : "badge-pending";
        const title = examMeta.title || `Exam ${String(examMeta.number).padStart(2, "0")}`;
        const canStudy = availability.questionCount > 0 && availability.validationErrors.length === 0;
        return `
          <article class="exam-card ${availability.status === "complete" ? "" : "unavailable"}">
            <div>
              <div class="exam-card-head">
                <div>
                  <div class="exam-num">${escapeHtml(modality === "domainPractice" ? domain.shortName : settings.label)} · Exam ${String(examMeta.number).padStart(2, "0")}</div>
                  <div class="exam-title">${escapeHtml(title)}</div>
                </div>
                <span class="badge ${statusClass}">${label}</span>
              </div>
              ${examMeta.description ? `<p class="exam-meta">${escapeHtml(examMeta.description)}</p>` : ""}
              <p class="exam-meta">${availability.questionCount
                ? `${availability.scoredCount} scored · ${availability.unscoredCount} unscored`
                : "Questions for this practice exam are not available yet."}</p>
              <p class="exam-meta">${attemptsForExam.length} completed attempts</p>
            </div>
            <div class="exam-actions">
              <button class="btn btn-teal" ${canStudy ? "" : "disabled"}
                onclick="App.startExam('${examMeta.id}', 'study', '${modality}', '${nav.domainId || ""}')">
                ${availability.status === "complete" ? "Study Mode" : "Study Available Questions"}
              </button>
              <button class="btn btn-primary" ${availability.status === "complete" ? "" : "disabled"}
                onclick="App.startExam('${examMeta.id}', 'simulation', '${modality}', '${nav.domainId || ""}')">
                ${modality === "warmup" ? "Start Warmup" : "Start Exam"}
              </button>
            </div>
          </article>
        `;
      }).join("");
      const title = domain ? `${domain.shortName} Practice` : `${settings.label} Practice`;
      return `
        ${this.renderBreadcrumb()}
        <section class="section-title">
          <span>${escapeHtml(title)}</span>
          <span class="mode-summary">${settings.questionCount} questions · ${settings.durationMinutes} minutes per exam</span>
        </section>
        ${this.renderActiveSessionBanner()}
        <section class="exam-grid">${cards}</section>
        ${historyHtml}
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
        ${this.renderBreadcrumb()}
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
      const modalitySettings = this.modes[r.modality || "fullExam"];
      const domain = r.domainId
        ? this.certification.domains.find(item => item.id === r.domainId)
        : null;
      const passingSymbol = r.passingComparison === "greater-than" ? ">" : "≥";
      const passBadge = r.passStatus === null
        ? r.isComplete ? "INFORMATIONAL RESULT" : `INCOMPLETE (${r.totalQuestions} / ${r.expectedQuestionCount} QUESTIONS)`
        : r.passStatus
          ? `PASSING THRESHOLD MET (${passingSymbol} ${r.passingThresholdPercent}%)`
          : `BELOW PASSING THRESHOLD (${passingSymbol} ${r.passingThresholdPercent}%)`;

      const domainBarsHtml = r.domainStats.filter(d => d.totalAll > 0).map(d => {
        const scoredRate = d.totalScored > 0 ? Math.round((d.correctScored / d.totalScored) * 100) : 0;
        const allRate = d.totalAll > 0 ? Math.round((d.correctAll / d.totalAll) * 100) : 0;
        return `
          <div class="domain-bar-row">
            <div class="domain-bar-top">
              <span>${escapeHtml(d.name)} ${d.weight && r.modality === "fullExam" ? "(" + d.weight + ")" : ""}</span>
              <span>${r.modality === "fullExam"
                ? `Scored: ${d.correctScored}/${d.totalScored} (${scoredRate}%)`
                : `${d.correctAll}/${d.totalAll} correct (${allRate}%)`}</span>
            </div>
            <div class="domain-bar-track">
              <div class="domain-bar-fill" style="width:${r.modality === "fullExam" ? scoredRate : allRate}%"></div>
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
        ${this.renderBreadcrumb()}
        <section class="results-hero">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:14px;">
            <div>
              <span class="badge ${r.passStatus === null ? "badge-pending" : r.passStatus ? "badge-ready" : "badge-diff-Hard"}">
                ${passBadge}
              </span>
              <h1 style="font-size:22px;margin-top:8px;">${escapeHtml(r.examTitle)}</h1>
              <p style="font-size:13.5px;color:var(--text-secondary);">
                ${escapeHtml(modalitySettings.label)}${domain ? ` · ${escapeHtml(domain.shortName)}` : ""}
                · ${r.mode === "simulation" ? "Timed Simulation" : "Study Mode"} · Time Spent: ${formatDuration(r.timeSpentSec)}
                ${r.autoExpired ? " (Auto-submitted at time limit)" : ""}
              </p>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button class="btn btn-secondary" onclick="App.backToCatalog()">← Back to Practice List</button>
              <button class="btn btn-primary" onclick="App.startExam('${escapeHtml(r.examId)}', '${escapeHtml(r.mode)}', '${escapeHtml(r.modality || "fullExam")}', '${escapeHtml(r.domainId || "")}')">Retake Exam</button>
            </div>
          </div>

          <div class="score-cards-row">
            <div class="score-box ${r.passStatus === null ? "" : r.passStatus ? "primary-pass" : "primary-fail"}">
              <div class="kpi-label">${r.modality === "fullExam" ? `Scored Accuracy (${r.scoredTotal} Items)` : "Questions Answered"}</div>
              <div class="kpi-value">${r.modality === "fullExam" ? `${r.scoredPct}%` : `${r.answeredCount} / ${r.totalQuestions}`}</div>
              <div class="kpi-sub">${r.modality === "fullExam"
                ? `${r.scoredCorrect} / ${r.scoredTotal} scored questions correct`
                : `${r.totalCorrect} correct · ${r.totalUnanswered} unanswered`}</div>
            </div>
            <div class="score-box">
              <div class="kpi-label">${r.modality === "warmup" ? "Informational Accuracy" : `Overall Accuracy (${r.totalQuestions} Items)`}</div>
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
              <strong>${r.modality === "warmup" ? "Informational Result:" : "Scoring Notice:"}</strong>
              ${r.modality === "warmup"
                ? "Warmup results are informational only; there is no required passing score."
                : "Practice percentages are diagnostic and do not represent an official certification score."}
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
            <h2>${r.modality === "domainPractice" ? "Performance in Selected Domain" : "Performance by Content Domain"}</h2>
          </div>
          ${domainBarsHtml || `<p>No domain performance data is available for this attempt.</p>`}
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
