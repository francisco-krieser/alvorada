# Quick Start Guide

## 1. Prerequisites Check

```bash
node --version  # Should be 18+
pnpm --version  # Should be 8+
docker --version
docker-compose --version
```

## 2. Clone and Install

```bash
cd alvorada
pnpm install
```

## 3. Set Up Clerk

1. Go to [clerk.com](https://clerk.com) and create an account
2. Create a new application
3. Enable Microsoft OAuth:
   - Go to **User & Authentication** → **Social Connections**
   - Enable **Microsoft**
   - Add scopes: `Mail.Read`, `User.Read`
4. Copy your keys:
   - Publishable Key (starts with `pk_test_`)
   - Secret Key (starts with `sk_test_`)

## 4. Set Up Environment Variables

**Create `apps/api/.env`:**
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/alvorada?schema=public
CLERK_SECRET_KEY=sk_test_YOUR_KEY_HERE
OPENAI_API_KEY=sk-YOUR_KEY_HERE
EMAIL_SYNC_LIMIT=15
PORT=3001
FRONTEND_URL=http://localhost:3000
```

**Create `apps/web/.env.local`:**
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_YOUR_KEY_HERE
CLERK_SECRET_KEY=sk_test_YOUR_KEY_HERE
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

## 5. Start Database

```bash
docker-compose up -d
```

Wait a few seconds for PostgreSQL to be ready.

## 6. Set Up Database

```bash
pnpm db:generate
pnpm db:migrate
```

## 7. Run the Application

```bash
pnpm dev
```

This starts:
- Frontend: http://localhost:3000
- Backend: http://localhost:3001

## 8. First Use

1. Open http://localhost:3000
2. Sign up or sign in with Clerk
3. **Important**: Connect your Microsoft account:
   - Go to your Clerk dashboard (or use Clerk's user profile component)
   - Connect Microsoft account with Mail.Read and User.Read scopes
4. Return to the app and click "Sync Emails"
5. Navigate to `/threads` to see your synced email threads

## Troubleshooting

### Database Connection Error
```bash
docker-compose ps  # Check if postgres is running
docker-compose logs postgres  # Check logs
```

### Clerk Authentication Issues
- Verify your Clerk keys are correct
- Check that Microsoft OAuth is enabled in Clerk dashboard
- Ensure scopes `Mail.Read` and `User.Read` are configured

### Microsoft Graph Errors
- Verify user has connected Microsoft account in Clerk
- Check OAuth scopes include `Mail.Read`
- Ensure user has emails in their Outlook mailbox

### OpenAI API Errors
- Verify `OPENAI_API_KEY` is set correctly
- Check API key has sufficient credits
- Review OpenAI dashboard for rate limits

## Next Steps

- Read the full [README.md](./README.md) for detailed documentation
- Check [DIRECTORY_STRUCTURE.md](./DIRECTORY_STRUCTURE.md) for code organization
- Explore the codebase starting with `apps/web/src/app/page.tsx` and `apps/api/src/main.ts`
