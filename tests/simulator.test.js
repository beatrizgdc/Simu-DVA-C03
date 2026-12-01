const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const sourceFiles = [
  "config/app.config.js",
  "config/certifications/aws-dva-c03.config.js",
  "assets/js/exam-registry.js",
  "assets/js/app.js"
];
const questionFiles = [
  "data/certifications/aws/dva-c03/full-exams/exam-01.js",
  "data/certifications/aws/dva-c03/full-exams/exam-02.js"
];

function createBrowser(storageValues = {}, standalone = false) {
  const storage = new Map(Object.entries(storageValues));
  const intervals = new Map();
  const scriptsLoaded = [];
  const elements = new Map();
  let intervalId = 0;
  let context;

  function getElement(id) {
    if (!elements.has(id)) {
      const classes = new Set();
      elements.set(id, {
        id,
        textContent: "",
        innerHTML: "",
        className: "",
        children: [],
        classList: {
          add: value => classes.add(value),
          remove: value => classes.delete(value),
          toggle: (value, force) => force ? classes.add(value) : classes.delete(value),
          contains: value => classes.has(value)
        },
        appendChild(child) {
          this.children.push(child);
          child.parentElement = this;
        },
        remove() {
          this.parentElement = null;
        }
      });
    }
    return elements.get(id);
  }

  const document = {
    title: "",
    documentElement: { lang: "" },
    getElementById: getElement,
    querySelector: getElement,
    createElement: tag => getElement(`created-${tag}-${elements.size}`),
    addEventListener() {},
    head: {
      appendChild(script) {
        scriptsLoaded.push(script.src);
        queueMicrotask(() => {
          try {
            vm.runInContext(fs.readFileSync(script.src, "utf8"), context, { filename: script.src });
            script.onload();
          } catch (error) {
            script.onerror(error);
          }
        });
      }
    }
  };
  context = {
    console,
    document,
    localStorage: {
      getItem: key => storage.has(key) ? storage.get(key) : null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: key => storage.delete(key)
    },
    setInterval(callback) {
      intervalId += 1;
      intervals.set(intervalId, callback);
      return intervalId;
    },
    clearInterval(id) {
      intervals.delete(id);
    },
    setTimeout() {
      return 1;
    },
    Date,
    Math,
    JSON,
    Object,
    Array,
    Number,
    String,
    Error
  };
  context.window = context;
  context.scrollTo = () => {};
  vm.createContext(context);

  if (standalone) {
    const html = fs.readFileSync("dva-c03-simulator-standalone.html", "utf8");
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    scripts.forEach((match, index) => {
      vm.runInContext(match[1], context, { filename: `standalone-inline-${index + 1}.js` });
    });
  } else {
    sourceFiles.forEach(file => {
      vm.runInContext(fs.readFileSync(file, "utf8"), context, { filename: file });
    });
  }

  return { context, storage, intervals, elements, scriptsLoaded };
}

async function initialize(browser) {
  await browser.context.App.init();
  return browser.context.App;
}

function cloneQuestions(sourceQuestions, examId, limit = sourceQuestions.length) {
  return sourceQuestions.slice(0, limit).map((question, index) => ({
    ...question,
    id: `${examId}-test-${String(index + 1).padStart(2, "0")}`,
    examId,
    options: { ...question.options },
    correctAnswers: [...question.correctAnswers],
    explanations: { ...question.explanations }
  }));
}

test("navigation provides technology, certification, mode, domain, and exam screens", async () => {
  const browser = createBrowser();
  const app = await initialize(browser);

  assert.match(browser.elements.get("appRoot").innerHTML, />AWS</);
  app.openTechnology("aws");
  assert.match(browser.elements.get("appRoot").innerHTML, /AWS Certifications/);
  await app.openCertification("aws-dva-c03");
  assert.match(browser.elements.get("appRoot").innerHTML, /Domain Practice/);
  app.openMode("domainPractice");
  assert.equal(app.state.navigation.page, "domain-list");
  assert.equal((browser.elements.get("appRoot").innerHTML.match(/Practice \d+ exams/g) || []).length, 0);
  for (const domain of app.certification.domains) {
    assert.ok(app.modes.domainPractice.domains.find(item => item.id === domain.id).exams.length === 10);
    app.openDomain(domain.id);
    assert.equal((browser.elements.get("appRoot").innerHTML.match(/class="exam-card(?:\s[^"]*)?"/g) || []).length, 10);
  }
  const fullExamStates = app.modes.fullExam.exams.map(exam => app.getExamAvailability(exam, "fullExam").status);
  assert.equal(fullExamStates.join(","), [
    "complete", "incomplete", "missing", "missing", "missing",
    "missing", "missing", "missing", "missing", "missing"
  ].join(","));
  const domainExamStates = app.modes.domainPractice.domains.flatMap(domain =>
    domain.exams.map(exam => app.getExamAvailability(exam, "domainPractice", domain.id).status)
  );
  assert.equal(domainExamStates.length, 40);
  assert.ok(domainExamStates.every(status => status === "missing"));
  const warmupExamStates = app.modes.warmup.exams.map(exam => app.getExamAvailability(exam, "warmup").status);
  assert.equal(warmupExamStates.length, 10);
  assert.ok(warmupExamStates.every(status => status === "missing"));
  app.openMode("fullExam");
  assert.equal((browser.elements.get("appRoot").innerHTML.match(/class="exam-card(?:\s[^"]*)?"/g) || []).length, 10);
  app.openMode("warmup");
  assert.equal((browser.elements.get("appRoot").innerHTML.match(/class="exam-card(?:\s[^"]*)?"/g) || []).length, 10);
  app.openMode("domainPractice");
  app.openDomain("security");
  assert.equal(app.getModeExams("domainPractice", "security").length, 10);
  assert.match(browser.elements.get("appRoot").innerHTML, /Security Practice/);
  assert.match(browser.elements.get("appRoot").innerHTML, /Missing · 0\/15 questions/);
});

test("Full Exam keeps exact question and scoring requirements and partial study behavior", async () => {
  const browser = createBrowser();
  const app = await initialize(browser);
  assert.deepEqual(browser.scriptsLoaded, [
    "data/certifications/aws/dva-c03/full-exams/exam-01.js",
    "data/certifications/aws/dva-c03/full-exams/exam-02.js"
  ]);
  assert.equal(app.getExamAvailability({ id: "exam-01" }).status, "complete");
  assert.equal(app.getExamAvailability({ id: "exam-02" }).status, "incomplete");
  assert.equal(app.getExamAvailability({ id: "exam-03" }).status, "missing");

  app.startExam("exam-01", "simulation", "fullExam");
  const session = app.state.session;
  assert.equal(session.questionOrder.length, 65);
  assert.equal(session.durationSec, 160 * 60);
  assert.equal(session.expectedScoredCount, 50);
  assert.equal(session.expectedUnscoredCount, 15);
  const questionMap = app.getQuestionMap("exam-01");
  for (const item of session.questionOrder) {
    const question = questionMap[item.qid];
    assert.deepEqual([...item.optionOrder].sort(), Object.keys(question.options).sort());
    session.answers[question.id] = question.scored
      ? [...question.correctAnswers]
      : [Object.keys(question.options).find(key => !question.correctAnswers.includes(key))];
  }
  app.submitExam();
  assert.equal(app.state.lastResult.scoredCorrect, 50);
  assert.equal(app.state.lastResult.totalCorrect, 50);
  assert.equal(app.state.lastResult.overallPct, 76.9);
  assert.equal(app.state.lastResult.isComplete, true);

  app.startExam("exam-02", "study", "fullExam");
  assert.equal(app.state.session.questionOrder.length, 8);
  app.state.session = null;
  app.startExam("exam-02", "simulation", "fullExam");
  assert.equal(app.state.session, null);
});

test("Domain Practice banks are isolated to the selected domain and incomplete banks cannot simulate", async () => {
  const browser = createBrowser();
  const app = await initialize(browser);
  const targetDomain = app.certification.domains.find(domain => domain.id === "development");
  const sourceExam = app.getExamBank()["exam-01"];
  const targetBankId = "domain-development-exam-01";
  const bankMeta = { id: targetBankId, bankId: targetBankId };

  app.registerTestBank = questions => {
    browser.context.registerCertificationExam(app.certification.id, {
      examId: targetBankId,
      title: "Test-only bank",
      questions
    });
  };

  app.registerTestBank(cloneQuestions(
    sourceExam.questions.filter(question => question.domain !== targetDomain.name),
    targetBankId,
    1
  ));
  let availability = app.getExamAvailability(bankMeta, "domainPractice", targetDomain.id);
  assert.equal(availability.status, "incomplete");
  assert.ok(availability.validationErrors.some(error => error.includes("different practice domain")));
  app.startExam(targetBankId, "simulation", "domainPractice", targetDomain.id);
  assert.equal(app.state.session, null);

  const domainQuestions = sourceExam.questions.filter(question =>
    question.domain === targetDomain.name && question.scored === true
  );
  app.registerTestBank(cloneQuestions(domainQuestions, targetBankId, 14));
  availability = app.getExamAvailability(bankMeta, "domainPractice", targetDomain.id);
  assert.equal(availability.status, "incomplete");
  assert.equal(availability.questionCount, 14);
  assert.equal(availability.validationErrors.length, 0);
  app.startExam(targetBankId, "study", "domainPractice", targetDomain.id);
  assert.equal(app.state.session.questionOrder.length, 14);
  assert.ok(app.state.session.questionOrder.every(item =>
    app.getQuestionMap(targetBankId)[item.qid].domain === targetDomain.name
  ));
  for (const question of app.getExamBank()[targetBankId].questions) {
    app.state.session.answers[question.id] = [...question.correctAnswers];
  }
  app.submitExam();
  assert.equal(app.state.lastResult.modality, "domainPractice");
  assert.equal(app.state.lastResult.domainId, targetDomain.id);
  assert.equal(app.state.lastResult.isComplete, false);
  assert.equal(app.state.lastResult.domainStats.filter(item => item.totalAll > 0).length, 1);
  assert.equal(JSON.parse(browser.storage.get("dva_c03_exam_history_v1"))[0].modality, "domainPractice");

  app.registerTestBank(cloneQuestions(domainQuestions, targetBankId));
  availability = app.getExamAvailability(bankMeta, "domainPractice", targetDomain.id);
  assert.equal(availability.status, "complete");
  app.startExam(targetBankId, "simulation", "domainPractice", targetDomain.id);
  for (const [index, question] of app.getExamBank()[targetBankId].questions.entries()) {
    if (index < 12) app.state.session.answers[question.id] = [...question.correctAnswers];
  }
  app.submitExam();
  assert.equal(app.state.lastResult.passStatus, true);
  assert.equal(app.state.lastResult.overallPct, 80);
});

test("Warmup requires its own 20-question mixed-domain bank and reports informational domain results", async () => {
  const browser = createBrowser();
  const app = await initialize(browser);
  assert.equal(app.getExamAvailability({ id: "warmup-01", bankId: "warmup-01" }, "warmup").status, "missing");
  assert.equal(app.getExamBank()["warmup-01"], undefined);

  const sourceQuestions = app.getExamBank()["exam-01"].questions;
  const mixedQuestions = app.certification.domains.flatMap(domain =>
    sourceQuestions.filter(question => question.domain === domain.name && question.scored === true).slice(0, 5)
  );
  const warmupQuestions = cloneQuestions(mixedQuestions, "warmup-01");
  browser.context.registerCertificationExam(app.certification.id, {
    examId: "warmup-01",
    title: "Test-only incomplete Warmup",
    questions: warmupQuestions.slice(0, 19)
  });
  let availability = app.getExamAvailability({ id: "warmup-01", bankId: "warmup-01" }, "warmup");
  assert.equal(availability.status, "incomplete");
  assert.equal(availability.questionCount, 19);
  app.startExam("warmup-01", "simulation", "warmup");
  assert.equal(app.state.session, null);

  browser.context.registerCertificationExam(app.certification.id, {
    examId: "warmup-01",
    title: "Test-only Warmup",
    questions: warmupQuestions
  });
  availability = app.getExamAvailability({ id: "warmup-01", bankId: "warmup-01" }, "warmup");
  assert.equal(availability.status, "complete");
  assert.equal(availability.questionCount, 20);
  assert.equal(app.modes.warmup.passing, null);

  app.startExam("warmup-01", "simulation", "warmup");
  assert.equal(app.state.session.durationSec, 30 * 60);
  for (const question of warmupQuestions) app.state.session.answers[question.id] = [...question.correctAnswers];
  app.submitExam();
  assert.equal(app.state.lastResult.passStatus, null);
  assert.equal(app.state.lastResult.passingScorePercent, null);
  assert.equal(app.state.lastResult.isComplete, true);
  assert.equal(app.state.lastResult.overallPct, 100);
  assert.equal(app.state.lastResult.domainStats.filter(domain => domain.totalAll > 0).length, 4);
  assert.match(browser.elements.get("appRoot").innerHTML, /INFORMATIONAL RESULT/);
  assert.match(browser.elements.get("appRoot").innerHTML, /no required passing score/);
});

test("legacy localStorage session and history restore with Full Exam defaults", async () => {
  const bankContext = createBrowser();
  const app = await initialize(bankContext);
  const firstQuestion = app.getExamBank()["exam-01"].questions[0];
  const savedSession = {
    attemptId: "legacy-attempt",
    examId: "exam-01",
    mode: "study",
    startedAt: Date.now(),
    durationSec: 9600,
    currentIndex: 0,
    questionOrder: [{ qid: firstQuestion.id, optionOrder: Object.keys(firstQuestion.options) }],
    answers: {},
    submitted: {},
    marked: {}
  };
  const legacy = createBrowser({
    dva_c03_active_session_v1: JSON.stringify(savedSession),
    dva_c03_exam_history_v1: JSON.stringify([
      { examId: "exam-01", completedAt: "2026-01-01", scoredPct: 82, overallPct: 78 }
    ])
  });
  const legacyApp = await initialize(legacy);
  assert.equal(legacyApp.state.session.attemptId, "legacy-attempt");
  assert.equal(legacyApp.state.session.modality, "fullExam");
  assert.equal(legacyApp.getHistory().length, 1);
  legacyApp.goHome();
  legacyApp.openMode("fullExam");
  assert.match(legacy.elements.get("appRoot").innerHTML, /Recent Full Exam Results/);
});

test("timer expires automatically and standalone executes the same configured banks", async () => {
  const timed = createBrowser();
  const app = await initialize(timed);
  app.startExam("exam-01", "simulation", "fullExam");
  const session = app.state.session;
  const timer = timed.intervals.get(app.state.timerInterval);
  session.startedAt = Date.now() - (session.durationSec - 14 * 60) * 1000;
  timer();
  assert.equal(session.timerWarningsShown[15], true);
  session.startedAt = Date.now() - session.durationSec * 1000 - 1000;
  timer();
  assert.equal(app.state.lastResult.autoExpired, true);

  const standalone = createBrowser({}, true);
  const standaloneApp = await initialize(standalone);
  assert.equal(Object.keys(standaloneApp.getExamBank()).length, 2);
  assert.equal(standalone.scriptsLoaded.length, 0);
  assert.equal(standaloneApp.getExamAvailability({ id: "exam-01" }).status, "complete");
});
