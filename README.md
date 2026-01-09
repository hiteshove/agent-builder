# AI Builder

A modern Next.js 15 application for building and managing AI agents with a focus on clean architecture, type safety, and developer experience.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env.local
# Edit .env.local with your configuration

# Start development server (with SCSS type generation)
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

Visit `http://localhost:3000` to see the application.

## 📋 Prerequisites

- Node.js 18.x or higher
- npm 9.x or higher

## 🏗️ Architecture

### Tech Stack

- **Framework**: Next.js 15.5.2 with App Router
- **Language**: TypeScript 5.x
- **UI Library**: React 19.1.0
- **State Management**: Redux Toolkit
- **Styling**: SCSS Modules + Tailwind CSS
- **Authentication**: NextAuth.js (Azure AD, Credentials)
- **HTTP Client**: Axios with request caching and deduplication
- **Code Generation**: Plop.js

### Project Structure

```
ai-builder/
├── src/
│   ├── app/                    # Next.js pages and layouts
│   │   ├── auth/              # Authentication pages
│   │   ├── workspace/         # Workspace pages
│   │   └── api/               # API routes
│   ├── components/            # Reusable UI components
│   │   ├── ui/               # UI components (Button, Header, etc.)
│   │   └── settings/         # Settings components
│   ├── hooks/                # Custom React hooks
│   ├── lib/                  # Utilities and API client
│   │   ├── api/             # API module (split into separate files)
│   │   ├── api-client.ts    # Main API service
│   │   ├── api-request.ts   # HTTP methods (get, post, put, del)
│   │   ├── api-cache.ts     # Request caching and deduplication
│   │   ├── axios-instance.ts # Axios configuration
│   │   ├── cookie-utils.ts  # Cookie management
│   │   └── auth.ts          # NextAuth configuration
│   ├── store/               # Redux store and slices
│   ├── styles/              # Global styles and SCSS variables
│   └── types/               # TypeScript type definitions
├── templates/               # Plop.js code generation templates
└── public/                  # Static assets
```

## 🔐 Authentication

The application supports multiple authentication providers:

- **Azure AD** - Enterprise SSO (actively used in `/auth/sso-login`)
- **Credentials** - Email/password authentication (used in `/auth/login`)

> **Note**: Google and GitHub OAuth providers are configured in `src/lib/auth.ts` but not currently integrated in the UI. Azure AD is the primary SSO provider.

### Authentication Flow

1. Users authenticate via `/auth/login` or `/auth/sso-login`
2. Auth token stored in `auth_token` cookie (7-day expiry)
3. Protected routes require authentication via middleware
4. Redux stores user and workspace data (ephemeral, rebuilt per session)

## 🌐 API Module

The API module is split into focused files for maintainability:

### Files

- **`api-client.ts`** - Main API service with endpoint methods
- **`api-request.ts`** - HTTP methods (`get`, `post`, `put`, `del`)
- **`api-cache.ts`** - Request caching (5s TTL) and deduplication
- **`axios-instance.ts`** - Axios instance with interceptors
- **`cookie-utils.ts`** - Cookie management utilities
- **`types/api.ts`** - Type definitions (all using `type` aliases, not interfaces)

### Usage Example

```typescript
import { api } from '@/lib/api-client';

// Login
const response = await api.login({ email, password });

// Get workspaces
const workspaces = await api.getWorkspaces();

// Create workspace
const newWorkspace = await api.createWorkspace({ name, description });
```

### REST-Style Methods

All API calls use clean REST methods:

```typescript
// GET request
await get<T>('/endpoint');

// POST request
await post<T>('/endpoint', data);

// PUT request
await put<T>('/endpoint', data);

// DELETE request
await del<T>('/endpoint');
```

### Caching

- **TTL**: 5 seconds for successful responses
- **Deduplication**: Prevents duplicate concurrent requests
- **Clear cache**: Automatically cleared on logout

## 🎨 Styling

### SCSS Modules

All components use SCSS modules with auto-generated TypeScript definitions:

```tsx
import styles from './Component.module.scss';

<div className={styles.container} />
```

### Tailwind CSS

Utility classes available alongside SCSS:

```tsx
import { cn } from '@/lib/utils';

<div className={cn(styles.button, 'mt-4', className)} />
```

### Design Tokens

Use CSS variables from `src/styles/variables.scss`:

```scss
.element {
  color: var(--color-primary);
  background: var(--color-background);
}
```

## 🛠️ Development

### Code Generation

Generate consistent components, pages, and slices using Plop.js:

```bash
# Generate a new component
npm run generate:component

# Generate a new page
npm run generate:page

# Generate a Redux slice
npm run generate:slice
```

### SCSS Type Generation

SCSS types are auto-generated in development mode:

```bash
# Development (with watch mode)
npm run dev

# Generate types manually
npm run scss:types

# Generate types for production
npm run scss:types:build
```

### Linting & Type Checking

```bash
# Run ESLint
npm run lint

# Type check TypeScript
npx tsc --noEmit

# Build check (includes type checking)
npm run build
```

## 🔧 Configuration

### Environment Variables

Create `.env.local` with the following variables:

```env
# API Configuration
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000

# NextAuth
NEXTAUTH_SECRET=your-secret-here
NEXTAUTH_URL=http://localhost:3000

# Azure AD (Optional - for SSO)
AZURE_AD_CLIENT_ID=your-client-id
AZURE_AD_CLIENT_SECRET=your-client-secret
AZURE_AD_TENANT_ID=your-tenant-id
```

> **Note**: Google and GitHub OAuth credentials (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_ID`, `GITHUB_SECRET`) can be configured in `src/lib/auth.ts` but are not currently integrated in the authentication UI.

### Path Aliases

- `@/*` → `src/*`
- `~/*` → `public/*`

## 📦 Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server + SCSS type generation |
| `npm run build` | Build for production |
| `npm run build:prod` | Build with env validation |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run scss:types` | Generate SCSS types (watch mode) |
| `npm run scss:types:build` | Generate SCSS types (one-time) |
| `npm run generate:component` | Generate new component |
| `npm run generate:page` | Generate new page |
| `npm run generate:slice` | Generate Redux slice |

## 🔑 Key Features

- **Type-Safe API** - All API responses typed with TypeScript
- **Request Caching** - 5-second cache with automatic deduplication
- **Protected Routes** - Middleware-based authentication
- **Multi-Workspace** - Support for multiple workspaces per user
- **SSO Support** - Azure AD, Google, GitHub OAuth
- **Auto-Generated Types** - SCSS modules with TypeScript definitions
- **Code Generation** - Plop.js templates for consistency
- **Clean Architecture** - Separation of concerns (API, state, UI)

## 🐛 Common Issues

### SCSS Type Errors

**Solution**: Run `npm run dev` or `npm run scss:types` to generate missing `.d.ts` files.

### Hydration Errors

**Solution**: Workspace layout tracks `isHydrated` state to prevent SSR mismatches.

### 401 Unauthorized

**Solution**: Token may be expired. Check `isTokenValid()` before API calls.

### Middleware Redirect Loop

**Solution**: Middleware skips requests with `_rsc` query param (RSC requests).

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is private and proprietary.

## 📞 Support

For issues or questions, please open a GitHub issue or contact the development team.

---

**Built with ❤️ using Next.js, TypeScript, and modern web technologies.**
