window.CERTIFICATION_EXAMS = window.CERTIFICATION_EXAMS || {};
window.DVA_C03_EXAMS = window.DVA_C03_EXAMS || {};

window.registerCertificationExam = function(certificationId, examObj) {
  if (!certificationId || !examObj || !examObj.examId) return;
  const exams = window.CERTIFICATION_EXAMS[certificationId] =
    window.CERTIFICATION_EXAMS[certificationId] || {};
  exams[examObj.examId] = examObj;
};

window.loadCertificationQuestionBanks = function(certificationId, bankManifest) {
  const banks = Array.isArray(bankManifest) ? bankManifest : [];
  return banks.reduce((loadPromise, bank) => loadPromise.then(() => {
    const exams = window.CERTIFICATION_EXAMS[certificationId] || {};
    if (exams[bank.examId]) return undefined;

    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.async = false;
      script.src = bank.src;
      script.onload = () => {
        const loadedExams = window.CERTIFICATION_EXAMS[certificationId] || {};
        if (!loadedExams[bank.examId]) {
          reject(new Error(`Question bank "${bank.examId}" did not register after loading.`));
          return;
        }
        resolve();
      };
      script.onerror = () => reject(new Error(`Unable to load question bank: ${bank.src}`));
      document.head.appendChild(script);
    });
  }), Promise.resolve());
};

window.registerDvaExam = function(examObj) {
  if (!examObj || !examObj.examId) return;
  window.DVA_C03_EXAMS[examObj.examId] = examObj;
  const certificationId = window.APP_CONFIG && window.APP_CONFIG.defaultCertificationId;
  if (certificationId) {
    window.registerCertificationExam(certificationId, examObj);
  }
};
