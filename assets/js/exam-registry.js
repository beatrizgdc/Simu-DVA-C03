window.CERTIFICATION_EXAMS = window.CERTIFICATION_EXAMS || {};
window.DVA_C03_EXAMS = window.DVA_C03_EXAMS || {};

window.registerCertificationExam = function(certificationId, examObj) {
  if (!certificationId || !examObj || !examObj.examId) return;
  const exams = window.CERTIFICATION_EXAMS[certificationId] =
    window.CERTIFICATION_EXAMS[certificationId] || {};
  exams[examObj.examId] = examObj;
};

window.registerDvaExam = function(examObj) {
  if (!examObj || !examObj.examId) return;
  window.DVA_C03_EXAMS[examObj.examId] = examObj;
  const certificationId = window.APP_CONFIG && window.APP_CONFIG.defaultCertificationId;
  if (certificationId) {
    window.registerCertificationExam(certificationId, examObj);
  }
};
