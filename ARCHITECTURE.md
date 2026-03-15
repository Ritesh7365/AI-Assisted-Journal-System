# Architecture & Scaling

This document answers essential architectural questions about scaling the AI-Assisted Journal System for production use.

## How would you scale this to 100k users?

1. **Database Migration:** The current SQLite setup is designed for simplicity and local development. For 100k users, I would migrate to a robust relational database like **PostgreSQL** or a NoSQL database like **MongoDB**.
2. **Horizontal Scaling & Load Balancing:** The Node.js Express backend is stateless (except for the in-memory cache, which would be replaced). It can be dockerized and run on multiple instances managed by Kubernetes or AWS ECS. A load balancer (like NGINX or AWS ALB) would route traffic across instances.
3. **Database Connection Pooling & Indexing:** Ensure proper indexing on `userId` and `createdAt` columns for fast retrieval. Use a connection pool (e.g., `pg-pool`) to manage database connections efficiently.
4. **Caching Layer:** Implement a distributed cache (like **Redis**) to store frequently accessed data, such as user insights (which update only when a new entry is submitted) or recent journal entries, reducing database load.
5. **CDN for Frontend:** The React frontend build would be hosted on a CDN (Content Delivery Network like Cloudflare, AWS CloudFront, or Vercel) to serve static assets globally at low latency.

## How would you reduce LLM cost?

1. **Caching Analysis Results (Implemented):** If two users submit the exact same text, or a user resubmits, the system should cache the analysis result based on a hash of the text. This prevents redundant API calls. Currently, this is a simple in-memory cache, but in production, it would be a Redis cache with a suitable TTL.
2. **Batch Processing:** Instead of calling the LLM API for every single entry immediately, we could process them in batches during off-peak hours using a background worker (e.g., BullMQ), unless real-time analysis is strictly required.
3. **Model Selection:** Use the most cost-effective model that meets quality requirements. In this implementation, `gemini-2.5-flash` is used, which is significantly cheaper and faster than larger pro models while still being highly capable of emotion classification.
4. **Prompt Optimization:** Keep prompts concise and strictly instruct the LLM to output only JSON. This reduces output token count, which lowers cost and improves speed.
5. **Client-side Pre-filtering:** Implement basic checks on the client size (like minimum text length) to prevent sending empty or trivially short entries (e.g., "ok") to the LLM.

## How would you cache repeated analysis?

As demonstrated in `backend/server.js`, a caching mechanism can intercede before the LLM call:
1. **Hashing:** Generate a secure hash (e.g., SHA-256) of the lowercase, trimmed journal text.
2. **Key-Value Store:** Use this hash as the key in a fast key-value store like Redis.
3. **Lookup:** When a new `POST /api/journal/analyze` request comes in, check Redis for the hash.
4. **Return or Fetch:** 
   - If a cache hit occurs, immediately return the cached JSON result.
   - If a cache miss occurs, call the LLM API, store the result in Redis (with an optional Time-To-Live, though emotion analysis of static text shouldn't change), and return it to the user.

## How would you protect sensitive journal data?

Journal entries are highly personal and require strong security measures:

1. **Encryption at Rest:** Ensure the production database encrypts data on disk (e.g., AWS RDS storage encryption). For extreme privacy, the `text` field could be symmetrically encrypted at the application level before being saved to the database, though this complicates searchability.
2. **Encryption in Transit:** Enforce HTTPS/TLS for all communication between the client, backend, and the LLM provider.
3. **Authentication & Authorization:** Implement robust authentication (e.g., JWT, OAuth, or session cookies). Secure every API endpoint to verify that the requesting user is only accessing or analyzing their own data. The current mock `userId` parameter in headers/body must be replaced with secure tokens.
4. **Data Anonymization before LLM:** Before sending text to the LLM, use Named Entity Recognition (NER) to strip or mask Personally Identifiable Information (PII) like names, phone numbers, or addresses.
5. **Strict CORS & Rate Limiting:** Configure strict CORS policies to only allow the official frontend domain. Implement rate limiting (e.g., `express-rate-limit`) to prevent abuse and brute-force data scraping.
