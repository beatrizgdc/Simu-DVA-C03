(function() {
  window.CERTIFICATION_CONFIGS = window.CERTIFICATION_CONFIGS || {};

  const createExamCatalog = (count, createExam) =>
    Array.from({ length: count }, (_, index) => createExam(index + 1));

  window.CERTIFICATION_CONFIGS["aws-dva-c03"] = {
  id: "aws-dva-c03",
  name: "AWS Certified Developer – Associate",
  provider: "Amazon Web Services",
  code: "DVA-C03",
  storagePrefix: "dva_c03_",
  storageKeys: {
    activeSession: "active_session_v1",
    history: "exam_history_v1",
    customPacks: "custom_packs_v1"
  },
  questionBanks: [
    {
      modality: "fullExam",
      examId: "exam-01",
      src: "data/certifications/aws/dva-c03/full-exams/exam-01.js"
    },
    {
      modality: "fullExam",
      examId: "exam-02",
      src: "data/certifications/aws/dva-c03/full-exams/exam-02.js"
    }
  ],
  domains: [
    {
      id: "development",
      shortName: "Development",
      name: "Domain 1: Development with AWS Services",
      weightPercent: 30,
      scoredQuestionCount: 15
    },
    {
      id: "security",
      shortName: "Security",
      name: "Domain 2: Security",
      weightPercent: 26,
      scoredQuestionCount: 13
    },
    {
      id: "testing-deployment",
      shortName: "Testing and Deployment",
      name: "Domain 3: Testing and Deployment",
      weightPercent: 22,
      scoredQuestionCount: 11
    },
    {
      id: "troubleshooting-optimization",
      shortName: "Troubleshooting and Optimization",
      name: "Domain 4: Troubleshooting and Optimization",
      weightPercent: 22,
      scoredQuestionCount: 11
    }
  ],
  modes: {
    fullExam: {
      label: "Full Exam",
      description: "Complete certification-length simulations.",
      questionCount: 65,
      durationMinutes: 160,
      simulationCount: 10,
      exams: [
        {
          id: "exam-01",
          number: 1,
          title: "Practice Exam 1",
          src: "data/certifications/aws/dva-c03/full-exams/exam-01.js",
          description: "Balanced full-blueprint baseline across Lambda, DynamoDB, API Gateway, IAM/KMS, Bedrock security, CI/CD, and X-Ray."
        },
        {
          id: "exam-02",
          number: 2,
          title: "Practice Exam 2",
          src: "data/certifications/aws/dva-c03/full-exams/exam-02.js",
          description: "ECS/EKS/Fargate deployments, SQS/SNS/EventBridge patterns, Bedrock Guardrails, and CloudWatch Logs Insights."
        },
        {
          id: "exam-03",
          number: 3,
          title: "Practice Exam 3",
          src: "data/certifications/aws/dva-c03/full-exams/exam-03.js",
          description: "DynamoDB GSIs/LSIs/transactions, ElastiCache & DAX, Kinesis Data Streams, and exponential backoff."
        },
        {
          id: "exam-04",
          number: 4,
          title: "Practice Exam 4",
          src: "data/certifications/aws/dva-c03/full-exams/exam-04.js",
          description: "Cognito federation, STS AssumeRole, KMS envelope encryption, Bedrock AgentCore HITL & session isolation."
        },
        {
          id: "exam-05",
          number: 5,
          title: "Practice Exam 5",
          src: "data/certifications/aws/dva-c03/full-exams/exam-05.js",
          description: "CodePipeline, CodeDeploy canary/blue-green hooks, SAM/CDK testing, ECR lifecycle, and AppConfig."
        },
        {
          id: "exam-06",
          number: 6,
          title: "Practice Exam 6",
          src: "data/certifications/aws/dva-c03/full-exams/exam-06.js",
          description: "AWS X-Ray annotations/subsegments, Lambda Power Tuning & Provisioned Concurrency, RDS Proxy."
        },
        {
          id: "exam-07",
          number: 7,
          title: "Practice Exam 7",
          src: "data/certifications/aws/dva-c03/full-exams/exam-07.js",
          description: "API Gateway VTL/validation, Kinesis enhanced fan-out, Kiro spec-driven development, and S3/CloudFront presigned URLs."
        },
        {
          id: "exam-08",
          number: 8,
          title: "Practice Exam 8",
          src: "data/certifications/aws/dva-c03/full-exams/exam-08.js",
          description: "Cross-account permissions, VPC Lambda networking, partial batch failures, and CloudFormation rollbacks."
        },
        {
          id: "exam-09",
          number: 9,
          title: "Practice Exam 9",
          src: "data/certifications/aws/dva-c03/full-exams/exam-09.js",
          description: "Secrets Manager rotation, PrivateLink for Bedrock, PII/PHI redaction, and ACM/Private CA."
        },
        {
          id: "exam-10",
          number: 10,
          title: "Practice Exam 10",
          src: "data/certifications/aws/dva-c03/full-exams/exam-10.js",
          description: "Comprehensive synthesis of all four DVA-C03 domains and AI developer workflows."
        }
      ],
      scoring: {
        scoredQuestionCount: 50,
        unscoredQuestionCount: 15
      },
      passing: {
        thresholdPercent: 75,
        comparison: "greater-than",
        appliesTo: "scored-questions"
      },
      distribution: {
        useCertificationScoredDomainCounts: true
      }
    },
    domainPractice: {
      label: "Domain Practice",
      description: "Practice one certification domain at a time.",
      questionCount: 15,
      durationMinutes: 30,
      simulationsPerDomain: 10,
      domains: [
        {
          id: "development",
          exams: createExamCatalog(10, number => ({
            id: `domain-development-exam-${String(number).padStart(2, "0")}`,
            bankId: `domain-development-exam-${String(number).padStart(2, "0")}`,
            number,
            title: `Development Practice ${number}`,
            src: `data/certifications/aws/dva-c03/domain-practice/development/exam-${String(number).padStart(2, "0")}.js`
          }))
        },
        {
          id: "security",
          exams: createExamCatalog(10, number => ({
            id: `domain-security-exam-${String(number).padStart(2, "0")}`,
            bankId: `domain-security-exam-${String(number).padStart(2, "0")}`,
            number,
            title: `Security Practice ${number}`,
            src: `data/certifications/aws/dva-c03/domain-practice/security/exam-${String(number).padStart(2, "0")}.js`
          }))
        },
        {
          id: "testing-deployment",
          exams: createExamCatalog(10, number => ({
            id: `domain-testing-deployment-exam-${String(number).padStart(2, "0")}`,
            bankId: `domain-testing-deployment-exam-${String(number).padStart(2, "0")}`,
            number,
            title: `Testing and Deployment Practice ${number}`,
            src: `data/certifications/aws/dva-c03/domain-practice/testing-deployment/exam-${String(number).padStart(2, "0")}.js`
          }))
        },
        {
          id: "troubleshooting-optimization",
          exams: createExamCatalog(10, number => ({
            id: `domain-troubleshooting-optimization-exam-${String(number).padStart(2, "0")}`,
            bankId: `domain-troubleshooting-optimization-exam-${String(number).padStart(2, "0")}`,
            number,
            title: `Troubleshooting and Optimization Practice ${number}`,
            src: `data/certifications/aws/dva-c03/domain-practice/troubleshooting-optimization/exam-${String(number).padStart(2, "0")}.js`
          }))
        }
      ],
      scoring: {
        scoredQuestionCount: 15,
        unscoredQuestionCount: 0
      },
      passing: {
        thresholdPercent: 75,
        comparison: "greater-than",
        appliesTo: "all-questions"
      },
      distribution: {
        domainScoped: true
      }
    },
    warmup: {
      label: "Warmup",
      description: "Short mixed-domain review sessions.",
      questionCount: 20,
      durationMinutes: 30,
      simulationCount: 10,
      exams: createExamCatalog(10, number => ({
        id: `warmup-${String(number).padStart(2, "0")}`,
        bankId: `warmup-${String(number).padStart(2, "0")}`,
        number,
        title: `Warmup ${number}`,
        src: `data/certifications/aws/dva-c03/warmup/exam-${String(number).padStart(2, "0")}.js`
      })),
      scoring: {
        scoredQuestionCount: 20,
        unscoredQuestionCount: 0
      },
      passing: null,
      distribution: {
        requireAllDomains: true
      }
    }
  }
  };
})();
