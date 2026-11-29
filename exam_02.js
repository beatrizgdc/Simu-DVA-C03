// AWS Certified Developer - Associate (DVA-C03) - Practice Exam 2 (65 Questions)
window.registerDvaExam({
  "examId": "exam-02",
  "examNumber": 2,
  "title": "Practice Exam 2: Microservices, Containers & AI Guardrails",
  "version": "DVA-C03 (2026)",
  "questions": [
    {
      "id": "DVA03-E02-Q01",
      "examId": "exam-02",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 – Microservices communication",
      "difficulty": "Easy",
      "type": "single",
      "scored": true,
      "question": "A checkout service must notify an inventory service that an order was placed. The inventory service may be unavailable briefly, and checkout must still accept orders. Which integration best meets the requirement?",
      "options": {
        "A": "Publish an order event to an Amazon SQS queue consumed by the inventory service.",
        "B": "Call the inventory service synchronously and retry until it responds.",
        "C": "Write the event to an EC2 instance local file.",
        "D": "Store the event in an application process variable."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "SQS durably buffers messages and decouples the producer from temporary consumer outages.",
      "explanations": {
        "A": "Correct. SQS durably buffers messages and decouples the producer from temporary consumer outages.",
        "B": "Incorrect. Call the inventory service synchronously and retry until it responds. does not satisfy the key requirement in this scenario. SQS durably buffers messages and decouples the producer from temporary consumer outages.",
        "C": "Incorrect. Write the event to an EC2 instance local file. does not satisfy the key requirement in this scenario. SQS durably buffers messages and decouples the producer from temporary consumer outages.",
        "D": "Incorrect. Store the event in an application process variable. does not satisfy the key requirement in this scenario. SQS durably buffers messages and decouples the producer from temporary consumer outages."
      }
    },
    {
      "id": "DVA03-E02-Q02",
      "examId": "exam-02",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 – Event-driven integration",
      "difficulty": "Easy",
      "type": "single",
      "scored": true,
      "question": "A set of microservices must react independently when a customer account is created. Some consumers need filtering by event attributes, and new consumers should be added without changing the producer. Which service is the best event router?",
      "options": {
        "A": "Amazon EventBridge event bus with rules and targets.",
        "B": "An Amazon EBS volume shared by all services.",
        "C": "An Application Load Balancer listener rule forwarding every event to one target.",
        "D": "AWS CloudFormation stack outputs."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "EventBridge routes events to multiple targets using rules and event patterns, allowing producers and consumers to evolve independently.",
      "explanations": {
        "A": "Correct. EventBridge routes events to multiple targets using rules and event patterns, allowing producers and consumers to evolve independently.",
        "B": "Incorrect. An Amazon EBS volume shared by all services. does not satisfy the key requirement in this scenario. EventBridge routes events to multiple targets using rules and event patterns, allowing producers and consumers to evolve independently.",
        "C": "Incorrect. An Application Load Balancer listener rule forwarding every event to one target. does not satisfy the key requirement in this scenario. EventBridge routes events to multiple targets using rules and event patterns, allowing producers and consumers to evolve independently.",
        "D": "Incorrect. AWS CloudFormation stack outputs. does not satisfy the key requirement in this scenario. EventBridge routes events to multiple targets using rules and event patterns, allowing producers and consumers to evolve independently."
      }
    },
    {
      "id": "DVA03-E02-Q03",
      "examId": "exam-02",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 – SQS visibility timeout",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A worker takes about 90 seconds to process a message from an SQS standard queue. The visibility timeout is 30 seconds, so another worker sometimes receives the same message before processing finishes. What should the developer do?",
      "options": {
        "A": "Set the visibility timeout longer than the expected processing time and extend it when necessary.",
        "B": "Set the message retention period to 30 seconds.",
        "C": "Enable long polling with a one-second wait time.",
        "D": "Change the queue to FIFO; FIFO removes visibility timeout behavior."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "The visibility timeout prevents other consumers from receiving a message while it is being processed. It should exceed normal processing duration, with extensions for variable workloads.",
      "explanations": {
        "A": "Correct. The visibility timeout prevents other consumers from receiving a message while it is being processed. It should exceed normal processing duration, with extensions for variable workloads.",
        "B": "Incorrect. Set the message retention period to 30 seconds. does not satisfy the key requirement in this scenario. The visibility timeout prevents other consumers from receiving a message while it is being processed. It should exceed normal processing duration, with extensions for variable workloads.",
        "C": "Incorrect. Enable long polling with a one-second wait time. does not satisfy the key requirement in this scenario. The visibility timeout prevents other consumers from receiving a message while it is being processed. It should exceed normal processing duration, with extensions for variable workloads.",
        "D": "Incorrect. Change the queue to FIFO; FIFO removes visibility timeout behavior. does not satisfy the key requirement in this scenario. The visibility timeout prevents other consumers from receiving a message while it is being processed. It should exceed normal processing duration, with extensions for variable workloads."
      }
    },
    {
      "id": "DVA03-E02-Q04",
      "examId": "exam-02",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 – FIFO deduplication",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A payment event must be processed in order for each customer, and duplicate sends within a short interval must be suppressed. Which SQS configuration is appropriate?",
      "options": {
        "A": "A FIFO queue using a message group ID per customer and content-based or explicit deduplication.",
        "B": "A standard queue with a larger visibility timeout.",
        "C": "A dead-letter queue with a redrive policy.",
        "D": "An SNS email subscription."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "FIFO queues preserve ordering within message groups and provide deduplication using a deduplication ID or content-based deduplication.",
      "explanations": {
        "A": "Correct. FIFO queues preserve ordering within message groups and provide deduplication using a deduplication ID or content-based deduplication.",
        "B": "Incorrect. A standard queue with a larger visibility timeout. does not satisfy the key requirement in this scenario. FIFO queues preserve ordering within message groups and provide deduplication using a deduplication ID or content-based deduplication.",
        "C": "Incorrect. A dead-letter queue with a redrive policy. does not satisfy the key requirement in this scenario. FIFO queues preserve ordering within message groups and provide deduplication using a deduplication ID or content-based deduplication.",
        "D": "Incorrect. An SNS email subscription. does not satisfy the key requirement in this scenario. FIFO queues preserve ordering within message groups and provide deduplication using a deduplication ID or content-based deduplication."
      }
    },
          "correctAnswers": [
        "A"
      ],
      "generalExplanation": "FIFO queues preserve ordering within message groups and provide deduplication using a deduplication ID or content-based deduplication.",
      "explanations": {
        "A": "Correct. FIFO queues preserve ordering within message groups and provide deduplication using a deduplication ID or content-based deduplication.",
        "B": "Incorrect. A standard queue with a larger visibility timeout. does not satisfy the key requirement in this scenario. FIFO queues preserve ordering within message groups and provide deduplication using a deduplication ID or content-based deduplication.",
        "C": "Incorrect. A dead-letter queue with a redrive policy. does not satisfy the key requirement in this scenario. FIFO queues preserve ordering within message groups and provide deduplication using a deduplication ID or content-based deduplication.",
        "D": "Incorrect. An SNS email subscription. does not satisfy the key requirement in this scenario. FIFO queues preserve ordering within message groups and provide deduplication using a deduplication ID or content-based deduplication."
      }
    },
    {
      "id": "DVA03-E02-Q05",
      "examId": "exam-02",
      "domain": "Domain 2: Security",
      "skill": "Task 2.1 – Multiple response: temporary credentials",
      "difficulty": "Medium",
      "type": "multi",
      "scored": true,
      "question": "A workload running outside AWS needs temporary credentials to access an S3 bucket in a different account. Select TWO controls that support a secure role-assumption design.",
      "options": {
        "A": "Configure the target role trust policy to trust the workload’s identity provider or authorized source role.",
        "B": "Use STS AssumeRole or the appropriate federation flow to obtain temporary credentials.",
        "C": "Store permanent root access keys in the workload configuration.",
        "D": "Disable the target bucket policy and make the bucket public.",
        "E": "Reuse an expired session token indefinitely."
      },
      "correctAnswers": [
        "A",
        "B"
      ],
      "generalExplanation": "A secure federation or cross-account design establishes who may assume the role and uses STS to issue temporary credentials.",
      "explanations": {
        "A": "Correct. A secure federation or cross-account design establishes who may assume the role and uses STS to issue temporary credentials.",
        "B": "Correct. A secure federation or cross-account design establishes who may assume the role and uses STS to issue temporary credentials.",
        "C": "Incorrect. Store permanent root access keys in the workload configuration. does not satisfy the key requirement in this scenario. A secure federation or cross-account design establishes who may assume the role and uses STS to issue temporary credentials.",
        "D": "Incorrect. Disable the target bucket policy and make the bucket public. does not satisfy the key requirement in this scenario. A secure federation or cross-account design establishes who may assume the role and uses STS to issue temporary credentials.",
        "E": "Incorrect. Reuse an expired session token indefinitely. does not satisfy the key requirement in this scenario. A secure federation or cross-account design establishes who may assume the role and uses STS to issue temporary credentials."
      }
    },
    {
      "id": "DVA03-E02-Q06",
      "examId": "exam-02",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 – SNS fanout",
      "difficulty": "Easy",
      "type": "single",
      "scored": true,
      "question": "An application must send the same notification to an SQS queue for billing and another queue for analytics. The publisher should make one publish call. Which pattern should be used?",
      "options": {
        "A": "An SNS topic with both SQS queues subscribed.",
        "B": "One SQS queue polled by both services with competing consumers.",
        "C": "A DynamoDB table with a scan performed by each service.",
        "D": "A Lambda function that writes to an EBS volume."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "SNS fanout delivers a published message to multiple subscribed endpoints; separate SQS queues allow each consumer to process independently.",
      "explanations": {
        "A": "Correct. SNS fanout delivers a published message to multiple subscribed endpoints; separate SQS queues allow each consumer to process independently.",
        "B": "Incorrect. One SQS queue polled by both services with competing consumers. does not satisfy the key requirement in this scenario. SNS fanout delivers a published message to multiple subscribed endpoints; separate SQS queues allow each consumer to process independently.",
        "C": "Incorrect. A DynamoDB table with a scan performed by each service. does not satisfy the key requirement in this scenario. SNS fanout delivers a published message to multiple subscribed endpoints; separate SQS queues allow each consumer to process independently.",
        "D": "Incorrect. A Lambda function that writes to an EBS volume. does not satisfy the key requirement in this scenario. SNS fanout delivers a published message to multiple subscribed endpoints; separate SQS queues allow each consumer to process independently."
      }
    },
    {
      "id": "DVA03-E02-Q07",
      "examId": "exam-02",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 – Step Functions orchestration",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A container-based order workflow must call inventory, payment, and shipping services in sequence. A failed payment should trigger a compensating cancellation step, while transient service errors should be retried. Which service most directly provides this orchestration?",
      "options": {
        "A": "AWS Step Functions with task states, Retry, Catch, and a compensation branch.",
        "B": "Amazon CloudFront with an origin group.",
        "C": "AWS CodeArtifact with package versions.",
        "D": "Amazon Route 53 health checks."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Step Functions models multi-step workflows and supports retries, error handling, branching, and compensation logic without requiring custom orchestration code.",
      "explanations": {
        "A": "Correct. Step Functions models multi-step workflows and supports retries, error handling, branching, and compensation logic without requiring custom orchestration code.",
        "B": "Incorrect. Amazon CloudFront with an origin group. does not satisfy the key requirement in this scenario. Step Functions models multi-step workflows and supports retries, error handling, branching, and compensation logic without requiring custom orchestration code.",
        "C": "Incorrect. AWS CodeArtifact with package versions. does not satisfy the key requirement in this scenario. Step Functions models multi-step workflows and supports retries, error handling, branching, and compensation logic without requiring custom orchestration code.",
        "D": "Incorrect. Amazon Route 53 health checks. does not satisfy the key requirement in this scenario. Step Functions models multi-step workflows and supports retries, error handling, branching, and compensation logic without requiring custom orchestration code."
      }
    },
    {
      "id": "DVA03-E02-Q08",
      "examId": "exam-02",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 – ECS service discovery",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A service running on Amazon ECS must discover other services by DNS name as tasks scale in and out. Which solution is appropriate?",
