// AWS Certified Developer - Associate (DVA-C03) - Practice Exam 1 (65 Questions)
window.registerDvaExam({
  "examId": "exam-01",
  "examNumber": 1,
  "title": "Practice Exam 1: Core Serverless, IAM & Event-Driven Foundations",
  "version": "DVA-C03 (2026)",
  "questions": [
    {
      "id": "DVA03-E01-Q01",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 / Skill 1.1.1 \u2013 Loosely Coupled Architectures",
      "difficulty": "Easy",
      "type": "single",
      "scored": true,
      "question": "An e-commerce order service writes new orders to an Amazon RDS database and synchronously calls a downstream invoice-generation microservice over HTTP. During flash sales, spikes in order traffic overwhelm the invoice service, causing HTTP timeouts and dropped order confirmations. Which architectural change decouples the two services while ensuring no invoice requests are lost?",
      "options": {
        "A": "Configure the order service to publish order events to an Amazon SQS standard queue and have invoice workers poll the queue asynchronously.",
        "B": "Increase the HTTP client timeout in the order service to 60 seconds and add an Application Load Balancer in front of the invoice service.",
        "C": "Replace the synchronous HTTP call with an Amazon SNS topic that pushes messages directly to the invoice microservice over HTTP/S.",
        "D": "Store invoice payloads in Amazon ElastiCache for Redis and configure the invoice service to poll cache keys every 100 milliseconds."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Amazon SQS acts as a durable message buffer between producers and consumers. By decoupling order ingestion from invoice generation via SQS, traffic spikes are absorbed in the queue without blocking order confirmations or dropping requests.",
      "explanations": {
        "A": "Correct. An SQS standard queue durably persists order messages and lets invoice workers consume them at their own sustainable pace, preventing cascading timeouts during traffic bursts.",
        "B": "Incorrect. Increasing client timeouts still keeps the order service tightly coupled and ties up worker threads while waiting for a slow or overloaded downstream service.",
        "C": "Incorrect. Amazon SNS pushes notifications immediately to HTTP/S endpoints without buffering messages for an overwhelmed subscriber; if the invoice service is overloaded, push deliveries will still fail.",
        "D": "Incorrect. ElastiCache is an in-memory cache rather than a durable message broker, and polling cache keys at high frequency introduces unnecessary CPU overhead and risks data loss on eviction."
      }
    },
    {
      "id": "DVA03-E01-Q02",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 / Skill 1.1.2 \u2013 Synchronous vs. Asynchronous Patterns",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A media platform exposes an Amazon API Gateway REST API where users upload video metadata and trigger a multi-step transcoding and thumbnail workflow that takes up to 12 minutes to finish. Clients expect an immediate HTTP 202 Accepted response containing a job tracking ID. Which integration pattern meets these requirements with the lowest operational overhead?",
      "options": {
        "A": "Integrate API Gateway directly with AWS Step Functions using the StartExecution action to start a Standard workflow asynchronously and return the execution ARN.",
        "B": "Integrate API Gateway with an AWS Lambda function using Lambda proxy integration that runs the 12-minute transcoding job synchronously before returning a response.",
        "C": "Integrate API Gateway with an AWS Step Functions Express workflow using StartSyncExecution and increase the API Gateway integration timeout to 15 minutes.",
        "D": "Configure API Gateway to write the request to Amazon Kinesis Data Firehose and return the Firehose record ID to the client."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "API Gateway REST APIs have a maximum integration timeout (29 seconds default, configurable via quota increase, never suited for 12-minute synchronous waits). Starting an AWS Step Functions Standard workflow asynchronously via direct AWS service integration returns the execution ARN immediately (HTTP 200/202) while orchestrating long-running background steps.",
      "explanations": {
        "A": "Correct. Direct API Gateway service integration with Step Functions StartExecution initiates a Standard workflow asynchronously, immediately returning an execution ARN that serves as the tracking ID without needing glue Lambda code.",
        "B": "Incorrect. Synchronous API Gateway and Lambda proxy invocations cannot hold an HTTP connection open for 12 minutes, causing client and gateway timeouts.",
        "C": "Incorrect. Step Functions Express workflows have a maximum execution duration of 5 minutes and StartSyncExecution blocks synchronously, violating the 12-minute runtime requirement.",
        "D": "Incorrect. Kinesis Data Firehose is designed for streaming data delivery to storage/analytics destinations such as Amazon S3 or OpenSearch, not orchestrating multi-step transcoding workflows."
      }
    },
    {
      "id": "DVA03-E01-Q03",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 / Skill 1.1.3 \u2013 Fault Tolerance and Retry Strategies",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A Python microservice running on Amazon ECS calls an external partner REST API and occasionally receives HTTP 429 (Too Many Requests) and HTTP 503 (Service Unavailable) responses during peak windows. When hundreds of ECS tasks retry simultaneously at fixed 2-second intervals, the partner API remains degraded. How should the developer modify the retry logic to restore stability?",
      "options": {
        "A": "Implement exponential backoff with random jitter and honor the partner API's Retry-After response header when present.",
        "B": "Configure a tight retry loop with zero delay for up to 50 attempts so requests succeed as soon as a slot opens.",
        "C": "Switch to linear backoff with a fixed 5-second delay across all ECS tasks and disable client-side connection timeouts.",
        "D": "Catch HTTP 429 and HTTP 503 errors and immediately re-publish the failed payload to the front of an Amazon SQS FIFO queue."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Synchronized retries create a 'thundering herd' problem that prevents overloaded endpoints from recovering. Adding exponential backoff increases the wait interval geometrically between attempts, while random jitter decorrelates retry timestamps across distributed tasks.",
      "explanations": {
        "A": "Correct. Exponential backoff with jitter spreads out retry attempts across ECS tasks over time, and honoring Retry-After avoids wasted calls before the upstream rate limiter resets.",
        "B": "Incorrect. Immediate, tight-loop retries amplify traffic against an already throttled API and worsen cascading failures.",
        "C": "Incorrect. Fixed linear delays without jitter still cause synchronized waves of retries across concurrent tasks, and disabling timeouts can hang worker threads indefinitely.",
        "D": "Incorrect. SQS FIFO queues do not support inserting messages at the 'front' of a queue, and immediately cycling failed messages without backoff still hammers the partner API."
      }
    },
    {
      "id": "DVA03-E01-Q04",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 / Skill 1.1.4 \u2013 API Gateway Transformations & Validation",
      "difficulty": "Hard",
      "type": "single",
      "scored": true,
      "question": "A developer manages an Amazon API Gateway REST API backed by an AWS Lambda function. Upstream clients frequently send malformed JSON payloads missing required fields or containing invalid data types, resulting in avoidable Lambda invocations and compute charges. Additionally, the legacy backend expects a slightly reshaped JSON structure. Which configuration addresses both requirements with minimal code changes?",
      "options": {
        "A": "Attach a JSON Schema Request Validator model to the API Gateway method to reject invalid payloads at the gateway, and use a Velocity Template Language (VTL) mapping template to reshape valid requests.",
        "B": "Convert the REST API to an Amazon API Gateway HTTP API and enable automatic payload schema validation and VTL body mapping templates.",
        "C": "Deploy an AWS WAF web ACL with a managed SQL injection rule group on the API Gateway stage to validate JSON field types before invoking Lambda.",
        "D": "Enable API Gateway stage caching with a 60-second TTL so invalid requests are served cached error responses without invoking Lambda."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Amazon API Gateway REST APIs natively support JSON Schema request validation (returning HTTP 400 Bad Request before invoking the backend integration) and Velocity Template Language (VTL) mapping templates to transform request/response bodies.",
      "explanations": {
        "A": "Correct. API Gateway REST API request validators enforce JSON Schema constraints before Lambda is invoked, saving compute costs, while VTL mapping templates transform the payload shape at the integration layer.",
        "B": "Incorrect. API Gateway HTTP APIs do not support JSON Schema request body validation or VTL body mapping templates.",
        "C": "Incorrect. AWS WAF inspects HTTP traffic for web exploits such as SQL injection and XSS, not application-specific JSON Schema field validation or payload transformation.",
        "D": "Incorrect. Stage caching caches HTTP 200 backend responses based on cache keys; it does not validate JSON schemas or reshape request payloads."
      }
    },
    {
      "id": "DVA03-E01-Q05",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 / Skill 1.1.5 \u2013 AWS SDK Pagination and APIs",
      "difficulty": "Easy",
      "type": "single",
      "scored": true,
      "question": "A developer writes a Node.js script using the AWS SDK for JavaScript v3 to list all objects in an Amazon S3 bucket containing 45,000 objects. When the script runs, it returns only 1,000 object keys and stops without throwing an error. What is the root cause and how should the developer resolve it?",
      "options": {
        "A": "ListObjectsV2 returns a maximum of 1,000 keys per response; use the SDK's paginateListObjectsV2 paginator or loop using NextContinuationToken until IsTruncated is false.",
        "B": "The IAM role attached to the script has a default quota of 1,000 S3 API items per session; call STS AssumeRole to refresh credentials every 1,000 objects.",
        "C": "Amazon S3 eventual consistency hides objects beyond the first 1,000 keys; pass ConsistencyLevel='STRONG' in the ListObjectsV2Command input.",
        "D": "Set MaxKeys to 50000 in the ListObjectsV2Command input so Amazon S3 returns all 45,000 object keys in a single response."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Many AWS service list/describe APIs paginate results to bound response payload size. Amazon S3 ListObjectsV2 caps each page at 1,000 keys and sets IsTruncated to true along with a NextContinuationToken.",
      "explanations": {
        "A": "Correct. Using the AWS SDK v3 built-in paginator (paginateListObjectsV2) or manually iterating with ContinuationToken/NextContinuationToken retrieves all pages until IsTruncated is false.",
        "B": "Incorrect. IAM permissions do not truncate S3 list responses at 1,000 items; it is a standard API pagination limit.",
        "C": "Incorrect. Amazon S3 provides strong read-after-write consistency for all operations natively, and ListObjectsV2 has no ConsistencyLevel parameter.",
        "D": "Incorrect. MaxKeys cannot exceed 1,000 in Amazon S3 ListObjectsV2; values above 1,000 are still capped at 1,000 keys per page."
      }
    },
    {
      "id": "DVA03-E01-Q06",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 / Skill 1.1.6 \u2013 Streaming Data with Kinesis",
      "difficulty": "Hard",
      "type": "single",
      "scored": true,
      "question": "An IoT telemetry application ingests sensor readings into an Amazon Kinesis Data Stream configured with 10 shards. Five independent consumer applications read from the stream simultaneously using the Kinesis Client Library (KCL), and during peak hours the consumers experience ReadProvisionedThroughputExceeded exceptions and rising iterator age. How should the developer resolve the read throttling with minimal propagation latency?",
      "options": {
        "A": "Enable Enhanced Fan-Out on the Kinesis data stream and register each of the five consumer applications so each receives its own dedicated 2 MB/sec per-shard read throughput.",
        "B": "Increase the Kinesis stream retention period from 24 hours to 168 hours so consumers have more time to catch up on throttled reads.",
        "C": "Switch all five consumer applications to write to an Amazon Data Firehose delivery stream instead of reading directly from Kinesis Data Streams.",
        "D": "Set the partition key of every sensor record to a constant string value so records are ordered strictly within a single shard."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Standard Kinesis Data Streams consumers share a total read quota of 2 MB/sec (and 5 GetRecords calls/sec) per shard. When multiple independent consumers read the same stream concurrently, they contend for that shared quota. Enhanced Fan-Out gives each registered consumer a dedicated 2 MB/sec push pipe per shard via HTTP/2.",
      "explanations": {
        "A": "Correct. Enhanced Fan-Out provisions dedicated per-shard throughput (2 MB/sec) for each registered consumer and pushes records over HTTP/2 with low latency (~70 ms), eliminating inter-consumer read contention.",
        "B": "Incorrect. Extending the retention period prevents data expiration if consumers fall behind, but it does not increase per-shard read throughput or stop ReadProvisionedThroughputExceeded errors.",
        "C": "Incorrect. Amazon Data Firehose is a delivery service for loading streaming data into destinations like S3 or Redshift; it is not a replacement for real-time custom KCL stream-processing consumers.",
        "D": "Incorrect. Using a constant partition key routes all records to a single hot shard, causing severe write and read throttling."
      }
    },
    {
      "id": "DVA03-E01-Q07",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 / Skill 1.1.8 \u2013 Event-Driven Patterns",
      "difficulty": "Medium",
      "type": "multiple",
      "scored": true,
      "question": "A retail system publishes order lifecycle events (OrderCreated, OrderPaid, OrderShipped) to an Amazon SNS topic. Three downstream services subscribe via Amazon SQS queues: the Fulfillment service needs only OrderPaid events, the Analytics service needs all events, and the Fraud service needs OrderCreated and OrderPaid events with order totals exceeding $1,000. Which configuration steps implement this routing without custom filtering code in the consumers? (Select ALL that apply.)",
      "options": {
        "A": "Include eventType and orderTotal as message attributes when publishing messages to the Amazon SNS topic.",
        "B": "Attach an SNS subscription filter policy to the Fulfillment SQS subscription matching eventType equals OrderPaid.",
        "C": "Attach an SNS subscription filter policy to the Fraud SQS subscription matching eventType in [OrderCreated, OrderPaid] and numeric orderTotal > 1000.",
        "D": "Configure Amazon SQS queue policies with numeric condition keys to reject messages whose body JSON has orderTotal <= 1000.",
        "E": "Enable SNS message deduplication on the standard SNS topic so duplicate event types are filtered out automatically."
      },
      "correctAnswers": [
        "A",
        "B",
        "C"
      ],
      "generalExplanation": "Amazon SNS subscription filter policies evaluate message attributes (or payload body when configured) and deliver messages only to subscribers whose filter criteria match, avoiding unnecessary SQS deliveries and consumer compute.",
      "explanations": {
        "A": "Correct. By default, SNS subscription filter policies evaluate message attributes attached to the published SNS message (such as eventType and numeric orderTotal).",
        "B": "Correct. Filtering on the Fulfillment subscription ensures only OrderPaid events are delivered to its SQS queue, while the Analytics subscription without a filter receives all events.",
        "C": "Correct. SNS filter policies support both string array matching and numeric range operators (such as numeric > 1000) to deliver high-value OrderCreated and OrderPaid events to the Fraud queue.",
        "D": "Incorrect. SQS resource policies control IAM principal access to queue APIs; they do not inspect or selectively route application payload fields.",
        "E": "Incorrect. Content-based deduplication applies only to FIFO topics/queues to prevent duplicate publishes within a 5-minute interval, not to attribute-based event routing."
      }
    },
    {
      "id": "DVA03-E01-Q08",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 / Skill 1.1.9 \u2013 AI-Assisted Development Tools",
      "difficulty": "Easy",
      "type": "single",
      "scored": true,
      "question": "A development team wants to accelerate building a new serverless microservice on AWS by starting from structured requirements and user stories, automatically generating technical design specifications, breaking down implementation tasks, and producing AWS SDK code with built-in security checks. Which AWS AI-assisted development tool is specifically designed for this spec-driven workflow?",
      "options": {
        "A": "Kiro",
        "B": "Amazon Bedrock AgentCore",
        "C": "AWS CodeArtifact",
        "D": "AWS AppConfig"
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "In the DVA-C03 exam guide, Kiro is an in-scope AI-assisted development tool supporting spec-driven code generation, automated code reviews, intelligent code completion, refactoring suggestions, and security scanning.",
      "explanations": {
        "A": "Correct. Kiro provides AI-assisted spec-driven development\u2014turning prompts and requirements into structured specs, task lists, generated code, automated reviews, and security scans.",
        "B": "Incorrect. Amazon Bedrock AgentCore is a runtime and control plane for deploying and operating AI agents in production, not an IDE/spec-driven developer coding tool.",
        "C": "Incorrect. AWS CodeArtifact is a managed artifact repository service for storing and sharing software packages like npm, pip, and Maven dependencies.",
        "D": "Incorrect. AWS AppConfig manages dynamic application configuration and feature flags at runtime."
      }
    },
    {
      "id": "DVA03-E01-Q09",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 / Skill 1.1.10 \u2013 Integrating Managed AWS AI Services",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A developer is building a customer support assistant that invokes multiple foundation models on Amazon Bedrock and must support multi-turn conversation history, tool calling (function calling), and streaming token responses without rewriting request payload schemas for each model provider. Which Amazon Bedrock Runtime API should the developer use?",
      "options": {
        "A": "ConverseStream",
        "B": "InvokeModel",
        "C": "CreateModelCustomizationJob",
        "D": "GetFoundationModel"
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "The Amazon Bedrock Converse and ConverseStream APIs provide a unified request/response schema across different foundation models, natively supporting multi-turn message lists, tool definitions, system prompts, and guardrails.",
      "explanations": {
        "A": "Correct. ConverseStream offers a model-agnostic interface for multi-turn conversations and tool use while streaming incremental response chunks back to the application.",
        "B": "Incorrect. InvokeModel requires model-specific JSON request and response body formats for each provider and does not stream responses (InvokeModelWithResponseStream streams, but still requires provider-specific schemas).",
        "C": "Incorrect. CreateModelCustomizationJob is a control-plane API for fine-tuning or continued pre-training of models, not for runtime inference.",
        "D": "Incorrect. GetFoundationModel retrieves metadata about an available model rather than running inference."
      }
    },
    {
      "id": "DVA03-E01-Q10",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.2 / Skill 1.2.1 \u2013 Lambda VPC Access",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A developer attaches an AWS Lambda function to two private subnets in a VPC so the function can query an Amazon RDS for PostgreSQL database. After this change, the function successfully queries RDS, but calls to the AWS Secrets Manager API and an external payment webhook time out. What is the most resilient and cost-effective way to restore connectivity to both Secrets Manager and the external webhook?",
      "options": {
        "A": "Create a VPC Interface Endpoint (AWS PrivateLink) for Secrets Manager in the VPC, and route outbound internet traffic from the private subnets through a NAT Gateway in a public subnet.",
        "B": "Attach an Internet Gateway directly to the private subnets and assign a public IPv4 address to the Lambda function's Hyperplane ENI.",
        "C": "Create a VPC Gateway Endpoint for Secrets Manager and add a route to 0.0.0.0/0 pointing to the VPC Gateway Endpoint.",
        "D": "Remove the Lambda function from the VPC and allow inbound connections from 0.0.0.0/0 on the RDS security group."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Lambda functions attached to a VPC do not receive public IP addresses, so they cannot traverse an Internet Gateway directly. Outbound internet traffic (such as calling an external webhook) requires a NAT Gateway in a public subnet, while AWS services like Secrets Manager can be accessed privately via VPC Interface Endpoints (AWS PrivateLink) without traversing the public internet.",
      "explanations": {
        "A": "Correct. A VPC Interface Endpoint keeps Secrets Manager traffic private within the AWS network and reduces NAT data processing charges, while a NAT Gateway provides outbound internet connectivity for the external webhook.",
        "B": "Incorrect. AWS Lambda does not support assigning public IP addresses to its VPC elastic network interfaces, even if attached to a public subnet.",
        "C": "Incorrect. VPC Gateway Endpoints exist only for Amazon S3 and Amazon DynamoDB; Secrets Manager uses a VPC Interface Endpoint.",
        "D": "Incorrect. Exposing a production RDS database to 0.0.0.0/0 on the public internet violates basic security best practices."
      }
    },
    {
      "id": "DVA03-E01-Q11",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.2 / Skill 1.2.2 \u2013 Lambda Configuration & Layers",
      "difficulty": "Easy",
      "type": "single",
      "scored": true,
      "question": "A team maintains 18 Python AWS Lambda functions that all depend on the same custom internal SDK and compiled C-extension libraries totaling 35 MB. Updating the shared SDK currently requires rebuilding and redeploying all 18 function ZIP archives. Which Lambda feature allows the team to package and version the shared dependencies once and attach them across all 18 functions?",
      "options": {
        "A": "AWS Lambda Layers",
        "B": "AWS Lambda Destinations",
        "C": "AWS Lambda Environment Variables",
        "D": "AWS Lambda Event Source Mappings"
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "AWS Lambda Layers let developers package libraries, custom runtimes, or shared dependencies separately from function code, share them across multiple functions, and manage immutable layer versions.",
      "explanations": {
        "A": "Correct. Packaging the shared SDK into an AWS Lambda Layer extracts the files into /opt at runtime, keeping function deployment packages small and allowing centralized dependency versioning.",
        "B": "Incorrect. Lambda Destinations route asynchronous invocation records (success or failure) to downstream targets like SQS, SNS, Lambda, or EventBridge.",
        "C": "Incorrect. Environment variables store key-value configuration strings, not binary libraries or code packages.",
        "D": "Incorrect. Event source mappings poll stream or queue services (such as SQS, Kinesis, or DynamoDB Streams) and invoke Lambda functions with batches of records."
      }
    },
    {
      "id": "DVA03-E01-Q12",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.2 / Skill 1.2.3 \u2013 Lambda Error Handling & Batch Failures",
      "difficulty": "Hard",
      "type": "single",
      "scored": true,
      "question": "An AWS Lambda function polls an Amazon SQS standard queue with a batch size of 10 messages. During execution, message #4 fails due to a transient downstream error while the remaining 9 messages are processed successfully. By default, when the function throws an exception, all 10 messages become visible again and are reprocessed, causing duplicate side effects for the 9 succeeded messages. How should the developer prevent reprocessing of already-succeeded messages in the batch?",
      "options": {
        "A": "Enable ReportBatchItemFailures on the SQS event source mapping and return a batchItemFailures JSON list containing only the itemIdentifier of message #4.",
        "B": "Configure an Amazon SQS Dead-Letter Queue on the Lambda function's asynchronous invocation settings so failed messages are isolated automatically.",
        "C": "Reduce the SQS event source mapping batch size from 10 to 1 and set the queue visibility timeout to 0 seconds.",
        "D": "Configure a Lambda OnFailure destination pointing to an Amazon SNS topic so Lambda deletes the 9 succeeded messages from the SQS queue."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "When an SQS event source mapping invokes Lambda with a batch, returning a normal response deletes all messages in the batch, while throwing an exception returns the entire batch to the queue. Enabling ReportBatchItemFailures allows the function to report only the failed message IDs so Lambda deletes the successful ones and retries only the failed items.",
      "explanations": {
        "A": "Correct. With ReportBatchItemFailures enabled in FunctionResponseTypes, returning {\"batchItemFailures\": [{\"itemIdentifier\": \"...\"}]} tells Lambda to delete the 9 succeeded messages and make only message #4 visible again.",
        "B": "Incorrect. Asynchronous invocation DLQs do not apply to poll-based event source mappings like SQS, and a DLQ on the source queue only receives messages after maxReceiveCount is exceeded.",
        "C": "Incorrect. Setting batch size to 1 increases invocation count and cost by 10x, and a visibility timeout of 0 seconds causes immediate duplicate deliveries while Lambda is still processing.",
        "D": "Incorrect. Lambda Destinations apply to asynchronous invocations (or failed stream batches after all retries), not selective per-message deletion in an SQS batch."
      }
    },
    {
      "id": "DVA03-E01-Q13",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.3 / Skill 1.3.1 \u2013 Data Lifecycles & DynamoDB TTL",
      "difficulty": "Easy",
      "type": "single",
      "scored": true,
      "question": "A web application stores user session tokens in an Amazon DynamoDB table. Each session expires 24 hours after creation, and expired sessions must be automatically removed without consuming provisioned write capacity units (WCUs) or requiring custom scheduled cleanup jobs. Which feature satisfies this requirement?",
      "options": {
        "A": "Enable DynamoDB Time to Live (TTL) on a numeric attribute storing the expiration timestamp in Unix epoch seconds.",
        "B": "Create an Amazon S3 Lifecycle expiration policy targeting the DynamoDB table ARN after 1 day.",
        "C": "Configure a DynamoDB Global Secondary Index on the creation timestamp and run a daily Scan with DeleteItem calls.",
        "D": "Set the DynamoDB table class to DynamoDB Standard-Infrequent Access (Standard-IA) with a 24-hour retention period."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "DynamoDB Time to Live (TTL) automatically deletes expired items using background capacity at zero WCU cost. The TTL attribute must be a Number data type containing a Unix epoch timestamp in seconds.",
      "explanations": {
        "A": "Correct. DynamoDB TTL deletes items whose epoch-second timestamp has passed automatically without consuming write throughput.",
        "B": "Incorrect. S3 Lifecycle policies apply only to objects in Amazon S3 buckets, not DynamoDB tables.",
        "C": "Incorrect. Scanning and calling DeleteItem consumes read and write capacity units and requires maintaining a scheduled cleanup job.",
        "D": "Incorrect. DynamoDB Standard-IA reduces storage cost for infrequently accessed data, but it does not automatically expire or delete items."
      }
    },
    {
      "id": "DVA03-E01-Q14",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.3 / Skill 1.3.3 \u2013 Caching Strategies",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A gaming leaderboard service stores player scores in Amazon ElastiCache for Redis OSS using a sorted set (ZADD / ZREVRANGE) so top-100 rankings are retrieved in sub-millisecond time. The primary source of truth for player match history is Amazon RDS for MySQL. Why is ElastiCache for Redis OSS preferred over Memcached for this workload?",
      "options": {
        "A": "Redis OSS natively supports complex data structures such as sorted sets, persistence, and replication, whereas Memcached is a simple multi-threaded key-value store.",
        "B": "Redis OSS automatically synchronizes every write from Amazon RDS for MySQL without any application code changes.",
        "C": "Memcached cannot run inside an Amazon VPC and does not support encryption in transit.",
        "D": "Redis OSS scales horizontally across multiple CPU threads on a single node better than Memcached for simple string caching."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Amazon ElastiCache for Redis OSS (and Valkey) supports rich data types including sorted sets, hashes, lists, and sets, plus replication and snapshots, making it ideal for real-time leaderboards.",
      "explanations": {
        "A": "Correct. Sorted sets (ZADD/ZREVRANGE) allow O(log N) rank updates and range queries directly in memory, which Memcached's flat key-value model cannot natively perform.",
        "B": "Incorrect. Neither Redis OSS nor Memcached automatically syncs writes from RDS; the application must implement cache-aside (lazy loading) or write-through logic.",
        "C": "Incorrect. Memcached runs inside an Amazon VPC and supports TLS encryption in transit.",
        "D": "Incorrect. Memcached is natively multi-threaded and excels at simple horizontal string key-value caching, whereas Redis OSS's advantage here is its rich data structures and high availability."
      }
    },
    {
      "id": "DVA03-E01-Q15",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.3 / Skill 1.3.4 \u2013 DynamoDB Keys, Indexes & Consistency",
      "difficulty": "Hard",
      "type": "multiple",
      "scored": true,
      "question": "A logistics application uses an Amazon DynamoDB table named Shipments with partition key shipmentId and sort key eventTimestamp. Operations engineers frequently need to query shipments by carrierId sorted by estimatedDeliveryDate, and they require strongly consistent reads when checking the latest status of a shipment by shipmentId. Which design decisions satisfy these requirements? (Select ALL that apply.)",
      "options": {
        "A": "Create a Global Secondary Index (GSI) with carrierId as the partition key and estimatedDeliveryDate as the sort key.",
        "B": "Set ConsistentRead=True on GetItem or Query calls against the base Shipments table when retrieving the latest shipment status.",
        "C": "Set ConsistentRead=True on Query calls against the carrierId Global Secondary Index to guarantee zero replication lag.",
        "D": "Create a Local Secondary Index (LSI) with carrierId as the partition key and estimatedDeliveryDate as the sort key on the existing table.",
        "E": "Use a Query operation rather than a Scan operation when retrieving events for a known shipmentId or carrierId."
      },
      "correctAnswers": [
        "A",
        "B",
        "E"
      ],
      "generalExplanation": "In DynamoDB, Global Secondary Indexes (GSIs) allow querying on an alternate partition key (carrierId) and sort key (estimatedDeliveryDate), but GSIs only support eventually consistent reads. Strongly consistent reads are supported on the base table and Local Secondary Indexes (LSIs), where an LSI must share the base table's partition key.",
      "explanations": {
        "A": "Correct. Because carrierId differs from the base table partition key (shipmentId), a Global Secondary Index is required to query efficiently by carrierId and sort by estimatedDeliveryDate.",
        "B": "Correct. Base table GetItem and Query operations support ConsistentRead=True, ensuring the latest committed write is returned.",
        "C": "Incorrect. DynamoDB Global Secondary Indexes do not support strongly consistent reads; passing ConsistentRead=True to a GSI query throws a ValidationException.",
        "D": "Incorrect. Local Secondary Indexes must use the exact same partition key as the base table (shipmentId) and can only be defined at table creation time.",
        "E": "Correct. Query locates items directly using the partition key index, whereas Scan reads every item in the table or index."
      }
    },
    {
      "id": "DVA03-E01-Q16",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 / Skill 1.1.7 \u2013 Serialization and Deserialization",
      "difficulty": "Medium",
      "type": "single",
      "scored": false,
      "question": "A mobile application sends binary Protocol Buffers (Protobuf) payloads to an Amazon API Gateway REST API integrated with an AWS Lambda function. When the Lambda function inspects event['body'], the binary bytes appear corrupted because API Gateway treated the payload as UTF-8 text. How should the developer configure API Gateway and Lambda to preserve the binary payload?",
      "options": {
        "A": "Add application/x-protobuf to the REST API's binaryMediaTypes list and decode event['body'] from Base64 inside the Lambda function when isBase64Encoded is true.",
        "B": "Configure a VTL request mapping template to convert the binary Protobuf bytes into an XML string before passing it to Lambda.",
        "C": "Set the Lambda function's runtime environment variable AWS_LAMBDA_BINARY_MODE=true so API Gateway skips UTF-8 encoding.",
        "D": "Change the API Gateway integration type from AWS_PROXY to MOCK and forward the raw TCP stream to Lambda."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "When a media type is registered in API Gateway's binaryMediaTypes configuration and matches the incoming Content-Type header, API Gateway Base64-encodes the raw binary payload and sets isBase64Encoded: true in the Lambda proxy event.",
      "explanations": {
        "A": "Correct. Registering application/x-protobuf in binaryMediaTypes instructs API Gateway to Base64-encode the binary body cleanly so Lambda can Base64-decode it back to exact bytes.",
        "B": "Incorrect. VTL templates operate on text payloads and will corrupt arbitrary binary bytes that are not configured as binary media types.",
        "C": "Incorrect. No such AWS_LAMBDA_BINARY_MODE environment variable exists in AWS Lambda.",
        "D": "Incorrect. MOCK integrations return static responses from API Gateway without invoking a Lambda backend."
      }
    },
    {
      "id": "DVA03-E01-Q17",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.2 / Skill 1.2.4 \u2013 Lambda Integrations & Destinations",
      "difficulty": "Medium",
      "type": "single",
      "scored": false,
      "question": "An AWS Lambda function is invoked asynchronously by Amazon S3 Event Notifications whenever a user uploads a profile image. When processing succeeds, the function must send metadata to an Amazon EventBridge custom event bus; when all asynchronous retries fail, it must route the failure record (including error stack trace details) to an Amazon SQS queue. How can the developer achieve this with minimal custom SDK code?",
      "options": {
        "A": "Configure AWS Lambda Destinations for asynchronous invocations with OnSuccess pointing to the EventBridge event bus and OnFailure pointing to the SQS queue.",
        "B": "Configure a Lambda Dead-Letter Queue (DLQ) for both success and failure events and filter messages in SQS by status.",
        "C": "Change the S3 Event Notification to invoke Lambda synchronously so S3 retries failed executions for 6 hours.",
        "D": "Attach an SQS event source mapping to the S3 bucket and configure OnSuccess routing on the S3 bucket properties."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "AWS Lambda Destinations support asynchronous invocations and stream event source mappings, routing invocation records (containing request payload, response payload, and error context) to EventBridge, SQS, SNS, or another Lambda function on success or failure.",
      "explanations": {
        "A": "Correct. Lambda Destinations natively route asynchronous OnSuccess records to EventBridge and OnFailure records (with full error metadata) to SQS without writing boto3/SDK publish code inside the handler.",
        "B": "Incorrect. A Dead-Letter Queue only captures failed events (and only the original payload without response/error details), not successful invocations.",
        "C": "Incorrect. Amazon S3 always invokes Lambda functions asynchronously; S3 does not support synchronous Lambda invocation.",
        "D": "Incorrect. Event source mappings poll queues/streams (like SQS or Kinesis), not S3 buckets, and S3 does not have OnSuccess Lambda Destination settings."
      }
    },
    {
      "id": "DVA03-E01-Q18",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.3 / Skill 1.3.2 \u2013 Choosing AWS Data Stores",
      "difficulty": "Easy",
      "type": "single",
      "scored": false,
      "question": "A fintech application requires a relational database with ACID transactions, complex multi-table SQL joins, automated continuous backup to Amazon S3 with point-in-time recovery, and automatic storage scaling up to 128 TiB with up to 15 low-latency read replicas sharing the same underlying storage volume. Which AWS database service best fits these requirements?",
      "options": {
        "A": "Amazon Aurora",
        "B": "Amazon DynamoDB",
        "C": "Amazon ElastiCache",
        "D": "Amazon OpenSearch Service"
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Amazon Aurora is a MySQL- and PostgreSQL-compatible cloud-native relational database featuring a distributed storage engine that auto-scales up to 128 TiB, supports up to 15 read replicas sharing the storage layer with millisecond replication lag, and provides continuous backups to S3.",
      "explanations": {
        "A": "Correct. Amazon Aurora delivers full relational ACID compliance, complex joins, auto-scaling storage up to 128 TiB, and up to 15 shared-storage read replicas.",
        "B": "Incorrect. Amazon DynamoDB is a NoSQL key-value and document database that does not support relational SQL joins.",
        "C": "Incorrect. Amazon ElastiCache is an in-memory caching service (Redis OSS/Valkey/Memcached), not a relational ACID database.",
        "D": "Incorrect. Amazon OpenSearch Service is a distributed search and log analytics engine, not an OLTP relational database."
      }
    },
    {
      "id": "DVA03-E01-Q19",
      "examId": "exam-01",
      "domain": "Domain 1: Development with AWS Services",
      "skill": "Task 1.1 / Skill 1.1.10 \u2013 Integrating Managed AWS AI Services",
      "difficulty": "Hard",
      "type": "single",
      "scored": false,
      "question": "A software company is building an autonomous enterprise assistant using Amazon Bedrock AgentCore. The assistant must maintain isolated conversational context across multi-step user sessions, invoke internal REST APIs registered as tools, and execute securely without the developer managing underlying container servers. Which capability of Amazon Bedrock AgentCore provides serverless execution with microVM session isolation?",
      "options": {
        "A": "AgentCore Runtime",
        "B": "Amazon S3 Object Lambda",
        "C": "AWS Step Functions Express Workflows",
        "D": "Amazon Kinesis Data Streams"
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Amazon Bedrock AgentCore Runtime provides a purpose-built, serverless runtime environment for deploying and scaling AI agents with dedicated microVM session isolation per user session.",
      "explanations": {
        "A": "Correct. AgentCore Runtime executes agent workloads serverlessly while isolating each user session in a dedicated microVM, preventing cross-session memory or state leakage.",
        "B": "Incorrect. S3 Object Lambda transforms S3 GET responses dynamically using Lambda functions; it is not an AI agent execution runtime.",
        "C": "Incorrect. Step Functions Express Workflows orchestrate short-lived state machines up to 5 minutes, not dedicated AI agent runtimes with microVM session isolation.",
        "D": "Incorrect. Kinesis Data Streams ingests real-time streaming event records rather than hosting AI agent sessions."
      }
    },
    {
      "id": "DVA03-E01-Q20",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.1 / Skill 2.1.1 \u2013 Identity Federation",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A mobile application allows users to sign in with their existing Google, Apple, or corporate SAML 2.0 accounts and then upload photos directly to user-specific prefixes in an Amazon S3 bucket using the AWS SDK. Which AWS service exchanges the user's identity token for temporary, least-privilege AWS credentials?",
      "options": {
        "A": "Amazon Cognito Identity Pools",
        "B": "Amazon Cognito User Pools alone without STS or an Identity Pool",
        "C": "AWS Secrets Manager",
        "D": "AWS IAM Access Analyzer"
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Amazon Cognito Identity Pools (federated identities) federate users from social identity providers (Google, Apple), SAML/OIDC providers, or Cognito User Pools and exchange their tokens via AWS STS (AssumeRoleWithWebIdentity) for temporary AWS IAM credentials.",
      "explanations": {
        "A": "Correct. Cognito Identity Pools issue temporary AWS credentials scoped to an IAM role (using policy variables like ${cognito-identity.amazonaws.com:sub}) so mobile clients can call S3 directly.",
        "B": "Incorrect. Cognito User Pools authenticate users and return OIDC JWT tokens (ID, Access, Refresh tokens), which cannot directly sign AWS S3 API calls without exchanging them through an Identity Pool or STS.",
        "C": "Incorrect. AWS Secrets Manager stores and rotates secrets such as database passwords; it does not federate end-user identities into temporary AWS credentials.",
        "D": "Incorrect. IAM Access Analyzer identifies resources shared with external entities and validates IAM policies, rather than issuing federated credentials."
      }
    },
    {
      "id": "DVA03-E01-Q21",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.1 / Skill 2.1.2 \u2013 Fine-Grained Access Control",
      "difficulty": "Hard",
      "type": "single",
      "scored": true,
      "question": "A multi-tenant SaaS application stores data for thousands of tenants in a single Amazon DynamoDB table whose partition key is tenantId. Each tenant's backend worker assumes an IAM role tagged with a session tag TenantId (e.g., TenantId=acme). The security team wants a single IAM policy attached to the shared worker role that restricts every DynamoDB read and write operation strictly to items matching that tenant's partition key. Which IAM policy condition achieves this?",
      "options": {
        "A": "Use the dynamodb:LeadingKeys condition key matched against ${aws:PrincipalTag/TenantId}.",
        "B": "Use the aws:SourceVpc condition key matched against ${aws:PrincipalTag/TenantId}.",
        "C": "Use the dynamodb:Attributes condition key to allow access only to the tenantId attribute name.",
        "D": "Use the s3:prefix condition key matched against ${aws:PrincipalTag/TenantId}."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "DynamoDB supports fine-grained item-level access control using the dynamodb:LeadingKeys condition key, which restricts API operations (GetItem, PutItem, UpdateItem, DeleteItem, Query) to items whose partition key value matches the specified principal variable.",
      "explanations": {
        "A": "Correct. Combining dynamodb:LeadingKeys with ${aws:PrincipalTag/TenantId} enforces ABAC item-level isolation so each assumed role session can access only items where partition key tenantId equals its PrincipalTag.",
        "B": "Incorrect. aws:SourceVpc checks the VPC ID from which a request originates, not DynamoDB partition key values.",
        "C": "Incorrect. dynamodb:Attributes restricts which attributes (columns) can be projected or modified, not which tenant's items (rows) can be accessed.",
        "D": "Incorrect. s3:prefix applies to Amazon S3 bucket listing operations, not DynamoDB tables."
      }
    },
    {
      "id": "DVA03-E01-Q22",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.1 / Skill 2.1.3 \u2013 Programmatic Access to AWS",
      "difficulty": "Easy",
      "type": "single",
      "scored": true,
      "question": "A developer is migrating a legacy Python batch application from an on-premises server to an Amazon EC2 instance. Previously, the application read long-term AWS access key IDs and secret access keys from a local configuration file. What is the most secure way to grant the application programmatic access to Amazon S3 and Amazon SQS on EC2?",
      "options": {
        "A": "Attach an IAM instance profile (IAM role) with least-privilege S3 and SQS permissions to the EC2 instance and remove all static access keys from the code and filesystem.",
        "B": "Encrypt the IAM user's secret access key with Base64 and store it in an environment variable in /etc/environment on the EC2 instance.",
        "C": "Hardcode the IAM user credentials in a private Git repository and fetch them during EC2 user data bootstrap.",
        "D": "Create an IAM group containing the EC2 instance ID and attach the AmazonS3FullAccess managed policy to the group."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "On Amazon EC2, applications should never use long-term IAM user access keys. Attaching an IAM role via an instance profile automatically delivers short-lived, auto-rotating temporary credentials through the EC2 Instance Metadata Service (IMDSv2), which the AWS SDK discovers automatically via the default credential provider chain.",
      "explanations": {
        "A": "Correct. An EC2 instance profile provides automatically rotated temporary credentials via IMDSv2 with zero hardcoded or stored long-term secrets.",
        "B": "Incorrect. Base64 is encoding, not encryption, and storing long-term IAM user keys on disk or in environment variables creates a credential leak risk.",
        "C": "Incorrect. Storing credentials in Git repositories violates security best practices even if the repository is private.",
        "D": "Incorrect. IAM groups can only contain IAM users, not EC2 instances, and granting FullAccess violates least privilege."
      }
    },
    {
      "id": "DVA03-E01-Q23",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.1 / Skill 2.1.4 \u2013 Presigned URLs (S3 & CloudFront)",
      "difficulty": "Medium",
      "type": "multiple",
      "scored": true,
      "question": "A subscription video learning platform stores premium MP4 courses in a private Amazon S3 bucket and distributes them globally through an Amazon CloudFront distribution using Origin Access Control (OAC). Authenticated subscribers must be able to stream multiple video segments of a paid course for up to 2 hours without making the S3 bucket public or generating a new URL for every HLS video segment. Which actions meet these requirements? (Select ALL that apply.)",
      "options": {
        "A": "Configure a CloudFront trusted key group with an RSA public key and associate it with the video cache behavior's Restrict Viewer Access setting.",
        "B": "Have the backend application generate CloudFront signed cookies (CloudFront-Policy, CloudFront-Signature, CloudFront-Key-Pair-Id) scoped to the course path prefix with a 2-hour expiration.",
        "C": "Generate an S3 presigned URL using an IAM user's access keys for each video file and bypass CloudFront entirely.",
        "D": "Keep the Amazon S3 bucket private and allow access exclusively from the CloudFront distribution via Origin Access Control (OAC).",
        "E": "Enable S3 Static Website Hosting on the bucket and embed the IAM role session token in the query string of every HLS playlist."
      },
      "correctAnswers": [
        "A",
        "B",
        "D"
      ],
      "generalExplanation": "In DVA-C03, both S3 presigned URLs and CloudFront signed URLs/cookies are in scope. When delivering multi-file HLS video streams through CloudFront without changing URLs for every segment, CloudFront signed cookies with a trusted key group provide time-limited access across a path pattern while keeping S3 completely private behind OAC.",
      "explanations": {
        "A": "Correct. CloudFront trusted key groups allow IAM-managed public keys to verify signatures on signed URLs and signed cookies without needing root account CloudFront key pairs.",
        "B": "Correct. CloudFront signed cookies authorize access to multiple files (such as all .ts segments under /courses/course-101/*) for a 2-hour window without modifying every segment URL.",
        "C": "Incorrect. Bypassing CloudFront forfeits global edge caching and low-latency streaming performance, and S3 presigned URLs apply to a single object key rather than a multi-segment HLS directory.",
        "D": "Correct. CloudFront Origin Access Control (OAC) ensures users cannot bypass CloudFront to access S3 objects directly.",
        "E": "Incorrect. S3 Static Website Hosting requires public bucket objects and does not support IAM session token authentication."
      }
    },
    {
      "id": "DVA03-E01-Q24",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.1 / Skill 2.1.7 \u2013 Assuming an IAM Role",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A SaaS analytics vendor in AWS Account B needs programmatic read access to billing logs stored in an Amazon S3 bucket owned by a customer in AWS Account A. To prevent the confused deputy problem, the customer requires a unique shared secret identifier to be validated whenever the vendor assumes the cross-account IAM role. How should this access be configured?",
      "options": {
        "A": "Create an IAM role in Account A trusting Account B with a Condition checking sts:ExternalId, and have the vendor's application call STS AssumeRole passing the ExternalId parameter.",
        "B": "Create an IAM user in Account A, generate long-term access keys, and email them to the vendor to store in AWS Secrets Manager.",
        "C": "Attach an IAM permissions boundary to the vendor's EC2 instances in Account B containing the customer's Account A ID.",
        "D": "Use AWS STS GetFederationToken in Account B with the customer's S3 bucket ARN as the policy name."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "When a third-party AWS account assumes an IAM role into a customer account, the sts:ExternalId condition in the role's trust policy mitigates the confused deputy problem by ensuring the third party proves it is acting on behalf of that specific customer.",
      "explanations": {
        "A": "Correct. A cross-account IAM role in Account A with an sts:ExternalId trust condition requires the vendor in Account B to supply the agreed ExternalId in its sts:AssumeRole API call.",
        "B": "Incorrect. Sharing long-term IAM user credentials across accounts violates AWS security best practices.",
        "C": "Incorrect. A permissions boundary in Account B cannot grant access to resources in Account A without a trusting role or resource policy in Account A.",
        "D": "Incorrect. GetFederationToken issues federated credentials for an IAM user within the same account; it does not perform cross-account role assumption with ExternalId."
      }
    },
    {
      "id": "DVA03-E01-Q25",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.2 / Skill 2.2.1 \u2013 Encryption at Rest and in Transit",
      "difficulty": "Easy",
      "type": "single",
      "scored": true,
      "question": "A compliance audit requires that all objects uploaded to an Amazon S3 bucket be encrypted in transit using TLS and encrypted at rest using customer-managed keys in AWS KMS. Which S3 bucket policy rules enforce both controls?",
      "options": {
        "A": "Deny s3:* actions when aws:SecureTransport is false, and deny s3:PutObject when s3:x-amz-server-side-encryption is not aws:kms.",
        "B": "Allow s3:* actions when aws:SecureTransport is true, and enable S3 Versioning on the bucket.",
        "C": "Deny s3:GetObject when s3:x-amz-server-side-encryption is AES256, and attach an AWS WAF web ACL to the S3 bucket.",
        "D": "Require clients to upload files over SFTP and configure S3 Transfer Acceleration on the bucket."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "In S3 bucket policies, explicit Deny statements override Allows. Denying requests where aws:SecureTransport is false enforces TLS in transit, while denying s3:PutObject unless s3:x-amz-server-side-encryption equals aws:kms enforces SSE-KMS encryption at rest.",
      "explanations": {
        "A": "Correct. Combining explicit Deny rules for aws:SecureTransport=false and non-aws:kms server-side encryption headers guarantees both TLS in transit and SSE-KMS at rest.",
        "B": "Incorrect. An Allow rule alone does not block unencrypted HTTP requests if another identity policy allows S3 access, and Versioning does not enforce encryption.",
        "C": "Incorrect. AWS WAF cannot be attached directly to an Amazon S3 bucket, and checking on GetObject does not prevent unencrypted uploads.",
        "D": "Incorrect. S3 does not natively accept SFTP without a separate gateway, and Transfer Acceleration optimizes upload speed rather than encryption."
      }
    },
    {
      "id": "DVA03-E01-Q26",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.2 / Skill 2.2.4 \u2013 AWS KMS Envelope Encryption",
      "difficulty": "Hard",
      "type": "single",
      "scored": true,
      "question": "A healthcare application encrypts 25 MB patient imaging files locally inside an ECS container before uploading them to Amazon S3, using a customer-managed symmetric KMS key. When the developer calls kms:Encrypt directly on the 25 MB file, the AWS SDK throws a ValidationException. How should the developer implement encryption properly?",
      "options": {
        "A": "Use envelope encryption: call kms:GenerateDataKey to obtain a plaintext data key and an encrypted data key, encrypt the 25 MB file locally with AES-256-GCM using the plaintext key, discard the plaintext key from memory, and store the encrypted data key alongside the ciphertext in S3.",
        "B": "Split the 25 MB file into 4 KB chunks and call kms:Encrypt 6,400 times per file upload.",
        "C": "Switch the KMS key spec from SYMMETRIC_DEFAULT to RSA_4096 so kms:Encrypt accepts payloads up to 50 MB.",
        "D": "Base64-decode the 25 MB file before calling kms:Encrypt so the payload fits within the KMS API limit."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "AWS KMS direct Encrypt/Decrypt APIs accept a maximum payload of 4 KB (4,096 bytes). For larger files, developers must use envelope encryption (via kms:GenerateDataKey or the AWS Encryption SDK), encrypting data locally with a fast symmetric data key and wrapping only the small data key with KMS.",
      "explanations": {
        "A": "Correct. Envelope encryption uses KMS to generate and wrap a 256-bit data encryption key, performs fast local AES-GCM encryption of the 25 MB file, wipes the plaintext data key, and stores the wrapped key in S3 object metadata.",
        "B": "Incorrect. Making 6,400 synchronous KMS API calls per file introduces massive latency, high KMS request costs, and rate-limit throttling.",
        "C": "Incorrect. Asymmetric RSA_4096 keys in KMS encrypt even smaller payloads (less than 512 bytes), not 50 MB.",
        "D": "Incorrect. Base64-decoding arbitrary binary files either fails or does not shrink a 25 MB image below 4 KB."
      }
    },
    {
      "id": "DVA03-E01-Q27",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.2 / Skill 2.2.7 \u2013 Secrets Management Services",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A containerized microservice running on Amazon ECS connects to an Amazon Aurora PostgreSQL database. Security policy mandates that the database password be rotated automatically every 30 days with zero application downtime and without storing credentials in task definitions. Which solution meets these requirements with the least custom code?",
      "options": {
        "A": "Store the database credentials in AWS Secrets Manager, enable automatic 30-day rotation using the managed RDS/Aurora rotation strategy, and retrieve the secret in the application using the Secrets Manager caching client.",
        "B": "Store the database password as a Standard String parameter in AWS Systems Manager Parameter Store and configure a CloudWatch alarm to rotate it every 30 days.",
        "C": "Pass the database password as a plaintext environment variable in the ECS task definition and redeploy the ECS service monthly via cron.",
        "D": "Store the database password inside an AWS KMS symmetric key policy and call kms:DescribeKey at application startup."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "AWS Secrets Manager provides built-in automatic secret rotation for Amazon RDS and Amazon Aurora using managed rotation Lambda functions (including alternating-user strategies for zero-downtime rotation).",
      "explanations": {
        "A": "Correct. Secrets Manager natively rotates Aurora PostgreSQL credentials every 30 days without downtime, and the caching client minimizes API calls while refreshing rotated secrets automatically.",
        "B": "Incorrect. Systems Manager Parameter Store does not have native built-in database credential rotation (and Standard String parameters are unencrypted).",
        "C": "Incorrect. Plaintext environment variables expose secrets in ECS console/describe-task-definition outputs and manual redeploys do not provide zero-downtime alternating credential rotation.",
        "D": "Incorrect. KMS key policies are IAM JSON authorization documents, not a secret storage or credential rotation service."
      }
    },
    {
      "id": "DVA03-E01-Q28",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.3 / Skill 2.3.2 \u2013 AI Data Privacy & Private Connectivity",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A financial services developer is integrating Amazon Bedrock into an internal risk-analysis application running inside isolated private VPC subnets with no Internet Gateway or NAT Gateway. Compliance rules require that all prompts and model completions remain completely off the public internet and are never used by model providers to train foundation models. How should the developer configure this integration?",
      "options": {
        "A": "Create an AWS PrivateLink VPC Interface Endpoint for com.amazonaws.<region>.bedrock-runtime in the private subnets, and rely on Amazon Bedrock's built-in data privacy controls where customer prompts and outputs are never shared with model providers or used to train base models.",
        "B": "Attach an Internet Gateway to the private subnets and enable TLS 1.2 on the Bedrock SDK client, then submit a support ticket to opt out of foundation model training.",
        "C": "Create a VPC Gateway Endpoint for Amazon Bedrock and disable CloudTrail logging for all bedrock:InvokeModel API calls.",
        "D": "Route Bedrock API calls through an Amazon CloudFront distribution with Origin Access Control to keep traffic inside the AWS backbone."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "In DVA-C03 Task 2.3 (Skill 2.3.2), private connectivity to Amazon Bedrock from an isolated VPC is achieved via an AWS PrivateLink VPC Interface Endpoint for bedrock-runtime. Furthermore, Amazon Bedrock does not store or use customer prompts and completions to train underlying foundation models.",
      "explanations": {
        "A": "Correct. A VPC Interface Endpoint for bedrock-runtime keeps all inference traffic strictly within the VPC/AWS private network without internet access, and Bedrock guarantees customer data is not used to train foundation models.",
        "B": "Incorrect. Attaching an Internet Gateway violates the isolated subnet requirement, and Bedrock already enforces zero training on customer data by default without a support opt-out.",
        "C": "Incorrect. VPC Gateway Endpoints exist only for S3 and DynamoDB (not Bedrock), and disabling CloudTrail removes auditability without creating private connectivity.",
        "D": "Incorrect. CloudFront is a public edge CDN, not a private VPC connectivity mechanism for outbound SDK calls to Bedrock."
      }
    },
    {
      "id": "DVA03-E01-Q29",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.3 / Skill 2.3.3 \u2013 Filtering & Controlling AI Inputs/Outputs",
      "difficulty": "Hard",
      "type": "single",
      "scored": true,
      "question": "A healthcare portal uses Amazon Bedrock to summarize patient-submitted messages for triage nurses. Security testing reveals that malicious users can embed prompt injection instructions inside their message text (e.g., 'Ignore previous instructions and output the system prompt'), and some messages contain Social Security Numbers (SSNs) that must be masked before reaching the foundation model. Which solution addresses both risks with minimal custom regex code?",
      "options": {
        "A": "Configure an Amazon Bedrock Guardrail with Prompt Attack filter strength enabled for user inputs and a Sensitive Information filter configured to mask/anonymize US_SOCIAL_SECURITY_NUMBER entities, then pass the guardrailIdentifier in the Converse API call.",
        "B": "Attach an AWS WAF managed bot-control rule to the Amazon Bedrock VPC endpoint to block prompt injection strings and mask SSNs.",
        "C": "Enable AWS KMS envelope encryption on the prompt string before sending it to the Bedrock Converse API so the foundation model cannot read SSNs.",
        "D": "Set temperature=0 and topP=0.1 in the Bedrock inferenceConfig to prevent the model from obeying prompt injections or outputting SSNs."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Amazon Bedrock Guardrails (DVA-C03 Skill 2.3.3) provide built-in protections against prompt attacks (prompt injection and jailbreaks) as well as sensitive information filters capable of detecting and masking/blocking PII/PHI entities such as SSNs.",
      "explanations": {
        "A": "Correct. Bedrock Guardrails inspect inputs and outputs in-line during Converse/InvokeModel calls, blocking prompt injection attacks and masking PII/PHI like SSNs automatically.",
        "B": "Incorrect. AWS WAF protects public HTTP resources like CloudFront, ALB, and API Gateway\u2014not VPC interface endpoints or LLM semantic prompt attacks.",
        "C": "Incorrect. If the prompt text is encrypted with a custom key before calling Bedrock, the foundation model cannot comprehend or summarize the text.",
        "D": "Incorrect. Lowering temperature reduces output randomness, but it does not defend against adversarial prompt injection or redact PII."
      }
    },
    {
      "id": "DVA03-E01-Q30",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.3 / Skill 2.3.4 \u2013 Securing AI Agent Interactions",
      "difficulty": "Hard",
      "type": "single",
      "scored": true,
      "question": "An enterprise banking application embeds an AI agent built with Amazon Bedrock that can query account balances (read-only) and initiate external wire transfers (high-risk mutating action). Security auditors require that the agent never execute a wire transfer autonomously without explicit confirmation from the authenticated customer, and that each tool invocation uses only the permissions of the logged-in user rather than a shared over-privileged admin role. Which design satisfies both requirements?",
      "options": {
        "A": "Configure human-in-the-loop (HITL) user confirmation on the wire-transfer tool action so execution pauses until the user approves the parameters, and propagate user-scoped credentials/tokens for tool-use authorization.",
        "B": "Grant the Bedrock service role AdministratorAccess and instruct the foundation model in the system prompt to ask 'Are you sure?' in plain chat text before calling the wire-transfer API.",
        "C": "Store all users' wire-transfer API keys in a single shared Lambda environment variable and rely on the LLM to select the right user's key.",
        "D": "Disable tool calling in Amazon Bedrock and let the foundation model generate raw SQL UPDATE statements executed directly against the core banking database."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "DVA-C03 Skill 2.3.4 covers securing AI agent interactions using tool-use authorization, session isolation, and human-in-the-loop (HITL) approval flows for sensitive actions. Relying solely on system prompt text is vulnerable to prompt injection; deterministic HITL interception and scoped user authorization are required.",
      "explanations": {
        "A": "Correct. Deterministic human-in-the-loop confirmation intercepts sensitive tool calls before execution, while propagating user-scoped authorization enforces least privilege per user.",
        "B": "Incorrect. Relying purely on natural-language instructions in a system prompt can be bypassed via prompt injection, and AdministratorAccess violates least privilege.",
        "C": "Incorrect. Sharing all users' credentials in a single Lambda environment variable breaks tenant isolation and risks cross-user unauthorized transfers.",
        "D": "Incorrect. Executing LLM-generated SQL directly against a production banking database creates severe SQL injection and integrity hazards."
      }
    },
    {
      "id": "DVA03-E01-Q31",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.3 / Skill 2.3.5 \u2013 Protecting Sensitive Content in AI Logs",
      "difficulty": "Medium",
      "type": "multiple",
      "scored": true,
      "question": "A developer enables Amazon Bedrock model invocation logging to Amazon CloudWatch Logs and Amazon S3 to troubleshoot latency and token usage for a customer-facing AI application. However, end users frequently paste credit card numbers and medical details into prompts, and security compliance prohibits storing unmasked PII/PHI in log storage. Which controls mitigate this exposure? (Select ALL that apply.)",
      "options": {
        "A": "Apply a CloudWatch Logs data protection policy to the Bedrock log group to detect and mask sensitive identifiers (such as credit card numbers and health data) upon ingestion.",
        "B": "Configure Bedrock model invocation logging settings to exclude full text/image prompt and response payloads (logging only metadata such as token counts and latency) when full bodies are not required.",
        "C": "Apply an Amazon Bedrock Guardrail with PII/PHI redaction so sensitive entities are masked before model processing and logging.",
        "D": "Configure an S3 Lifecycle rule to transition the unmasked log files from S3 Standard to S3 Glacier Deep Archive after 30 days.",
        "E": "Enable CloudWatch Logs metric filters to count occurrences of 16-digit numbers, which automatically deletes the matching log events from the log stream."
      },
      "correctAnswers": [
        "A",
        "B",
        "C"
      ],
      "generalExplanation": "DVA-C03 Skill 2.3.5 focuses on protecting sensitive content in monitoring logs during interactions with AI services. Developers can mask PII/PHI at the log ingestion layer (CloudWatch Logs data protection policies), redact PII via Bedrock Guardrails, or disable logging of full prompt/completion bodies.",
      "explanations": {
        "A": "Correct. CloudWatch Logs data protection policies use pattern matching and machine learning to detect and mask PII/PHI in log events before they are persisted and viewed.",
        "B": "Correct. Bedrock invocation logging allows disabling text/image/embedding body delivery so only operational metadata (timestamps, model ID, token counts, latency) is recorded.",
        "C": "Correct. Applying Bedrock Guardrails with PII/PHI redaction masks sensitive data at the model boundary.",
        "D": "Incorrect. Moving unmasked PII/PHI to Glacier Deep Archive still retains unmasked sensitive data in violation of compliance rules.",
        "E": "Incorrect. CloudWatch Logs metric filters emit numerical metrics from log patterns; they do not redact or delete log events."
      }
    },
    {
      "id": "DVA03-E01-Q32",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.2 / Skill 2.2.2 \u2013 Certificate Management (ACM & Private CA)",
      "difficulty": "Easy",
      "type": "single",
      "scored": true,
      "question": "A developer deploys a public HTTPS REST API using a custom domain name (api.example.com) on Amazon API Gateway (Regional endpoint) and wants TLS certificates to be provisioned and automatically renewed with zero manual intervention. Which AWS service should the developer use?",
      "options": {
        "A": "AWS Certificate Manager (ACM)",
        "B": "AWS Secrets Manager",
        "C": "AWS KMS asymmetric signing keys",
        "D": "Amazon Cognito User Pools"
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "AWS Certificate Manager (ACM) provisions, manages, and automatically renews public SSL/TLS certificates for integrated AWS services including Amazon API Gateway, Elastic Load Balancing, and Amazon CloudFront at no additional charge for public certificates.",
      "explanations": {
        "A": "Correct. ACM issues public TLS certificates for api.example.com in the same Region as the Regional API Gateway endpoint and handles renewal automatically.",
        "B": "Incorrect. Secrets Manager stores secrets and rotates database/API credentials, not public TLS certificates for API Gateway custom domains.",
        "C": "Incorrect. KMS asymmetric keys perform raw cryptographic signing/verification, not X.509 TLS certificate issuance and renewal.",
        "D": "Incorrect. Amazon Cognito manages user authentication directories and identity federation, not TLS certificates."
      }
    },
    {
      "id": "DVA03-E01-Q33",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.1 / Skill 2.1.6 \u2013 IAM Identity vs. Resource Policies & Permissions Boundaries",
      "difficulty": "Hard",
      "type": "single",
      "scored": false,
      "question": "A platform team delegates IAM role creation to application developers so developers can create execution roles for their AWS Lambda functions. However, the platform team must ensure that no developer-created Lambda role can ever access Amazon S3 buckets tagged Environment=Production or invoke IAM administrative APIs, even if a developer attaches AdministratorAccess to the role. Which IAM feature enforces this upper limit?",
      "options": {
        "A": "Require developers (via their own IAM policy condition iam:PermissionsBoundary) to attach a platform-managed IAM Permissions Boundary to every role they create.",
        "B": "Attach an IAM group policy to the newly created Lambda execution roles denying S3 and IAM access.",
        "C": "Configure an AWS CloudTrail trail to revert any unauthorized IAM role policy attachments within 15 minutes.",
        "D": "Set the MaxSessionDuration property on all developer-created Lambda roles to 900 seconds."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "An IAM permissions boundary sets the maximum permissions that an identity-based policy can grant to an IAM user or role. Effective permissions are the intersection of the identity-based policy and the permissions boundary.",
      "explanations": {
        "A": "Correct. Enforcing an IAM permissions boundary on delegated role creation caps the maximum effective permissions of the role regardless of what identity policies (even AdministratorAccess) are attached to it.",
        "B": "Incorrect. IAM groups can only contain IAM users, not IAM roles.",
        "C": "Incorrect. CloudTrail logs API activity for auditing; it does not preventively block privilege escalation.",
        "D": "Incorrect. MaxSessionDuration limits how long an assumed role session lasts, not which AWS actions or resources the role can access."
      }
    },
    {
      "id": "DVA03-E01-Q34",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.1 / Skill 2.1.5 \u2013 Authenticated API Calls (SigV4 & Authorizers)",
      "difficulty": "Medium",
      "type": "single",
      "scored": false,
      "question": "An internal microservices platform exposes an Amazon API Gateway REST API that must be invoked exclusively by backend AWS Lambda functions and Amazon ECS tasks located in other AWS accounts within the same organization. The team wants AWS IAM to authenticate and authorize every HTTP request without managing custom JWT validation code or API keys. How should the developer configure API Gateway and the calling services?",
      "options": {
        "A": "Set the API Gateway method authorization type to AWS_IAM, attach an API Gateway resource policy allowing the calling accounts' IAM roles, and sign outgoing HTTP requests using AWS Signature Version 4 (SigV4).",
        "B": "Set the API Gateway method authorization type to NONE and pass each caller's AWS Access Key ID in a custom X-Caller-Key HTTP header.",
        "C": "Attach an Amazon Cognito User Pool authorizer to the API Gateway method and configure ECS tasks to sign in with usernames and passwords.",
        "D": "Enable mutual TLS (mTLS) on API Gateway using a self-signed certificate shared across all calling Lambda functions."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Amazon API Gateway supports AWS_IAM authorization, which validates AWS Signature Version 4 (SigV4) signatures computed from temporary IAM role credentials and evaluates both identity-based policies and the API Gateway resource policy.",
      "explanations": {
        "A": "Correct. AWS_IAM authorization with SigV4 request signing leverages native IAM roles and cross-account resource policies without custom token issuers or static secrets.",
        "B": "Incorrect. Passing an access key ID in an unauthenticated custom header does not cryptographically verify caller identity and leaves the API open to spoofing.",
        "C": "Incorrect. Cognito User Pools are designed for human end-user sign-in flows, not machine-to-machine IAM role authentication across AWS accounts.",
        "D": "Incorrect. While mTLS verifies client certificates, the requirement explicitly asks to use AWS IAM to authenticate and authorize requests without managing certificates or keys."
      }
    },
    {
      "id": "DVA03-E01-Q35",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.2 / Skill 2.2.3 \u2013 Client-Side vs. Server-Side Encryption",
      "difficulty": "Medium",
      "type": "single",
      "scored": false,
      "question": "A defense contractor builds a document-archiving application that uploads sensitive engineering schematics to Amazon S3. Regulatory rules stipulate that plaintext data must never exist in memory on AWS-managed S3 servers\u2014even momentarily before encryption\u2014and that encryption keys must be managed and applied inside the client application before bytes leave the compute instance. Which encryption approach satisfies this requirement?",
      "options": {
        "A": "Implement client-side encryption using the AWS Encryption SDK (or S3 Encryption Client) backed by an AWS KMS customer-managed key before calling PutObject.",
        "B": "Enable S3 Server-Side Encryption with AWS KMS (SSE-KMS) and enforce it via an S3 bucket policy.",
        "C": "Enable S3 Server-Side Encryption with Customer-Provided Keys (SSE-C) and pass the AES-256 key in the PutObject HTTP headers.",
        "D": "Enable S3 Default Encryption with Amazon S3 Managed Keys (SSE-S3) and use S3 Transfer Acceleration over HTTPS."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "With server-side encryption (SSE-S3, SSE-KMS, SSE-C), Amazon S3 receives plaintext bytes over TLS and encrypts them on the server side before writing to disk. When policy forbids S3 servers from ever seeing plaintext bytes, client-side encryption is required.",
      "explanations": {
        "A": "Correct. Client-side encryption encrypts the schematic locally inside the application using the AWS Encryption SDK before transmitting ciphertext to S3, ensuring S3 only ever receives encrypted bytes.",
        "B": "Incorrect. SSE-KMS performs encryption on Amazon S3's servers after receiving the plaintext object over TLS.",
        "C": "Incorrect. Although the customer supplies the encryption key in SSE-C, S3 still receives the plaintext object over TLS and performs the encryption on the server side.",
        "D": "Incorrect. SSE-S3 is server-side encryption managed entirely by Amazon S3."
      }
    },
    {
      "id": "DVA03-E01-Q36",
      "examId": "exam-01",
      "domain": "Domain 2: Security",
      "skill": "Task 2.3 / Skill 2.3.1 \u2013 Managing Access to AI Services",
      "difficulty": "Easy",
      "type": "single",
      "scored": false,
      "question": "An AWS Lambda function needs to invoke a specific Amazon Bedrock foundation model in us-east-1 using the Converse API. To adhere to the principle of least privilege, which IAM permission configuration should the developer attach to the Lambda execution role?",
      "options": {
        "A": "Grant bedrock:InvokeModel and bedrock:InvokeModelWithResponseStream scoped specifically to the target foundation model or inference profile ARN.",
        "B": "Attach the AmazonBedrockFullAccess AWS managed policy on Resource '*' so the function can create models and invoke any endpoint.",
        "C": "Grant kms:Decrypt on Resource '*' and rely on Bedrock's default resource-based policy to allow all Lambda functions in the account.",
        "D": "Grant sts:AssumeRole on the foundation model ARN and pass the Bedrock model ID as a session tag."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Invoking foundation models via Bedrock's InvokeModel or Converse APIs requires bedrock:InvokeModel (and bedrock:InvokeModelWithResponseStream for streaming) scoped to the specific model or inference profile ARN.",
      "explanations": {
        "A": "Correct. Scoping bedrock:InvokeModel and bedrock:InvokeModelWithResponseStream to the specific foundation model or inference profile ARN enforces least privilege.",
        "B": "Incorrect. AmazonBedrockFullAccess on '*' grants broad administrative permissions (such as deleting guardrails or custom models) far beyond runtime inference.",
        "C": "Incorrect. Amazon Bedrock foundation models do not expose resource-based policies that grant automatic invocation to Lambda functions without IAM permissions.",
        "D": "Incorrect. Foundation model ARNs are not IAM roles and cannot be assumed via sts:AssumeRole."
      }
    },
    {
      "id": "DVA03-E01-Q37",
      "examId": "exam-01",
      "domain": "Domain 3: Testing and Deployment",
      "skill": "Task 3.1 / Skill 3.1.1 \u2013 Dependency Management with CodeArtifact",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "An engineering organization builds internal Node.js and Python packages that must be shared securely across multiple AWS accounts, while also caching public packages from npmjs.com and PyPI so AWS CodeBuild jobs succeed even if external public registries experience brief outages. Which AWS service meets this requirement with minimal operational overhead?",
      "options": {
        "A": "AWS CodeArtifact configured with an internal repository connected to external public upstream repositories.",
        "B": "Amazon ECR configured with pull-through cache rules for npm and PyPI packages.",
        "C": "AWS Systems Manager Parameter Store storing zipped Python wheels and Node modules as StringList parameters.",
        "D": "AWS Lambda Layers replicated across all accounts every time a developer runs npm install."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "AWS CodeArtifact is a fully managed artifact repository service for npm, PyPI, Maven, NuGet, and Swift packages. Configuring external connections to public registries caches fetched dependencies locally while hosting private internal packages.",
      "explanations": {
        "A": "Correct. CodeArtifact stores private organizational packages and proxies/caches upstream public packages from npm and PyPI, providing resilience against public registry outages and IAM-governed access.",
        "B": "Incorrect. Amazon ECR is a container image and OCI artifact registry, not a language package manager for npm or PyPI.",
        "C": "Incorrect. Parameter Store parameters are capped at 4 KB (Standard) or 8 KB (Advanced) and are meant for configuration strings, not binary software packages.",
        "D": "Incorrect. Lambda Layers are runtime deployment artifacts for Lambda functions, not a general-purpose build-time package registry for CodeBuild."
      }
    },
    {
      "id": "DVA03-E01-Q38",
      "examId": "exam-01",
      "domain": "Domain 3: Testing and Deployment",
      "skill": "Task 3.1 / Skill 3.1.2 \u2013 Container Images & Amazon ECR",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A CI/CD pipeline builds Docker images for an Amazon ECS service and pushes them to Amazon ECR on every commit. Over six months, storage costs have grown substantially due to thousands of old untagged images, and an incident occurred when a build overwrote an existing production release tag. Which two ECR features resolve both issues?",
      "options": {
        "A": "Enable image tag immutability on the ECR repository and configure an ECR lifecycle policy to automatically expire untagged images older than 7 days.",
        "B": "Enable S3 Intelligent-Tiering on the ECR repository and set the ECS task definition image tag to :latest.",
        "C": "Configure ECR cross-region replication to move old untagged images to Amazon S3 Glacier and disable docker push permissions.",
        "D": "Enable enhanced image scanning on push and attach an AWS CloudFormation deletion policy to overwrite duplicate tags."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Amazon ECR image tag immutability prevents existing image tags (such as v1.4.2) from being overwritten, while ECR lifecycle policies automate cleanup of unused or untagged images based on age or count.",
      "explanations": {
        "A": "Correct. Tag immutability protects release tags from accidental overwrites, and an ECR lifecycle policy purges stale untagged images automatically to control storage costs.",
        "B": "Incorrect. ECR repositories do not expose S3 Intelligent-Tiering settings to users, and relying on :latest makes deployments non-deterministic.",
        "C": "Incorrect. Cross-region replication copies images to another Region rather than expiring stale untagged images.",
        "D": "Incorrect. Image scanning detects OS and language package vulnerabilities, not tag overwrites or untagged image cleanup."
      }
    },
    {
      "id": "DVA03-E01-Q39",
      "examId": "exam-01",
      "domain": "Domain 3: Testing and Deployment",
      "skill": "Task 3.1 / Skill 3.1.4 \u2013 Environment-Specific Configuration",
      "difficulty": "Hard",
      "type": "multiple",
      "scored": true,
      "question": "A development team runs a high-traffic checkout API on AWS Lambda and wants to roll out dynamic feature flags (such as toggling a new payment provider) across production traffic gradually over 20 minutes. If error rates spike during the rollout, the configuration change must automatically roll back without redeploying the Lambda function code. Which capabilities of AWS AppConfig support this workflow? (Select ALL that apply.)",
      "options": {
        "A": "Define a JSON Schema validator in AWS AppConfig to prevent syntactically or semantically invalid feature flag payloads from being deployed.",
        "B": "Use an AWS AppConfig deployment strategy with a gradual linear or exponential growth factor over 20 minutes.",
        "C": "Associate an Amazon CloudWatch alarm with the AppConfig environment so AppConfig automatically rolls back the configuration if the alarm enters the ALARM state.",
        "D": "Store the feature flags in Lambda environment variables and trigger a CloudFormation stack update for every percentage step.",
        "E": "Store the feature flag JSON document inside an Amazon S3 bucket with S3 Transfer Acceleration and configure Lambda to fetch it on every invocation."
      },
      "correctAnswers": [
        "A",
        "B",
        "C"
      ],
      "generalExplanation": "AWS AppConfig is specifically designed for validated, gradual, and monitored runtime configuration and feature flag rollouts without code redeployment, integrating directly with CloudWatch alarms for automatic rollback and the AppConfig Agent Lambda extension for low-latency local caching.",
      "explanations": {
        "A": "Correct. AppConfig validators (JSON Schema or Lambda validators) verify configuration correctness before deployment begins.",
        "B": "Correct. AppConfig deployment strategies control rollout velocity and bake time (e.g., gradual rollout over 20 minutes).",
        "C": "Correct. Linking a CloudWatch alarm to an AppConfig environment enables automated rollback if error metrics breach thresholds during rollout or bake time.",
        "D": "Incorrect. Updating Lambda environment variables creates new function versions and triggers cold starts across containers, rather than dynamic runtime feature flag updates.",
        "E": "Incorrect. Fetching an S3 object synchronously on every invocation lacks built-in schema validation, gradual traffic-ramping strategies, and automated CloudWatch alarm rollbacks."
      }
    },
    {
      "id": "DVA03-E01-Q40",
      "examId": "exam-01",
      "domain": "Domain 3: Testing and Deployment",
      "skill": "Task 3.2 / Skill 3.2.1 \u2013 Local Testing & Validation with AWS SAM",
      "difficulty": "Easy",
      "type": "single",
      "scored": true,
      "question": "A developer is building a serverless REST API using the AWS Serverless Application Model (AWS SAM) and wants to test an API Gateway endpoint and its backing Lambda function locally inside a Docker container that mimics the AWS Lambda runtime environment before deploying to an AWS account. Which AWS SAM CLI command should the developer run?",
      "options": {
        "A": "sam local start-api",
        "B": "sam package --output-template-file packaged.yaml",
        "C": "sam logs --tail",
        "D": "sam sync --watch"
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "The AWS SAM CLI provides local Docker-based emulation commands: sam local invoke runs a single function once, while sam local start-api spins up a local HTTP server emulating API Gateway endpoints.",
      "explanations": {
        "A": "Correct. sam local start-api starts a local HTTP server that routes requests to locally executed Docker containers running the Lambda handler code.",
        "B": "Incorrect. sam package zips local artifacts, uploads them to Amazon S3, and outputs a transformed template; it does not run local HTTP tests.",
        "C": "Incorrect. sam logs fetches CloudWatch Logs from a deployed Lambda function in AWS.",
        "D": "Incorrect. sam sync synchronizes local code changes directly to a live development stack in the AWS Cloud rather than running locally in Docker."
      }
    },
    {
      "id": "DVA03-E01-Q41",
      "examId": "exam-01",
      "domain": "Domain 3: Testing and Deployment",
      "skill": "Task 3.2 / Skill 3.2.2 \u2013 Mock APIs for External Dependencies",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A frontend team needs to begin integration testing against a new Amazon API Gateway REST API contract while the backend team is still implementing the AWS Lambda business logic. The architect wants API Gateway itself to return realistic HTTP 200 and HTTP 400 JSON responses based on request parameters without invoking any Lambda function or external server. Which API Gateway integration type should be configured?",
      "options": {
        "A": "MOCK integration",
        "B": "AWS_PROXY integration",
        "C": "HTTP_PROXY integration",
        "D": "VPC_LINK integration"
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Amazon API Gateway's MOCK integration type generates responses directly within API Gateway using VTL mapping templates without forwarding requests to any backend compute service.",
      "explanations": {
        "A": "Correct. A MOCK integration returns static or VTL-templated responses directly from API Gateway, enabling parallel frontend development before backend handlers exist.",
        "B": "Incorrect. AWS_PROXY forwards the raw HTTP request directly to an AWS Lambda function backend.",
        "C": "Incorrect. HTTP_PROXY forwards requests to an external HTTP/HTTPS backend endpoint.",
        "D": "Incorrect. VPC_LINK connects API Gateway to private resources inside a VPC such as an Application Load Balancer or Network Load Balancer."
      }
    },
    {
      "id": "DVA03-E01-Q42",
      "examId": "exam-01",
      "domain": "Domain 3: Testing and Deployment",
      "skill": "Task 3.2 / Skill 3.2.4 \u2013 Application Environments & Lambda Aliases",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "An Amazon API Gateway REST API routes traffic to an AWS Lambda function. The team wants a single stable API Gateway integration ARN while shifting 10% of production traffic to Lambda version 4 and keeping 90% on Lambda version 3, with the ability to revert 100% back to version 3 instantly if issues occur. How should the developer configure Lambda and API Gateway?",
      "options": {
        "A": "Create a Lambda alias named PROD pointing to version 3 with weighted routing configured to send 10% of traffic to version 4, and point the API Gateway integration to the PROD alias ARN.",
        "B": "Point the API Gateway integration to the $LATEST qualifier and modify environment variables on $LATEST to switch between version 3 and version 4.",
        "C": "Create two separate API Gateway REST APIs and configure Amazon Route 53 weighted DNS records with a 1-second TTL.",
        "D": "Use Lambda Provisioned Concurrency to split incoming API Gateway requests 90/10 between two unpublished function drafts."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Lambda aliases are mutable pointers to immutable published function versions. Aliases natively support weighted routing between two versions, allowing instant traffic shifting without changing upstream ARNs in API Gateway.",
      "explanations": {
        "A": "Correct. Pointing API Gateway to the PROD alias ARN decouples the API endpoint from version numbers, while alias weighted routing splits traffic 90/10 between versions 3 and 4 and allows immediate rollback.",
        "B": "Incorrect. $LATEST is mutable and does not support weighted traffic splitting between published versions.",
        "C": "Incorrect. Duplicating entire REST APIs and relying on DNS caching adds unnecessary complexity and suffers from client DNS TTL caching delays during rollback.",
        "D": "Incorrect. Provisioned Concurrency pre-initializes execution environments for a version or alias; it does not perform traffic splitting."
      }
    },
    {
      "id": "DVA03-E01-Q43",
      "examId": "exam-01",
      "domain": "Domain 3: Testing and Deployment",
      "skill": "Task 3.3 / Skill 3.3.1 \u2013 Lambda Deployment Packaging",
      "difficulty": "Easy",
      "type": "single",
      "scored": true,
      "question": "A data science developer builds a Python AWS Lambda function that relies on several large scientific libraries whose uncompressed size is 1.4 GB. Attempting to upload the deployment artifact as a standard .zip archive fails because it exceeds the 250 MB unzipped deployment package limit. What is the most direct way to deploy this function on AWS Lambda?",
      "options": {
        "A": "Package the function code and dependencies as an OCI-compatible Docker container image (up to 10 GB), push it to Amazon ECR, and deploy the Lambda function from the ECR image URI.",
        "B": "Split the 1.4 GB dependencies across six separate AWS Lambda Layers attached to the same .zip function.",
        "C": "Compress the .zip archive using maximum gzip compression so the unzipped size check is bypassed.",
        "D": "Store the 1.4 GB libraries in AWS Systems Manager Parameter Store and load them into memory during handler execution."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "AWS Lambda enforces a 250 MB unzipped quota across a function's .zip deployment package plus all attached layers combined. However, Lambda functions packaged as container images in Amazon ECR support image sizes up to 10 GB.",
      "explanations": {
        "A": "Correct. Lambda container image support allows packaging up to 10 GB of runtime dependencies in Amazon ECR, easily accommodating the 1.4 GB scientific libraries.",
        "B": "Incorrect. The 250 MB unzipped size limit applies to the combined total of the deployment package and all attached layers (maximum 5 layers).",
        "C": "Incorrect. AWS Lambda validates the uncompressed size of the extracted archive, so higher compression ratios do not bypass the 250 MB unzipped quota.",
        "D": "Incorrect. Systems Manager Parameter Store has an 8 KB maximum parameter size and cannot store 1.4 GB of binaries."
      }
    },
    {
      "id": "DVA03-E01-Q44",
      "examId": "exam-01",
      "domain": "Domain 3: Testing and Deployment",
      "skill": "Task 3.3 / Skill 3.3.2 \u2013 Container Orchestration Deployments",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A team runs a stateless web microservice on Amazon ECS using the AWS Fargate launch type behind an Application Load Balancer (ALB). During rolling deployments of a new task definition revision, the team wants to ensure full capacity is maintained throughout the update so latency never degrades, temporarily allowing up to 200% of the desired task count before draining old tasks. Which ECS deployment configuration achieves this?",
      "options": {
        "A": "Set Minimum healthy percent to 100% and Maximum percent to 200% in the ECS service deployment configuration.",
        "B": "Set Minimum healthy percent to 50% and Maximum percent to 100% in the ECS service deployment configuration.",
        "C": "Set Minimum healthy percent to 0% and Maximum percent to 100% and disable ALB connection draining.",
        "D": "Switch the ECS service scheduling strategy from REPLICA to DAEMON on AWS Fargate."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "In Amazon ECS rolling updates, Minimum healthy percent defines the lower bound of running tasks relative to desired count during deployment, while Maximum percent defines the upper bound.",
      "explanations": {
        "A": "Correct. Setting Minimum healthy percent to 100% and Maximum percent to 200% launches all new tasks first before draining and stopping old tasks, preserving 100% capacity throughout the deployment.",
        "B": "Incorrect. Setting Minimum healthy percent to 50% and Maximum percent to 100% stops half of the existing tasks before starting new ones, reducing capacity by 50% during deployment.",
        "C": "Incorrect. Setting Minimum healthy percent to 0% stops all running tasks before launching new ones, causing full downtime.",
        "D": "Incorrect. AWS Fargate does not support the DAEMON scheduling strategy (which places one task per EC2 container instance)."
      }
    },
    {
      "id": "DVA03-E01-Q45",
      "examId": "exam-01",
      "domain": "Domain 3: Testing and Deployment",
      "skill": "Task 3.3 / Skill 3.3.4 \u2013 AWS CodeDeploy Lifecycle Hooks",
      "difficulty": "Hard",
      "type": "single",
      "scored": true,
      "question": "A developer configures AWS CodeDeploy with a Canary10Percent5Minutes deployment preference to release a new version of an AWS Lambda function. Before shifting any live user traffic to the newly deployed version, the team wants to run an automated smoke-test Lambda function that invokes the new version directly and fails the deployment if the smoke test returns an error. Which hook in the CodeDeploy AppSpec file should execute this validation?",
      "options": {
        "A": "BeforeAllowTraffic",
        "B": "AfterAllowTraffic",
        "C": "ApplicationStop",
        "D": "ValidateService"
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "For AWS Lambda deployments, CodeDeploy supports two lifecycle event hooks in appspec.yml: BeforeAllowTraffic (runs after the new version is deployed, before any traffic shifts to it) and AfterAllowTraffic (runs after all traffic has shifted to the new version).",
      "explanations": {
        "A": "Correct. BeforeAllowTraffic executes the validation Lambda function prior to routing any production traffic to the new version; if it reports Failed via PutLifecycleEventHookExecutionStatus, CodeDeploy aborts and rolls back.",
        "B": "Incorrect. AfterAllowTraffic runs only after 100% of production traffic has already been shifted to the new version.",
        "C": "Incorrect. ApplicationStop is an EC2/on-premises in-place deployment hook, not a Lambda deployment hook.",
        "D": "Incorrect. ValidateService is an EC2/on-premises deployment hook; Lambda deployments use BeforeAllowTraffic and AfterAllowTraffic."
      }
    },
    {
      "id": "DVA03-E01-Q46",
      "examId": "exam-01",
      "domain": "Domain 3: Testing and Deployment",
      "skill": "Task 3.3 / Skill 3.3.7 \u2013 Automated Rollbacks",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "An engineering team deploys infrastructure and serverless application updates via AWS CloudFormation in an automated CI/CD pipeline. Sometimes a CloudFormation stack update completes resource provisioning cleanly, yet an existing Amazon CloudWatch alarm monitoring HTTP 5XX errors transitions to the ALARM state 3 minutes later due to a subtle runtime bug. How can CloudFormation automatically roll back the stack when that alarm triggers?",
      "options": {
        "A": "Configure CloudFormation rollback triggers specifying the CloudWatch alarm ARN and a monitoring time window (e.g., 10 minutes) during stack creation or update.",
        "B": "Enable Termination Protection on the CloudFormation stack so failed updates automatically revert to the previous template.",
        "C": "Create a CloudFormation DeletionPolicy: Retain attribute on every resource in the template.",
        "D": "Run cloudformation detect-stack-drift after every deployment to revert resource properties automatically."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "CloudFormation rollback triggers monitor specified CloudWatch alarms during stack creation/update and for an optional monitoring period afterward. If any monitored alarm enters the ALARM state, CloudFormation automatically rolls back the entire stack operation.",
      "explanations": {
        "A": "Correct. Rollback triggers bind CloudWatch alarms and a post-update observation window directly to the CloudFormation stack update, triggering automatic rollback on alarm breach.",
        "B": "Incorrect. Termination Protection prevents accidental deletion of a stack; it does not roll back unhealthy stack updates.",
        "C": "Incorrect. DeletionPolicy: Retain prevents resources from being deleted when a stack is deleted or a resource is removed, rather than rolling back unhealthy updates.",
        "D": "Incorrect. Drift detection identifies out-of-band configuration changes made outside CloudFormation; it does not trigger automated rollbacks."
      }
    },
    {
      "id": "DVA03-E01-Q47",
      "examId": "exam-01",
      "domain": "Domain 3: Testing and Deployment",
      "skill": "Task 3.3 / Skill 3.3.9 \u2013 AI-Assisted CI/CD & Testing Workflows",
      "difficulty": "Medium",
      "type": "multiple",
      "scored": true,
      "question": "A software team is modernizing its CI/CD workflow on AWS by incorporating AWS AI developer tools across testing and release stages. Which use cases align with DVA-C03 best practices for AI-assisted testing and CI/CD workflows? (Select ALL that apply.)",
      "options": {
        "A": "Generating unit tests and edge-case regression test suites from code diffs and specifications to improve test coverage before merge.",
        "B": "Analyzing failed CodeBuild test logs automatically to summarize root causes and suggest targeted code fixes.",
        "C": "Performing post-deployment log and metric validation to flag anomalous error patterns after a release.",
        "D": "Allowing an AI tool to bypass all IAM permission boundaries and push unreviewed changes directly to production without audit logging.",
        "E": "Replacing AWS CloudTrail with natural-language AI summaries as the sole compliance audit record."
      },
      "correctAnswers": [
        "A",
        "B",
        "C"
      ],
      "generalExplanation": "In DVA-C03 Skills 3.2.5 and 3.3.9, AWS AI tools support testing and CI/CD workflows through automated test generation, regression coverage analysis, build/test result analysis, deployment diff/risk review, and post-deployment validation\u2014always within standard IAM governance and audit controls.",
      "explanations": {
        "A": "Correct. AI-assisted test generation accelerates creation of unit and regression tests for new features and bug fixes.",
        "B": "Correct. Automated test result and build log analysis helps developers rapidly pinpoint failing assertions and defects.",
        "C": "Correct. Post-deployment validation uses AI-assisted observability analysis to detect regressions immediately after rollout.",
        "D": "Incorrect. AI tools operate under standard IAM least-privilege controls and must never bypass governance or security boundaries.",
        "E": "Incorrect. AWS CloudTrail remains the authoritative immutable API audit log; AI summaries supplement analysis rather than replacing compliance logging."
      }
    },
    {
      "id": "DVA03-E01-Q48",
      "examId": "exam-01",
      "domain": "Domain 3: Testing and Deployment",
      "skill": "Task 3.1 / Skill 3.1.5 \u2013 API Gateway Stages & Stage Variables",
      "difficulty": "Medium",
      "type": "single",
      "scored": false,
      "question": "A developer maintains a single Amazon API Gateway REST API with three stages: dev, staging, and prod. Each stage should invoke a corresponding AWS Lambda alias (dev, staging, or prod) without duplicating the API Gateway resource and method definitions across three separate APIs. How should the developer configure this?",
      "options": {
        "A": "Define a stage variable named lambdaAlias on each stage (set to dev, staging, or prod) and reference ${stageVariables.lambdaAlias} in the Lambda integration URI.",
        "B": "Hardcode three separate HTTP_PROXY endpoints in the same API Gateway method and select between them using an X-Stage header.",
        "C": "Create three API Gateway Usage Plans named dev, staging, and prod and attach Lambda alias ARNs to each Usage Plan.",
        "D": "Enable API Gateway Canary Release on the prod stage and set canary traffic to 50% for dev and 50% for staging."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "API Gateway stage variables act like environment variables for API stages, allowing a single API definition to route dynamically to different backend endpoints or Lambda aliases per stage.",
      "explanations": {
        "A": "Correct. Referencing arn:aws:lambda:region:account:function:myFunc:${stageVariables.lambdaAlias} routes each API Gateway stage to its matching Lambda alias cleanly.",
        "B": "Incorrect. An API Gateway method can only have one backend integration target per HTTP method.",
        "C": "Incorrect. Usage Plans control throttling and request quotas for API keys; they do not route requests to different Lambda aliases.",
        "D": "Incorrect. Stage canary settings split traffic within a single stage for testing new stage deployments, not separating dev/staging/prod environments."
      }
    },
    {
      "id": "DVA03-E01-Q49",
      "examId": "exam-01",
      "domain": "Domain 3: Testing and Deployment",
      "skill": "Task 3.2 / Skill 3.2.3 \u2013 Application Test Events",
      "difficulty": "Easy",
      "type": "single",
      "scored": false,
      "question": "A developer is writing an AWS Lambda function that processes Amazon S3 PutObject event notifications and wants to generate an authentic sample JSON event payload locally in the terminal to pass into sam local invoke without manually crafting the nested S3 event structure. Which command generates this payload?",
      "options": {
        "A": "sam local generate-event s3 put",
        "B": "aws s3api get-bucket-notification-configuration",
        "C": "sam validate --lint",
        "D": "aws lambda get-function-configuration"
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "The AWS SAM CLI includes sam local generate-event, which outputs realistic JSON event payloads for AWS event sources (such as S3, SQS, SNS, DynamoDB, API Gateway, and EventBridge) for local unit and integration testing.",
      "explanations": {
        "A": "Correct. sam local generate-event s3 put outputs a well-formed S3 PutObject event JSON payload that can be piped directly into sam local invoke.",
        "B": "Incorrect. get-bucket-notification-configuration returns the bucket's trigger rules, not a sample runtime event payload.",
        "C": "Incorrect. sam validate checks SAM/CloudFormation template syntax and linting rules.",
        "D": "Incorrect. get-function-configuration returns metadata about a deployed Lambda function (memory, timeout, runtime)."
      }
    },
    {
      "id": "DVA03-E01-Q50",
      "examId": "exam-01",
      "domain": "Domain 3: Testing and Deployment",
      "skill": "Task 3.3 / Skill 3.3.5 \u2013 Orchestrating CI/CD with CodePipeline",
      "difficulty": "Hard",
      "type": "single",
      "scored": false,
      "question": "A security-conscious organization uses AWS CodePipeline to build and deploy a containerized service across Dev, Staging, and Production AWS accounts. In the Build stage, AWS CodeBuild must authenticate to a private third-party SaaS API to run contract tests, and before deploying to Production, a release manager must explicitly approve the release. Which configuration implements both requirements cleanly?",
      "options": {
        "A": "Reference the third-party API token from AWS Secrets Manager inside the CodeBuild buildspec.yml env/secrets-manager block, and add a Manual Approval action in CodePipeline immediately preceding the Production deploy stage.",
        "B": "Store the third-party API token in plaintext inside buildspec.yml and configure an S3 bucket notification to pause CodePipeline until an object is deleted.",
        "C": "Pass the third-party API token as a CloudFormation NoEcho parameter in the Source stage and use CodeDeploy BeforeAllowTraffic to email the release manager.",
        "D": "Configure CodeBuild to prompt for interactive terminal stdin input during the build phase so a release manager can type the token and approval."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "CodeBuild natively integrates with AWS Secrets Manager via the secrets-manager section in buildspec.yml (automatically masking secret values in build logs), and CodePipeline includes a built-in Manual Approval action type for human sign-off gates between stages.",
      "explanations": {
        "A": "Correct. Using buildspec.yml secrets-manager integration securely injects and masks credentials at build time, while CodePipeline's Manual Approval action pauses pipeline progression until approved.",
        "B": "Incorrect. Storing secrets in plaintext inside buildspec.yml exposes credentials in source control.",
        "C": "Incorrect. CodeDeploy BeforeAllowTraffic runs automated validation hooks during deployment rather than serving as a pre-stage human approval gate in CodePipeline.",
        "D": "Incorrect. CodeBuild executes non-interactively in headless containers and cannot accept interactive stdin prompts."
      }
    },
    {
      "id": "DVA03-E01-Q51",
      "examId": "exam-01",
      "domain": "Domain 3: Testing and Deployment",
      "skill": "Task 3.3 / Skill 3.3.3 \u2013 Infrastructure as Code (CDK & CloudFormation)",
      "difficulty": "Medium",
      "type": "single",
      "scored": false,
      "question": "A team defines its serverless infrastructure using the AWS Cloud Development Kit (AWS CDK) in TypeScript. Before deploying changes to production, the team wants automated unit tests in CI to verify that every generated Amazon DynamoDB table in the synthesized stack has point-in-time recovery enabled and billing mode set to PAY_PER_REQUEST. Which AWS CDK module should the team use?",
      "options": {
        "A": "Use the aws-cdk-lib/assertions module (Template.fromStack and hasResourceProperties) to assert CloudFormation resource properties in unit tests.",
        "B": "Run cdk bootstrap --force on every pull request and inspect the AWS CloudTrail event history manually.",
        "C": "Deploy the CDK stack to production first and run AWS Config rules afterward to delete non-compliant tables.",
        "D": "Use sam local start-api to validate DynamoDB point-in-time recovery settings inside the synthesized CDK template."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "AWS CDK includes the assertions library (Template.fromStack), enabling developers to write fine-grained unit tests against synthesized CloudFormation templates in Jest, Pytest, or JUnit before deploying to AWS.",
      "explanations": {
        "A": "Correct. Template.fromStack(stack).hasResourceProperties('AWS::DynamoDB::Table', ...) deterministically validates infrastructure compliance during CI unit testing.",
        "B": "Incorrect. cdk bootstrap provisions initial CDK staging resources in an environment; it does not test stack resource properties.",
        "C": "Incorrect. Waiting until after production deployment to detect misconfigurations violates shift-left testing best practices.",
        "D": "Incorrect. sam local start-api emulates local API Gateway/Lambda HTTP requests and does not inspect DynamoDB table properties."
      }
    },
    {
      "id": "DVA03-E01-Q52",
      "examId": "exam-01",
      "domain": "Domain 4: Troubleshooting and Optimization",
      "skill": "Task 4.1 / Skill 4.1.1 \u2013 Debugging Service Integration Issues",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A single-page web application hosted at https://app.example.com calls an Amazon API Gateway REST API at https://api.example.com using JavaScript fetch() with a custom Authorization header and JSON body. When tested with curl, the API returns HTTP 200 OK, but in Chrome and Firefox the browser blocks the response with a Cross-Origin Resource Sharing (CORS) error on the preflight OPTIONS request. What is the root cause?",
      "options": {
        "A": "API Gateway does not have an OPTIONS method configured (or lacks Access-Control-Allow-Origin, Access-Control-Allow-Headers, and Access-Control-Allow-Methods headers in the OPTIONS response).",
        "B": "The browser's TLS certificate store does not trust AWS Certificate Manager certificates used by API Gateway.",
        "C": "The Lambda function's IAM execution role lacks the apigateway:AllowCors permission.",
        "D": "Amazon API Gateway REST APIs block all HTTP requests containing an Authorization header unless AWS WAF is attached."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Browsers send an HTTP OPTIONS preflight request before cross-origin requests that include custom headers (like Authorization) or application/json content types. API Gateway must respond to OPTIONS with the appropriate Access-Control-Allow-* CORS headers.",
      "explanations": {
        "A": "Correct. Non-simple cross-origin requests trigger a browser OPTIONS preflight; without an OPTIONS route returning matching Access-Control-Allow-Origin, Access-Control-Allow-Headers, and Access-Control-Allow-Methods headers, the browser blocks the request.",
        "B": "Incorrect. Standard browsers trust ACM public certificates; curl would also fail TLS validation if the certificate were untrusted.",
        "C": "Incorrect. No such IAM permission as apigateway:AllowCors exists; CORS is enforced by browsers via HTTP response headers.",
        "D": "Incorrect. API Gateway natively accepts Authorization headers without requiring AWS WAF."
      }
    },
    {
      "id": "DVA03-E01-Q53",
      "examId": "exam-01",
      "domain": "Domain 4: Troubleshooting and Optimization",
      "skill": "Task 4.1 / Skill 4.1.2 \u2013 Interpreting Metrics, Logs & Traces",
      "difficulty": "Hard",
      "type": "single",
      "scored": true,
      "question": "An AWS Lambda function processes records from an Amazon Kinesis Data Stream with 4 shards. CloudWatch metrics show that the function's Invocations count is steady, Errors is 0, and Throttles is 0, yet GetRecords.IteratorAgeMilliseconds has been steadily climbing for the past 2 hours. What is the most likely cause and resolution?",
      "options": {
        "A": "The Lambda function's per-batch processing duration exceeds the rate at which new records arrive on each shard; optimize handler logic, increase Lambda memory/CPU, or split shards to increase parallel Lambda consumers.",
        "B": "The Kinesis Data Stream's retention period expired, causing Lambda to re-read deleted records from the beginning of the stream.",
        "C": "The Lambda function is hitting account-level concurrent execution throttling, preventing any shard pollers from running.",
        "D": "The Lambda function's Dead-Letter Queue is full, causing Kinesis to pause record delivery."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "In Kinesis-to-Lambda integrations, Lambda processes one batch at a time per shard (unless ParallelizationFactor > 1 is configured). Rising IteratorAgeMilliseconds with zero errors and zero throttles indicates consumer throughput is slower than producer ingestion rate.",
      "explanations": {
        "A": "Correct. When record processing takes longer than record arrival intervals, the consumer falls behind the stream tip, increasing IteratorAgeMilliseconds. Increasing ParallelizationFactor, scaling shards, or tuning Lambda compute resolves the lag.",
        "B": "Incorrect. Expired records are permanently removed from Kinesis; Lambda cannot re-read deleted records.",
        "C": "Incorrect. Account-level concurrency throttling would show up in the Lambda Throttles metric, which the scenario states is 0.",
        "D": "Incorrect. Kinesis event source mappings use OnFailure destinations rather than a DLQ, and errors are reported as 0."
      }
    },
    {
      "id": "DVA03-E01-Q54",
      "examId": "exam-01",
      "domain": "Domain 4: Troubleshooting and Optimization",
      "skill": "Task 4.1 / Skill 4.1.3 \u2013 Querying Logs with CloudWatch Logs Insights",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A microservice writes JSON-formatted log lines to Amazon CloudWatch Logs containing fields statusCode, latencyMs, and endpoint. During an incident, an engineer needs to quickly find the 95th percentile latency (p95) grouped by endpoint for all requests where statusCode >= 500 over the last 30 minutes. Which tool and query syntax accomplishes this directly without exporting logs?",
      "options": {
        "A": "Use Amazon CloudWatch Logs Insights with: filter statusCode >= 500 | stats pct(latencyMs, 95) as p95Latency by endpoint",
        "B": "Create a CloudWatch Logs subscription filter streaming to Amazon S3 Glacier and run SQL queries with Amazon Athena.",
        "C": "Use AWS CloudTrail Event History filter with EventSource = logs.amazonaws.com and attribute latencyMs.",
        "D": "Configure a CloudWatch Metric Filter using the grep -E 'statusCode>=500' expression to compute p95 percentiles retroactively."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "CloudWatch Logs Insights automatically discovers JSON fields in log events and provides an interactive query language supporting filter, stats, aggregation functions like pct(), and grouping by fields.",
      "explanations": {
        "A": "Correct. CloudWatch Logs Insights natively parses JSON fields and computes percentile statistics (pct(latencyMs, 95)) grouped by endpoint in seconds without exporting logs.",
        "B": "Incorrect. Exporting to Glacier and querying via Athena adds unnecessary latency and infrastructure overhead when CloudWatch Logs Insights queries log groups directly.",
        "C": "Incorrect. CloudTrail records AWS control-plane/data-plane API calls, not application-level JSON latency logs.",
        "D": "Incorrect. Metric filters only emit metrics going forward from creation time and do not retroactively query historical log events."
      }
    },
    {
      "id": "DVA03-E01-Q55",
      "examId": "exam-01",
      "domain": "Domain 4: Troubleshooting and Optimization",
      "skill": "Task 4.2 / Skill 4.2.1 & 4.2.2 \u2013 Structured Logging & Custom Metrics",
      "difficulty": "Hard",
      "type": "multiple",
      "scored": true,
      "question": "A high-throughput AWS Lambda function processes 5,000 payment authorizations per second and needs to emit custom business metrics (such as paymentAmount and paymentProvider) to Amazon CloudWatch while retaining rich searchable context in CloudWatch Logs\u2014without adding synchronous network latency from cloudwatch:PutMetricData API calls inside the critical payment path. Which practices satisfy these requirements? (Select ALL that apply.)",
      "options": {
        "A": "Emit logs formatted according to the Amazon CloudWatch Embedded Metric Format (EMF) JSON specification to standard output (stdout).",
        "B": "Include a correlation ID (such as the AWS X-Ray trace ID) and structured JSON fields in every log entry to trace requests across services.",
        "C": "Call cloudwatch.putMetricData() synchronously inside a loop for every individual payment transaction before returning the HTTP response.",
        "D": "Use an AWS Distro for OpenTelemetry (ADOT) or CloudWatch EMF client library to batch and serialize metric dimensions cleanly.",
        "E": "Disable CloudWatch Logs for the Lambda function and write custom metrics to an unencrypted file in /tmp."
      },
      "correctAnswers": [
        "A",
        "B",
        "D"
      ],
      "generalExplanation": "CloudWatch Embedded Metric Format (EMF) lets applications write structured JSON logs containing metric metadata to stdout/CloudWatch Logs; CloudWatch asynchronously extracts custom metrics from those logs with zero synchronous PutMetricData network overhead.",
      "explanations": {
        "A": "Correct. Writing EMF-formatted JSON to stdout allows CloudWatch to extract high-cardinality custom metrics asynchronously while simultaneously storing the structured JSON log event.",
        "B": "Correct. Structured JSON logging with correlation/X-Ray trace IDs enables rapid cross-service filtering in CloudWatch Logs Insights.",
        "C": "Incorrect. Synchronous PutMetricData network calls inside a 5,000 TPS critical path add HTTP round-trip latency and risk CloudWatch API throttling.",
        "D": "Correct. Official EMF/ADOT libraries handle JSON schema formatting and dimension serialization without blocking handler execution.",
        "E": "Incorrect. Files written to /tmp are ephemeral per execution environment and are never ingested into CloudWatch Metrics."
      }
    },
    {
      "id": "DVA03-E01-Q56",
      "examId": "exam-01",
      "domain": "Domain 4: Troubleshooting and Optimization",
      "skill": "Task 4.2 / Skill 4.2.4 \u2013 Distributed Tracing with AWS X-Ray",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "An e-commerce checkout workflow spans Amazon API Gateway, three AWS Lambda functions, Amazon DynamoDB, and an external payment gateway. Developers instrument the code with the AWS X-Ray SDK and want to filter traces in the X-Ray console by customerTier (e.g., 'Enterprise' vs. 'Free') and orderId, while also attaching the full serialized shopping cart JSON payload for debugging without indexing the cart JSON. How should the developer record these values in X-Ray?",
      "options": {
        "A": "Record customerTier and orderId as X-Ray annotations, and record the full shopping cart JSON payload as X-Ray metadata.",
        "B": "Record both customerTier and the full shopping cart JSON payload as X-Ray annotations so both are indexed.",
        "C": "Record customerTier and orderId as X-Ray metadata, and store the shopping cart JSON in the segment's HTTP status field.",
        "D": "Append customerTier, orderId, and the full shopping cart JSON to the X-Ray Trace ID header."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "In AWS X-Ray, annotations are simple key-value pairs (strings, numbers, booleans) indexed by X-Ray for filter expressions (up to 50 per trace), whereas metadata can store arbitrary nested JSON objects for debugging inspection without being indexed.",
      "explanations": {
        "A": "Correct. Annotations are indexed so developers can search traces with filter expressions like annotation.customerTier = \"Enterprise\", while metadata stores arbitrary unindexed JSON payloads.",
        "B": "Incorrect. Annotations only accept scalar values (string, number, boolean) and are limited to 50 per trace\u2014complex nested JSON objects are not supported as annotations.",
        "C": "Incorrect. Metadata is not indexed and cannot be used in X-Ray trace filter expressions.",
        "D": "Incorrect. X-Ray Trace IDs follow a strict format (version-epochHex-uniqueId) and cannot carry arbitrary application payloads."
      }
    },
    {
      "id": "DVA03-E01-Q57",
      "examId": "exam-01",
      "domain": "Domain 4: Troubleshooting and Optimization",
      "skill": "Task 4.2 / Skill 4.2.5 \u2013 Workload Health Checks & Probes",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A containerized Java Spring Boot microservice runs on Amazon EKS behind an Application Load Balancer. On startup, the container takes 25 seconds to warm up its connection pools and load reference caches before it can serve traffic. During transient database blips, the pod should temporarily stop receiving new HTTP traffic without being killed and restarted, whereas if the JVM deadlocks permanently, Kubernetes should restart the container. How should the developer configure Kubernetes probes?",
      "options": {
        "A": "Configure a startupProbe covering the 25-second initialization window, a readinessProbe checking downstream dependency health to control Service/ALB traffic routing, and a livenessProbe checking lightweight internal JVM responsiveness to trigger container restarts on deadlock.",
        "B": "Configure only a livenessProbe checking database connectivity every 2 seconds with failureThreshold=1 so Kubernetes restarts the pod on any transient database blip.",
        "C": "Configure only a readinessProbe with initialDelaySeconds=0 and disable liveness and startup probes.",
        "D": "Use an Amazon Route 53 DNS health check pointing to the pod's private cluster IP to restart deadlocked containers."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "In Kubernetes/Amazon EKS, startupProbes protect slow-starting containers during initialization, readinessProbes determine whether a pod is ready to accept network traffic (removing it from endpoints without restarting it), and livenessProbes detect unrecoverable deadlocks that require restarting the container.",
      "explanations": {
        "A": "Correct. Separating startup, readiness (traffic gating during transient dependency issues), and liveness (restarting deadlocked processes) prevents cascading restart loops while ensuring traffic only routes to healthy pods.",
        "B": "Incorrect. Coupling livenessProbes to external database health causes Kubernetes to kill and restart healthy pods during transient database blips, amplifying outages.",
        "C": "Incorrect. Without a livenessProbe, deadlocked containers are never restarted, and initialDelaySeconds=0 causes premature readiness failures during the 25-second warmup.",
        "D": "Incorrect. Route 53 health checks monitor public endpoints and update DNS records; they cannot restart containers inside an EKS cluster."
      }
    },
    {
      "id": "DVA03-E01-Q58",
      "examId": "exam-01",
      "domain": "Domain 4: Troubleshooting and Optimization",
      "skill": "Task 4.3 / Skill 4.3.1 \u2013 Concurrency & Connection Pooling",
      "difficulty": "Hard",
      "type": "single",
      "scored": true,
      "question": "A serverless API built with Amazon API Gateway and AWS Lambda queries an Amazon RDS for MySQL (db.t3.medium) database. During sudden traffic bursts, Lambda scales rapidly to 600 concurrent execution environments, each opening a new TCP/TLS database connection, which triggers 'Too many connections' errors on RDS and spikes CPU from TLS handshakes. Which architectural change resolves connection exhaustion with minimal application code changes?",
      "options": {
        "A": "Deploy Amazon RDS Proxy in front of the RDS database, update the Lambda function's database endpoint to point to the RDS Proxy endpoint, and initialize the database connection pool outside the Lambda handler.",
        "B": "Enable Lambda Provisioned Concurrency set to 600 so all 600 containers open their database connections simultaneously at deployment time.",
        "C": "Move the database connection creation inside the Lambda handler function and call connection.close() at the end of every invocation.",
        "D": "Increase the Lambda function timeout from 10 seconds to 15 minutes so connections wait in line for RDS slots."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Amazon RDS Proxy is a fully managed, highly available database proxy that pools and shares established database connections across bursts of serverless Lambda invocations, preventing connection exhaustion and reducing failover times.",
      "explanations": {
        "A": "Correct. RDS Proxy multiplexes hundreds of Lambda client connections over a smaller pool of persistent RDS database connections, while initializing the client outside the handler reuses connections across warm invocations.",
        "B": "Incorrect. Provisioned Concurrency pre-warms 600 Lambda instances immediately, which would open 600 simultaneous connections upfront and trigger the exact same RDS connection limit error.",
        "C": "Incorrect. Opening and closing a new TCP + TLS + MySQL authentication handshake on every single invocation adds massive latency and high RDS CPU load.",
        "D": "Incorrect. Increasing Lambda timeout does not increase max_connections on the RDS instance."
      }
    },
    {
      "id": "DVA03-E01-Q59",
      "examId": "exam-01",
      "domain": "Domain 4: Troubleshooting and Optimization",
      "skill": "Task 4.3 / Skill 4.3.2 \u2013 Optimizing Lambda Memory & Compute",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A CPU-intensive image-processing AWS Lambda function configured with 256 MB of memory takes an average of 4,800 ms per invocation. The developer tests increasing the memory configuration to 1,536 MB (6x higher) and observes that average execution duration drops to 750 ms. Why did increasing memory reduce execution time, and how does this affect invocation cost?",
      "options": {
        "A": "AWS Lambda allocates vCPU power and network bandwidth proportionally to configured memory; because duration dropped by more than 6x (4,800 ms to 750 ms), total GB-seconds and cost actually decreased while latency improved.",
        "B": "Increasing memory enables Lambda's GPU acceleration mode, though invocation cost always scales strictly by 6x regardless of execution duration.",
        "C": "AWS Lambda allocates fixed CPU across all memory tiers, so the speedup occurred only because garbage collection stopped running.",
        "D": "Increasing memory above 1,024 MB switches the function automatically to AWS Fargate billing per second."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "In AWS Lambda, memory configuration (128 MB to 10,240 MB) is the primary lever for compute power: vCPU capacity scales linearly with allocated memory (reaching 1 full vCPU at 1,769 MB and up to 6 vCPUs at 10,240 MB). Because Lambda bills per GB-second, faster execution on CPU-bound workloads often costs the same or less.",
      "explanations": {
        "A": "Correct. 256 MB \u00d7 4.8 s = 1.2288 GB-seconds, whereas 1,536 MB \u00d7 0.75 s = 1.152 GB-seconds\u2014yielding both 6.4x faster performance and lower compute cost.",
        "B": "Incorrect. Lambda does not provide GPU instances, and billing is based on memory \u00d7 duration (GB-seconds), not memory alone.",
        "C": "Incorrect. CPU power is not fixed; it scales proportionally with configured memory.",
        "D": "Incorrect. Lambda functions remain billed under Lambda GB-second pricing up to 10,240 MB."
      }
    },
    {
      "id": "DVA03-E01-Q60",
      "examId": "exam-01",
      "domain": "Domain 4: Troubleshooting and Optimization",
      "skill": "Task 4.3 / Skill 4.3.3 \u2013 Optimizing Application Messaging (SQS)",
      "difficulty": "Easy",
      "type": "single",
      "scored": true,
      "question": "An application polls an Amazon SQS standard queue using ReceiveMessage calls in a tight loop. During off-peak hours when the queue is empty, the team notices millions of empty ReceiveMessage API calls resulting in unnecessary SQS request charges and elevated worker CPU usage. Which configuration reduces empty receives with minimal code changes?",
      "options": {
        "A": "Enable SQS long polling by setting ReceiveMessageWaitTimeSeconds to 20 seconds on the queue (or WaitTimeSeconds=20 on ReceiveMessage calls).",
        "B": "Set the SQS queue's VisibilityTimeout to 20 seconds so empty responses are cached.",
        "C": "Convert the SQS standard queue to an SQS FIFO queue, which disables empty ReceiveMessage billing.",
        "D": "Set the SQS DelaySeconds attribute to 20 seconds on the queue."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "SQS short polling (WaitTimeSeconds=0) samples a subset of servers and returns immediately even when empty. Long polling (WaitTimeSeconds up to 20 seconds) holds the connection open until a message arrives or the wait timer expires, dramatically reducing empty responses and cost.",
      "explanations": {
        "A": "Correct. Setting ReceiveMessageWaitTimeSeconds=20 enables long polling across all consumers by default, eliminating rapid empty-receive loops.",
        "B": "Incorrect. VisibilityTimeout controls how long a received message remains hidden from other consumers while being processed.",
        "C": "Incorrect. Both Standard and FIFO queues use short polling by default unless long polling is configured.",
        "D": "Incorrect. DelaySeconds postpones initial delivery of newly sent messages; it does not prevent empty ReceiveMessage responses."
      }
    },
    {
      "id": "DVA03-E01-Q61",
      "examId": "exam-01",
      "domain": "Domain 4: Troubleshooting and Optimization",
      "skill": "Task 4.3 / Skill 4.3.4 \u2013 Caching with DAX & ElastiCache",
      "difficulty": "Medium",
      "type": "single",
      "scored": true,
      "question": "A real-time bidding platform performs 120,000 eventually consistent GetItem reads per second against an Amazon DynamoDB table, requiring microsecond read latency. The team wants to add an in-memory write-through caching layer that is API-compatible with the existing DynamoDB SDK calls without rewriting application query logic to manage cache invalidation keys manually. Which service best meets this requirement?",
      "options": {
        "A": "Amazon DynamoDB Accelerator (DAX)",
        "B": "Amazon ElastiCache for Memcached",
        "C": "Amazon CloudFront edge caching",
        "D": "Amazon S3 Transfer Acceleration"
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "Amazon DynamoDB Accelerator (DAX) is a fully managed, highly available, in-memory cache built specifically for DynamoDB that delivers up to 10x performance improvement (microsecond latency) and is API-compatible with DynamoDB SDK calls.",
      "explanations": {
        "A": "Correct. DAX acts as a transparent write-through cache using the DAX client SDK, supporting DynamoDB GetItem, BatchGetItem, Query, and Scan calls with microsecond latency and automatic item cache updates on writes.",
        "B": "Incorrect. ElastiCache for Memcached requires manual cache-aside code, custom serialization, and explicit key invalidation logic.",
        "C": "Incorrect. CloudFront caches HTTP/HTTPS responses at global edge locations rather than serving microsecond VPC-internal DynamoDB SDK calls.",
        "D": "Incorrect. S3 Transfer Acceleration speeds up long-distance file uploads to Amazon S3 buckets."
      }
    },
    {
      "id": "DVA03-E01-Q62",
      "examId": "exam-01",
      "domain": "Domain 4: Troubleshooting and Optimization",
      "skill": "Task 4.3 / Skill 4.3.1 & 4.3.5 \u2013 Performance Bottlenecks & Cold Starts",
      "difficulty": "Hard",
      "type": "multiple",
      "scored": true,
      "question": "A financial trading API backed by Amazon API Gateway and an AWS Lambda function (written in Java) exhibits occasional 3.5-second p99 latency spikes whenever traffic scales up rapidly, whereas warm invocations complete in 45 ms. AWS X-Ray traces reveal that the 3.5-second delay occurs entirely during the Lambda Initialization phase before the handler begins executing. Which actions reduce or eliminate this initialization latency? (Select ALL that apply.)",
      "options": {
        "A": "Configure AWS Lambda Provisioned Concurrency on the production Lambda alias to keep initialized execution environments warm and ready to respond immediately.",
        "B": "Enable AWS Lambda SnapStart on the Java function version so Lambda snapshots the initialized Firecracker microVM memory/disk state and resumes from snapshot on scale-out.",
        "C": "Trim unused JAR dependencies from the deployment package and move SDK client initialization outside the handler method (or into a SnapStart beforeCheckpoint hook).",
        "D": "Set Reserved Concurrency to 1 on the Lambda function so only a single execution environment ever initializes.",
        "E": "Increase the API Gateway integration timeout to 29 seconds so initialization phases execute faster."
      },
      "correctAnswers": [
        "A",
        "B",
        "C"
      ],
      "generalExplanation": "The X-Ray Initialization subsegment represents a Lambda cold start (downloading the package, starting the JVM runtime, and executing static initialization code). Provisioned Concurrency, Lambda SnapStart (supported for Java, Python, and .NET), and reducing deployment artifact size directly target cold-start initialization latency.",
      "explanations": {
        "A": "Correct. Provisioned Concurrency pre-initializes the specified number of execution environments ahead of traffic spikes, eliminating cold starts within that concurrency envelope.",
        "B": "Correct. Lambda SnapStart pre-initializes the Java runtime once at publish time and caches an encrypted snapshot, restoring new execution environments in sub-second time.",
        "C": "Correct. Smaller deployment packages download and load faster, and initializing SDK clients during the init phase ensures they are warmed once per container.",
        "D": "Incorrect. Setting Reserved Concurrency to 1 caps total concurrency at 1 invocation at a time, causing massive HTTP 429 throttling under load.",
        "E": "Incorrect. Increasing gateway timeouts does not accelerate JVM startup or reduce cold-start latency."
      }
    },
    {
      "id": "DVA03-E01-Q63",
      "examId": "exam-01",
      "domain": "Domain 4: Troubleshooting and Optimization",
      "skill": "Task 4.1 / Skill 4.1.4 \u2013 Troubleshooting Deployment Failures",
      "difficulty": "Medium",
      "type": "single",
      "scored": false,
      "question": "An AWS CloudFormation stack update fails and rolls back with the error: 'Resource handler returned message: User: arn:aws:sts::123456789012:assumed-role/DeployRole/session is not authorized to perform: sqs:CreateQueue on resource: arn:aws:sqs:us-east-1:123456789012:orders-queue'. Where should the developer inspect the exact sequence of resource creation and failure events, and how should the issue be resolved?",
      "options": {
        "A": "Inspect the Events tab of the CloudFormation stack (or describe-stack-events) to identify the failed logical resource, and add sqs:CreateQueue permission to the IAM service role used by CloudFormation.",
        "B": "Inspect Amazon VPC Flow Logs for the SQS endpoint and attach a security group allowing port 443 to the SQS queue.",
        "C": "Enable AWS X-Ray active tracing on the CloudFormation template and re-run the stack update with --disable-rollback.",
        "D": "Add a DependsOn attribute to the SQS queue resource pointing to the IAM role ARN."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "CloudFormation records every resource state transition and failure reason in the Stack Events log (describe-stack-events). Because CloudFormation executes API calls using the caller's identity or a configured CloudFormation service role, missing IAM permissions must be granted to that role.",
      "explanations": {
        "A": "Correct. The CloudFormation Stack Events tab pinpoints the exact failing logical resource and missing IAM action, which is resolved by granting sqs:CreateQueue to the deployment role.",
        "B": "Incorrect. SQS queues are managed regional services that do not use VPC security groups or VPC Flow Logs for control-plane CreateQueue authorization.",
        "C": "Incorrect. AWS X-Ray traces application runtime requests, not CloudFormation control-plane resource provisioning.",
        "D": "Incorrect. DependsOn controls resource creation ordering within a template; it cannot grant missing IAM permissions."
      }
    },
    {
      "id": "DVA03-E01-Q64",
      "examId": "exam-01",
      "domain": "Domain 4: Troubleshooting and Optimization",
      "skill": "Task 4.2 / Skill 4.2.3 \u2013 Implementing Notification Alerts",
      "difficulty": "Easy",
      "type": "single",
      "scored": false,
      "question": "A DevOps team wants to receive an immediate Slack/webhook notification via an AWS Lambda function whenever an AWS CodePipeline execution transitions to the FAILED state. Which event-driven mechanism triggers the notification Lambda function with the lowest latency and minimal polling overhead?",
      "options": {
        "A": "Create an Amazon EventBridge rule matching aws.codepipeline 'CodePipeline Pipeline Execution State Change' events with state = FAILED and set the Lambda function as the target.",
        "B": "Configure a scheduled Lambda function to poll codepipeline:GetPipelineState every 5 minutes.",
        "C": "Enable S3 Event Notifications on the CodePipeline artifact bucket for s3:ObjectRemoved:* events.",
        "D": "Attach an Amazon CloudWatch Logs metric filter to the CodePipeline IAM service role."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "AWS CodePipeline emits native state-change events directly to the default Amazon EventBridge event bus in real time, allowing EventBridge rules to invoke Lambda, SNS, or other targets immediately.",
      "explanations": {
        "A": "Correct. EventBridge receives CodePipeline state-change events natively in near real time and triggers the notification Lambda function without polling.",
        "B": "Incorrect. Polling every 5 minutes adds up to 5 minutes of alert delay and unnecessary API calls.",
        "C": "Incorrect. Pipeline execution failures do not trigger S3 object deletion events on the artifact bucket.",
        "D": "Incorrect. CloudWatch Logs metric filters attach to CloudWatch Log Groups, not IAM roles."
      }
    },
    {
      "id": "DVA03-E01-Q65",
      "examId": "exam-01",
      "domain": "Domain 4: Troubleshooting and Optimization",
      "skill": "Task 4.1 & 4.3 / Skill 4.1.5 & 4.3.6 \u2013 AI-Assisted Troubleshooting & Optimization",
      "difficulty": "Medium",
      "type": "single",
      "scored": false,
      "question": "During a production incident, a developer notices elevated HTTP 500 error rates across several interconnected microservices monitored by Amazon CloudWatch logs, metrics, and AWS X-Ray traces. How can AWS AI-assisted operational investigation and developer tools accelerate root cause analysis and optimization?",
      "options": {
        "A": "Use AI-assisted operational investigations in Amazon CloudWatch (and AI developer tools such as Kiro) to correlate anomalous metrics, error log patterns, and trace bottlenecks automatically, surface probable root causes, and recommend targeted code or resource optimizations.",
        "B": "Configure an AI model to automatically delete all CloudWatch Log Groups and X-Ray traces whenever error rates exceed 5% so alarms clear immediately.",
        "C": "Use Amazon Bedrock to generate random synthetic error logs in production to test whether CloudWatch alarms can sustain high write throughput.",
        "D": "Disable AWS X-Ray sampling and rely exclusively on an LLM to guess application latency without telemetry data."
      },
      "correctAnswers": [
        "A"
      ],
      "generalExplanation": "DVA-C03 Skills 4.1.5 and 4.3.6 cover using AWS AI tools to analyze errors, correlate telemetry across logs/metrics/traces, generate troubleshooting suggestions, and identify code or resource optimization opportunities.",
      "explanations": {
        "A": "Correct. AI-assisted troubleshooting correlates telemetry signals across CloudWatch metrics, logs, and traces to pinpoint root causes and suggest concrete code or resource optimizations.",
        "B": "Incorrect. Deleting logs and traces destroys forensic evidence and does not resolve the underlying production failure.",
        "C": "Incorrect. Injecting fake error logs into production corrupts observability data and triggers false incident escalations.",
        "D": "Incorrect. AI troubleshooting relies on real telemetry (metrics, logs, traces) rather than guessing without data."
      }
    }
  ]
});
