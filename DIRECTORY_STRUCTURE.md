# Directory Structure

```
alvorada/
├── apps/
│   ├── api/                          # NestJS Backend
│   │   ├── prisma/
│   │   │   └── schema.prisma        # Prisma database schema
│   │   ├── src/
│   │   │   ├── auth/                # Clerk authentication
│   │   │   │   ├── auth.guard.ts
│   │   │   │   ├── auth.module.ts
│   │   │   │   └── auth.service.ts
│   │   │   ├── email/               # Email sync endpoint
│   │   │   │   ├── email.controller.ts
│   │   │   │   ├── email.module.ts
│   │   │   │   └── email.service.ts
│   │   │   ├── threads/             # Thread endpoints
│   │   │   │   ├── threads.controller.ts
│   │   │   │   ├── threads.module.ts
│   │   │   │   └── threads.service.ts
│   │   │   ├── graph/               # Microsoft Graph service
│   │   │   │   └── graph.service.ts
│   │   │   ├── insights/            # AI insights service
│   │   │   │   └── insights.service.ts
│   │   │   ├── prisma/              # Prisma module
│   │   │   │   ├── prisma.module.ts
│   │   │   │   └── prisma.service.ts
│   │   │   ├── app.module.ts
│   │   │   └── main.ts
│   │   ├── nest-cli.json
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── web/                          # Next.js Frontend
│       ├── src/
│       │   ├── app/                 # App Router pages
│       │   │   ├── threads/
│       │   │   │   ├── [id]/
│       │   │   │   │   └── page.tsx # Thread detail page
│       │   │   │   └── page.tsx     # Threads list page
│       │   │   ├── globals.css
│       │   │   ├── layout.tsx
│       │   │   └── page.tsx         # Home page
│       │   ├── components/
│       │   │   ├── SyncButton.tsx
│       │   │   ├── ThreadDetail.tsx
│       │   │   └── ThreadsList.tsx
│       │   └── middleware.ts        # Clerk middleware
│       ├── next.config.js
│       ├── package.json
│       ├── postcss.config.js
│       ├── tailwind.config.js
│       └── tsconfig.json
│
├── packages/
│   └── shared/                       # Shared types and validators
│       ├── src/
│       │   ├── index.ts
│       │   ├── types.ts
│       │   └── validators.ts
│       ├── package.json
│       └── tsconfig.json
│
├── docker-compose.yml                # PostgreSQL setup
├── package.json                      # Root workspace config
├── pnpm-workspace.yaml               # pnpm workspace config
├── tsconfig.base.json                # Base TypeScript config
└── README.md                         # Main documentation
```
