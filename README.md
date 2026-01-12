# Alvorada - Email Insights System

A minimal monorepo system that authenticates users with Clerk, syncs Outlook emails via Microsoft Graph, and generates AI-powered insights on email threads.

## Demo Video

Watch a quick demo of the application in action:
**[📹 Demo Video](https://www.loom.com/share/1b8f3990ac3b460fadeab93eff741a20)**

## Prerequisites

- Node.js 18+ and pnpm 8+
- Docker and Docker Compose
- Clerk account with Microsoft OAuth configured
- OpenAI API key
- PostgreSQL (via Docker)

## Setup Instructions

### 1. Clerk Configuration

1. Create a Clerk application at [clerk.com](https://clerk.com)
2. Configure Microsoft OAuth provider:
   - Go to **User & Authentication** → **Social Connections**
   - Enable **Microsoft**
   - Configure OAuth scopes: `Mail.Read`, `User.Read`
   - Save the configuration
3. Copy your Clerk keys:
   - **Publishable Key** (for frontend)
   - **Secret Key** (for backend)

### 2. Environment Variables

Create `.env` files in both `apps/api` and `apps/web`:

**`apps/api/.env`**:
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/alvorada?schema=public
CLERK_SECRET_KEY=sk_test_...
OPENAI_API_KEY=sk-...
EMAIL_SYNC_LIMIT=15
PORT=3001
FRONTEND_URL=http://localhost:3000
REDIS_HOST=localhost
REDIS_PORT=6379
EMAIL_SYNC_CRON=0 */5 * * * *
```

**`apps/web/.env.local`**:
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

### 3. Database and Redis Setup

1. Start PostgreSQL and Redis:
```bash
docker-compose up -d
```

2. Generate Prisma client and run migrations:
```bash
pnpm install
pnpm db:generate
pnpm db:migrate
```

### 4. Running the Application

Start both frontend and backend:
```bash
pnpm dev
```

This will start:
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001

## Usage

1. **Access the Application**: Navigate to http://localhost:3000 in your browser
2. **Sign In**: Click the "Sign In" button on the landing page
3. **Authenticate with Microsoft**: 
   - On the Clerk sign-in page, click "Continue with Microsoft"
   - Sign in with your Microsoft/Outlook credentials
   - This automatically connects your Microsoft account for OAuth access
4. **Sync Emails**: Once signed in, click the "Sync Emails" button on the main dashboard
5. **View Threads**: Click "View Threads" to see all synced email threads, or navigate to `/threads`
6. **View Thread Details**: Click on any thread to see messages, attachments, and AI-powered insights

## Architecture Overview

This is a pnpm monorepo containing:

- **`apps/web`**: Next.js 14 App Router frontend with Clerk authentication
- **`apps/api`**: NestJS backend API with Prisma ORM
- **`packages/shared`**: Shared TypeScript types and Zod validators

### Tech Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS, Clerk
- **Backend**: NestJS, Prisma, PostgreSQL, OpenAI API
- **Authentication**: Clerk (with Microsoft OAuth integration)
- **Email API**: Microsoft Graph API
- **AI**: OpenAI GPT-4o-mini

### Repository Layer

This project implements a **lightweight repository pattern** to separate data access logic from business logic. This architectural decision demonstrates several important principles:

**Why Repositories?**
- **Testability**: Repositories can be easily mocked in unit tests, allowing services to be tested in isolation
- **Separation of Concerns**: Services focus on business logic, repositories handle data access details
- **Maintainability**: Complex queries are encapsulated in named methods with clear purposes
- **Future-proofing**: If we need to switch ORMs or add caching, changes are isolated to repositories

**Implementation Approach:**
- Repositories are **not** full CRUD wrappers—they only expose operations that are actually used
- Each repository method has a **clear, domain-specific purpose** (e.g., `findByClerkIdOrCreate`, `upsertByConversationId`)
- Complex operations (like `upsertWithActionItems`) are extracted to repositories to keep services clean
- Prisma is still used directly in repositories—we're not abstracting away the ORM, just organizing access patterns
- **Domain-Driven Design**: Repositories are organized by domain, not by technical layer
  - `threads/repositories/`: Thread, Message, Attachment, ThreadInsight repositories
  - `users/repositories/`: User repository
  - `email/repositories/`: SyncState repository
- Each domain module exports its repositories, promoting encapsulation and domain ownership

The repository layer includes:
- **Threads Domain** (`threads/repositories/`):
  - `ThreadRepository`: Thread operations with related data
  - `MessageRepository`: Message CRUD and bulk operations
  - `AttachmentRepository`: Attachment metadata management
  - `ThreadInsightRepository`: Complex insight operations with action items
- **Users Domain** (`users/repositories/`):
  - `UserRepository`: User lookup and creation
- **Email Domain** (`email/repositories/`):
  - `SyncStateRepository`: Delta token and sync state management

## API Endpoints

### `POST /email/sync`
Enqueues an email sync job. The sync runs asynchronously in the background.

**Headers**: `Authorization: Bearer <clerk_token>`

**Response**:
```json
{
  "success": true,
  "jobId": "job-123",
  "message": "Email sync job enqueued. Use GET /email/sync/:jobId to check status."
}
```

### `GET /email/sync/:jobId`
Gets the status of a sync job.

**Headers**: `Authorization: Bearer <clerk_token>`

**Response**:
```json
{
  "id": "job-123",
  "state": "completed",
  "progress": 100,
  "result": {
    "success": true,
    "threadsSynced": 5,
    "threadIds": ["uuid1", "uuid2", ...],
    "messagesProcessed": 15,
    "messagesDeleted": 2,
    "isIncremental": true
  },
  "attemptsMade": 1,
  "timestamp": 1234567890
}
```

**Job States**: `waiting`, `active`, `completed`, `failed`

### `GET /email/sync`
Gets all sync jobs for the authenticated user.

**Headers**: `Authorization: Bearer <clerk_token>`

**Response**:
```json
{
  "jobs": [
    {
      "id": "job-123",
      "state": "completed",
      "progress": 100,
      "attemptsMade": 1,
      "timestamp": 1234567890
    }
  ]
}
```

### `GET /threads`
Returns a list of all threads for the authenticated user.

**Headers**: `Authorization: Bearer <clerk_token>`

**Response**: Array of `ThreadListItem` objects

### `GET /threads/:id`
Returns detailed information about a specific thread including messages, attachments, and insights.

**Headers**: `Authorization: Bearer <clerk_token>`

**Response**: `ThreadDetail` object

## Data Model

### User
- `id`: UUID
- `clerkUserId`: Unique Clerk user ID
- `createdAt`, `updatedAt`: Timestamps
- **Relations**: `threads` (one-to-many), `syncState` (one-to-one)

### Thread
- `id`: UUID
- `conversationId`: Microsoft Graph conversation ID
- `userId`: Foreign key to User
- `subject`: Email subject (from latest message)
- `lastMessageAt`: Timestamp of most recent message
- `createdAt`, `updatedAt`: Timestamps
- **Relations**: `user` (many-to-one), `messages` (one-to-many), `insights` (one-to-one)
- **Constraints**: Unique `(userId, conversationId)`
- **Indexes**: `userId`, `lastMessageAt`

### Message
- `id`: UUID
- `graphMessageId`: Microsoft Graph message ID
- `threadId`: Foreign key to Thread
- `from`: Sender email address
- `to`: Array of recipient email addresses
- `cc`: Array of CC recipient email addresses
- `subject`: Message subject
- `sentAt`: Timestamp when message was sent
- `bodyText`: Plain text body content (stored as TEXT)
- `createdAt`, `updatedAt`: Timestamps
- **Relations**: `thread` (many-to-one), `attachments` (one-to-many)
- **Constraints**: Unique `(threadId, graphMessageId)`
- **Indexes**: `threadId`

### Attachment
- `id`: UUID
- `messageId`: Foreign key to Message
- `graphAttachmentId`: Microsoft Graph attachment ID
- `filename`: Attachment filename
- `mimeType`: MIME type (e.g., `application/pdf`)
- `size`: File size in bytes
- `createdAt`: Timestamp
- **Relations**: `message` (many-to-one)
- **Constraints**: Unique `(messageId, graphAttachmentId)`
- **Indexes**: `messageId`
- **Note**: Only metadata is stored; attachment content is not downloaded

### ThreadInsight
- `id`: UUID
- `threadId`: Foreign key to Thread (unique, one-to-one)
- `summary`: Concise summary of the thread (2-3 sentences)
- `participants`: Array of participant email addresses or names
- `topics`: Array of main topics discussed
- `urgency`: Enum (`low`, `medium`, `high`) - default: `medium`
- `requiresResponse`: Boolean indicating if a response is needed
- `attachmentCount`: Number of attachments in the thread
- `attachmentTypes`: Array of file extensions or types
- `attachmentMentions`: Array of keywords mentioned about attachments
- `createdAt`, `updatedAt`: Timestamps
- **Relations**: `thread` (one-to-one), `actionItems` (one-to-many)
- **Indexes**: `threadId`, `urgency`

### ActionItem
- `id`: UUID
- `threadInsightId`: Foreign key to ThreadInsight
- `task`: Description of the action item
- `owner`: Email address or name of the person responsible
- `createdAt`, `updatedAt`: Timestamps
- **Relations**: `threadInsight` (many-to-one)
- **Indexes**: `threadInsightId`

### SyncState
- `id`: UUID
- `userId`: Foreign key to User (unique, one-to-one)
- `deltaToken`: Microsoft Graph delta token for incremental sync (nullable, TEXT)
- `lastSyncAt`: Timestamp of last successful sync (nullable)
- `createdAt`, `updatedAt`: Timestamps
- **Relations**: `user` (one-to-one)
- **Indexes**: `userId`
- **Purpose**: Tracks incremental sync state using Microsoft Graph delta queries

## AI Insights Generation

### Prompt Design

The system uses OpenAI's structured output feature with a carefully designed prompt to generate consistent, validated insights.

#### System Message
```
You are an email analysis assistant. Generate structured insights about email threads.
```

#### User Prompt Template
```
Analyze the following email thread and generate structured insights.

Email Thread:
Message 1:
From: sender@example.com
To: recipient@example.com
Subject: Email Subject
Sent: 2024-01-01T12:00:00.000Z
Attachments: document.pdf, image.png
Body: [First 1000 characters of message body]...

---
Message 2:
[...]
---

[If previous insight exists:]
Previous insight (for context, but generate fresh):
{
  "summary": "...",
  "participants": [...],
  ...
}

Generate comprehensive insights following the provided schema.
```

#### Retry Prompt (on failure)
```
The previous attempt failed with error: [error message]

Please try again with the following email thread:

[Original prompt repeated]
```

### Implementation Details

- **Model**: OpenAI GPT-4o-mini (cost-effective with good performance)
- **Response Format**: Structured output using Zod schema validation
- **Temperature**: 0.3 (for consistent, deterministic output)
- **Validation**: Output validated against `ThreadInsightSchema` using Zod
- **Retry Logic**: Single retry with error context if structured output fails
- **Context Handling**: Previous insights included for context when regenerating (e.g., after message deletions)

### Insight Schema (Zod)

```typescript
{
  summary: string;                                    // 2-3 sentence summary
  participants: string[];                             // Email addresses or names
  topics: string[];                                   // Main discussion topics
  actionItems: Array<{                                // Actionable items
    task: string;                                     // Task description
    owner: string;                                    // Responsible person
  }>;
  urgency: "low" | "medium" | "high";                 // Urgency level
  requiresResponse: boolean;                           // Needs response?
  attachmentCount: number;                            // Number of attachments
  attachmentTypes: string[];                           // File types/extensions
  attachmentMentions: string[];                      // Keywords about attachments
}
```

### Generation Flow

1. **Thread Analysis**: All messages in thread are formatted with metadata (from, to, subject, sent date, attachments, body preview)
2. **Context Inclusion**: If regenerating insights (e.g., after deletions), previous insight is included for context
3. **Structured Output**: OpenAI generates JSON matching the schema exactly
4. **Validation**: Response validated against Zod schema
5. **Retry on Failure**: If validation fails, retry with error context
6. **Storage**: Validated insights stored in database with action items as separate records

## Microsoft Graph Integration

### Endpoints Used

1. **Initial Sync - Fetch Messages**:
   ```
   GET /me/mailFolders/inbox/messages?$top=N&$orderby=receivedDateTime desc&$select=id,conversationId,subject,from,toRecipients,ccRecipients,receivedDateTime,body,hasAttachments
   ```

2. **Incremental Sync - Delta Query**:
   ```
   GET /me/mailFolders/inbox/messages/delta?$select=id,conversationId,subject,from,toRecipients,ccRecipients,receivedDateTime,body,hasAttachments
   ```
   Or using delta link from previous sync:
   ```
   GET [deltaLink from previous response]
   ```
   Returns `@odata.deltaLink` for next sync and `@removed` items for deletions.

3. **Fetch Attachments** (per message):
   ```
   GET /me/messages/{id}/attachments?$select=name,contentType,size
   ```

### OAuth Flow

1. User connects Microsoft account via Clerk dashboard
2. Backend retrieves OAuth access token using `clerk.users.getUserOauthAccessToken(userId, 'oauth_microsoft')`
3. Access token is used directly with Microsoft Graph API
4. No token storage in database (handled by Clerk)

### Incremental Sync with Delta Queries

The system uses **Microsoft Graph delta queries** to efficiently sync only new and changed emails, avoiding full re-syncs on every run.

#### How It Works

1. **Initial Sync**: On the first sync, the system calls `/me/mailFolders/inbox/messages/delta` without a delta token
   - Fetches all messages from the inbox
   - Receives a `@odata.deltaLink` in the response
   - Stores this delta link in the `SyncState` table

2. **Incremental Sync**: On subsequent syncs, the system uses the stored delta link
   - Calls the delta link directly (provided by Microsoft Graph)
   - Receives only messages that have been:
     - **Created** (new emails)
     - **Updated** (modified emails)
     - **Deleted** (marked with `@removed` property)
   - Gets a new delta link for the next sync

3. **Delta Token Expiration**: Delta tokens can expire (HTTP 410 Gone)
   - When expired, the system automatically resets the delta token
   - Performs a full sync to get a fresh delta link
   - Logs a warning for monitoring purposes

#### Benefits

- **Efficiency**: Only syncs changes since last sync, not all emails
- **Performance**: Faster sync times, especially for users with large mailboxes
- **Bandwidth**: Reduces API calls and data transfer
- **Real-time Updates**: Can detect deleted messages and handle them appropriately

#### Implementation Details

- Delta tokens are stored per-user in the `SyncState` table
- The system handles pagination automatically (follows `@odata.nextLink` until `@odata.deltaLink` is received)
- Deleted messages are identified by the `@removed` property in the response
- Threads are automatically updated when messages are deleted (insights regenerated if needed)

#### Example Flow

```
Sync 1 (Initial):
  → GET /me/mailFolders/inbox/messages/delta
  → Receives 50 messages + deltaLink: "https://graph.microsoft.com/v1.0/me/mailFolders/inbox/messages/delta?$deltatoken=..."
  → Stores deltaLink in SyncState

Sync 2 (Incremental, 5 min later):
  → GET [stored deltaLink]
  → Receives 3 new messages + 1 deleted message + new deltaLink
  → Updates threads, handles deletion, stores new deltaLink

Sync 3 (Incremental, 5 min later):
  → GET [stored deltaLink]
  → Receives 0 changes + new deltaLink
  → No processing needed, just updates deltaLink
```

### Background Job Queue

Email sync operations run asynchronously using **BullMQ** with Redis:

- **Queue System**: BullMQ for reliable job processing
- **Retry Logic**: 3 attempts with exponential backoff (2s, 4s, 8s)
- **Job Persistence**: Completed jobs kept for 24 hours, failed jobs for 7 days
- **Status Tracking**: Jobs can be queried by ID or user
- **Scalability**: Multiple workers can process jobs in parallel

**Benefits**:
- Non-blocking API responses
- Automatic retries on failures
- Job status tracking
- Better user experience (no timeouts on long syncs)

### Automatic Recurring Sync

The system includes a **scheduled email sync** that automatically enqueues sync jobs for all users on a recurring schedule:

- **Default Schedule**: Every 5 minutes (configurable via `EMAIL_SYNC_CRON` environment variable)
- **Cron Expression**: Uses standard cron syntax (e.g., `0 */5 * * * *` for every 5 minutes)
- **Automatic Processing**: All users in the database are automatically synced
- **Error Handling**: Individual user sync failures don't stop the scheduler
- **Logging**: Comprehensive logging of sync attempts and results

**Configuration**:
- Set `EMAIL_SYNC_CRON` in your `.env` file to customize the schedule
- Examples:
  - `0 */5 * * * *` - Every 5 minutes (default)
  - `0 */15 * * * *` - Every 15 minutes
  - `0 0 * * * *` - Every hour
  - `0 0 */6 * * *` - Every 6 hours

The scheduler runs automatically when the API server starts and continues running in the background.

### Thread Deduplication and Selective AI Insights

The system implements intelligent thread deduplication and only generates AI insights for threads that were actually modified, avoiding unnecessary API calls and costs.

#### Thread Deduplication

Threads are automatically deduplicated using Microsoft Graph's `conversationId`:

- **Unique Constraint**: Database enforces uniqueness on `(userId, conversationId)`
- **Upsert Pattern**: Uses `upsertByConversationId` which:
  - **Creates** a new thread if the conversation doesn't exist
  - **Updates** existing thread metadata (subject, lastMessageAt) if it already exists
- **Result**: Multiple messages from the same email conversation are always grouped into a single thread, regardless of when they arrive

#### Selective AI Insights Generation

AI insights are only generated for threads that were **actually modified**, not for every thread in every sync:

1. **New/Updated Messages**: When messages are added or updated:
   - Thread is synced with new messages
   - `generateThreadInsights()` is called once per modified thread
   - Insights are generated or updated with the latest message context

2. **Deleted Messages**: When messages are deleted:
   - System tracks which threads were affected by deletions
   - Only threads that still have remaining messages are processed
   - `updateThreadAfterDeletions()` regenerates insights for affected threads

3. **Avoiding Duplicate Calls**: The system prevents calling the AI agent twice for the same thread:
   - Tracks threads that need insights in `affectedThreadIds` set
   - If a thread is synced with new messages AND had deletions, it's removed from `affectedThreadIds` after syncing
   - This ensures `generateThreadInsights()` is called exactly once per modified thread

#### Example Scenario

```
Sync Cycle:
  - 3 new messages in Thread A (conversationId: "conv-123")
  - 2 messages deleted from Thread B (conversationId: "conv-456")
  - 1 new message in Thread B (conversationId: "conv-456")

Processing:
  1. Thread A: Sync messages → Generate insights (1 AI call)
  2. Thread B: Sync new message → Generate insights (1 AI call)
  3. Thread B: Remove from affectedThreadIds (already processed)
  4. Thread B: Skip deletion handling (already synced)

Result: Only 2 AI calls instead of 3 (avoided duplicate for Thread B)
```

#### Benefits

- **Cost Efficiency**: Reduces OpenAI API calls by only processing modified threads
- **Performance**: Faster sync times by skipping unchanged threads
- **Data Consistency**: Ensures insights always reflect the current state of the thread
- **Smart Deduplication**: Handles edge cases where the same thread appears in both new messages and deletions

### Rate Limiting

- Sequential fetching for attachments (simple approach)
- No explicit rate limiting implemented (suitable for small syncs)

## Approach and Trade-offs

### Architectural Approach

1. **Repository Pattern**: Lightweight repository layer for data access, organized by domain (DDD principles)
2. **Incremental Sync**: Uses Microsoft Graph delta queries for efficient email synchronization
3. **Background Processing**: BullMQ queue system for async email sync operations
4. **Structured AI Output**: OpenAI structured output with Zod validation for type-safe insights
5. **Domain-Driven Design**: Code organized by business domains (threads, users, email) rather than technical layers

### Trade-offs

1. **Minimal UI**: Basic styling with Tailwind, no advanced components or animations
2. **Sequential Processing**: Attachments fetched sequentially (not parallel) for simplicity and rate limit compliance
3. **No Pagination**: Threads list shows all threads (suitable for small datasets, may need pagination at scale)
4. **Single Retry**: AI insights retry only once on validation failure (could implement exponential backoff)
5. **Plain Text Only**: HTML emails are stripped to plain text (best-effort, may lose formatting)
6. **No Attachment Content**: Only metadata stored (filename, type, size) - content not downloaded
7. **Fixed Model**: Uses GPT-4o-mini (cost-effective but less capable than GPT-4 Turbo)
8. **Synchronous Insights**: Insights generated synchronously during sync (could be async for better UX)
9. **No Caching**: Every request hits the database (could add Redis caching for frequently accessed threads)
10. **Single Worker**: Queue processor runs in same process (could scale horizontally with multiple workers)

### Assumptions

1. **User Setup**: Users have connected Microsoft account via Clerk before syncing
2. **Email Volume**: Email sync limit (15-20) is sufficient for MVP demonstration
3. **Infrastructure**: PostgreSQL and Redis available locally via Docker
4. **API Keys**: OpenAI API key is valid and has sufficient credits
5. **OAuth Scopes**: Microsoft Graph API access granted via OAuth scopes (`Mail.Read`, `User.Read`)
6. **Single Tenant**: Application designed for single-user focus (no multi-tenant considerations)
7. **Network Reliability**: Assumes stable network connection for API calls
8. **Token Management**: Clerk handles OAuth token refresh automatically

## Known Limitations

1. **No Attachment Content**: Only metadata is stored (filename, type, size)
2. **No Real-time Updates**: Manual sync required to get new emails
3. **Limited Error Recovery**: Basic error handling, no retry queues
4. **No Caching**: Every request hits the database
5. **Single User Focus**: No multi-tenant considerations
6. **HTML Email Handling**: Basic tag stripping, may lose formatting
7. **No Email Search**: Only thread listing and detail views
8. **Fixed Sync Limit**: Configurable via env but not per-user

## Development

### Project Structure

```
alvorada/
├── apps/
│   ├── api/              # NestJS backend
│   │   ├── prisma/       # Prisma schema
│   │   └── src/
│   │       ├── auth/     # Clerk authentication
│   │       ├── email/    # Email sync domain
│   │       │   └── repositories/  # Sync state repository
│   │       ├── threads/  # Threads domain
│   │       │   └── repositories/  # Thread, message, attachment, insight repositories
│   │       ├── users/    # Users domain
│   │       │   └── repositories/  # User repository
│   │       ├── graph/    # Microsoft Graph service
│   │       └── insights/  # AI insights service
│   └── web/              # Next.js frontend
│       └── src/
│           ├── app/      # App Router pages
│           └── components/
├── packages/
│   └── shared/           # Shared types and validators
└── docker-compose.yml
```

### Available Scripts

- `pnpm dev`: Start both apps in development mode
- `pnpm build`: Build all packages
- `pnpm db:generate`: Generate Prisma client
- `pnpm db:migrate`: Run database migrations
- `pnpm db:studio`: Open Prisma Studio

### Database Migrations

After schema changes:
```bash
pnpm db:generate
pnpm db:migrate
```

## Troubleshooting

### "Microsoft account not connected" error
- Ensure user has connected Microsoft account in Clerk dashboard
- Verify OAuth scopes include `Mail.Read` and `User.Read`

### Database connection errors
- Ensure Docker container is running: `docker-compose ps`
- Check `DATABASE_URL` in `apps/api/.env`

### OpenAI API errors
- Verify `OPENAI_API_KEY` is set correctly
- Check API key has sufficient credits
- Review rate limits if hitting errors

### CORS errors
- Ensure `FRONTEND_URL` in API matches frontend URL
- Check CORS configuration in `apps/api/src/main.ts`
