window.DVA_C03_EXAMS = window.DVA_C03_EXAMS || {};
  window.registerDvaExam = function(examObj) {
    if (examObj && examObj.examId) {
      window.DVA_C03_EXAMS[examObj.examId] = examObj;
    }
  };
