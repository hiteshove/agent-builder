# Agent Builder - Backend API

Backend API for the Agent Builder application, built with NestJS, TypeScript, and PostgreSQL.

## 🚀 Live API

- **Production API**: https://api.agent-builder.olivebranchtech.ai
- **Local Development**: http://localhost:8000 (or PORT from .env)

## 🏗️ Tech Stack

- **Framework**: NestJS 11.x
- **Language**: TypeScript 5.7+
- **Database**: PostgreSQL 15 with Prisma ORM 6.15+
- **Authentication**: JWT, Passport.js, Azure AD (Microsoft OAuth)
- **Validation**: class-validator, class-transformer
- **File Upload**: Multer

## 📁 Project Structure

```
nest-app/
├── src/
│   ├── agent/              # Agent management module
│   │   ├── dto/           # Data Transfer Objects
│   │   ├── agent.controller.ts
│   │   ├── agent.service.ts
│   │   └── agent.module.ts
│   ├── auth/              # Authentication & authorization
│   │   ├── decorators/    # Custom decorators (e.g., @CurrentUser)
│   │   ├── dto/           # Auth DTOs
│   │   ├── guards/        # JWT and Auth guards
│   │   ├── strategies/    # Passport strategies (JWT, Local)
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── oauth.service.ts
│   │   └── auth.module.ts
│   ├── knowledge-base/    # Knowledge base file management
│   │   ├── dto/
│   │   ├── interceptors/  # File upload interceptors
│   │   ├── knowledge-base.controller.ts
│   │   ├── knowledge-base.service.ts
│   │   └── knowledge-base.module.ts
│   ├── user/              # User management
│   │   ├── dto/
│   │   ├── user.controller.ts
│   │   ├── user.service.ts
│   │   └── user.module.ts
│   ├── workspace/         # Workspace & team management
│   │   ├── dto/
│   │   ├── workspace.controller.ts
│   │   ├── workspace.service.ts
│   │   └── workspace.module.ts
│   ├── prisma/            # Prisma ORM module
│   │   ├── prisma.service.ts
│   │   └── prisma.module.ts
│   ├── app.module.ts      # Root module
│   ├── app.controller.ts
│   └── main.ts            # Application entry point
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── migrations/        # Database migrations
├── test/                  # E2E tests
└── uploads/               # Uploaded files storage
```

## 🔧 Modules Overview

### 1. **Authentication Module** (`auth/`)
- JWT-based authentication
- Local (email/password) authentication
- Azure AD OAuth integration
- Password hashing with bcrypt
- Token refresh mechanism
- Protected route guards

### 2. **User Module** (`user/`)
- User CRUD operations
- User profile management
- Multi-provider support (LOCAL, GOOGLE, GITHUB, FACEBOOK, MICROSOFT)

### 3. **Workspace Module** (`workspace/`)
- Workspace creation and management
- Multi-user workspace support
- Role-based access control (owner, admin, member)
- Member management (add, remove, update roles)

### 4. **Agent Module** (`agent/`)
- AI agent creation and management
- Agent execution
- Execution history tracking
- MVP simple fields (processPrompt, triggerType, actionType)
- Workflow configuration support

### 5. **Knowledge Base Module** (`knowledge-base/`)
- File upload (single and multiple)
- File management (list, get, delete)
- Supported file types: PDF, DOC, DOCX, TXT, images, audio, video
- Workspace-scoped file storage

### 6. **Prisma Module** (`prisma/`)
- Database connection management
- Prisma client initialization
- Database schema management

## 📡 API Endpoints

### Authentication (`/auth`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/auth/register` | Register new user (email/password) | No |
| POST | `/auth/login` | Login with email/password | No |
| GET | `/auth/profile` | Get current user profile | Yes |
| GET | `/auth/me` | Get current user details | Yes |
| GET | `/auth/oauth/azure-ad-url` | Get Azure AD login URL | No |
| POST | `/auth/oauth/verify` | Verify OAuth authorization code | No |
| POST | `/auth/oauth/refresh` | Refresh access token | No |

### Users (`/users`)

All endpoints require authentication.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/users` | Create new user |
| GET | `/users` | Get all users |
| GET | `/users/me` | Get current user |
| GET | `/users/:id` | Get user by ID |
| PATCH | `/users/:id` | Update user |
| DELETE | `/users/:id` | Delete user |

### Workspaces (`/workspaces`)

All endpoints require authentication.

| Method | Endpoint | Description | Permissions |
|--------|----------|-------------|-------------|
| POST | `/workspaces` | Create workspace | - |
| GET | `/workspaces` | Get user's workspaces | - |
| GET | `/workspaces/:id` | Get workspace details | Member |
| PATCH | `/workspaces/:id` | Update workspace | Admin/Owner |
| DELETE | `/workspaces/:id` | Delete workspace | Owner only |
| POST | `/workspaces/:id/members` | Add member | Admin/Owner |
| GET | `/workspaces/:id/members` | Get workspace members | Member |
| PATCH | `/workspaces/:id/members/:userId` | Update member role | Admin/Owner |
| DELETE | `/workspaces/:id/members/:userId` | Remove member | Admin/Owner |

### Agents (`/agents`)

All endpoints require authentication.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/agents` | Create new agent |
| GET | `/agents` | Get all agents (with filters) |
| GET | `/agents/workspace/:workspaceId` | Get agents by workspace |
| GET | `/agents/:id` | Get agent by ID |
| PATCH | `/agents/:id` | Update agent |
| DELETE | `/agents/:id` | Delete agent |
| POST | `/agents/:id/execute` | Execute agent |
| GET | `/agents/:id/executions` | Get execution history |

### Knowledge Base (`/knowledge-base`)

All endpoints require authentication.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/knowledge-base/upload/:workspaceId` | Upload file(s) (max 5 at once) |
| DELETE | `/knowledge-base/file/:fileId` | Delete file |
| GET | `/knowledge-base/files/:workspaceId` | Get all files in workspace |
| GET | `/knowledge-base/file/:fileId` | Get file details |
| GET | `/knowledge-base/count/:workspaceId` | Get file count |

## 🗄️ Database Schema

### Core Models

- **User**: User accounts with multi-provider support
- **Workspace**: Team workspaces
- **UserWorkspace**: Many-to-many relationship with roles
- **Agent**: AI agents with MVP and workflow configurations
- **KnowledgeBaseFile**: Files uploaded to workspaces
- **WorkflowNode**: Workflow node definitions
- **WorkflowConnection**: Connections between workflow nodes
- **AgentConnector**: External service connectors
- **WorkflowExecution**: Agent execution history

See `prisma/schema.prisma` for complete schema definition.

## ⚙️ Environment Variables

Create a `.env` file in the root directory:

```bash
# Database Configuration
DATABASE_URL="postgresql://postgres:password@localhost:5432/agent_builder?schema=public"

# Server Configuration
PORT=8000
NODE_ENV="development"
FRONTEND_URL="http://localhost:3000"

# JWT Configuration
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"

# Azure AD Configuration (for OAuth)
AZURE_AD_TENANT_ID="your-tenant-id"
AZURE_AD_CLIENT_ID="your-client-id"
AZURE_AD_CLIENT_SECRET="your-client-secret"
AZURE_AD_REDIRECT_URI="http://localhost:3000/api/auth/azure-ad/custom-callback"

# File Upload Configuration
UPLOAD_PATH="./uploads"
MAX_FILE_SIZE=10485760  # 10MB in bytes
ALLOWED_FILE_TYPES="pdf,doc,docx,txt,jpg,jpeg,png,gif,mp4,mp3,wav"
```

### Environment Variables Details

- **DATABASE_URL**: PostgreSQL connection string
- **PORT**: Server port (default: 3000, production: 8000)
- **NODE_ENV**: Environment mode (development/production)
- **FRONTEND_URL**: Frontend URL for CORS configuration
- **JWT_SECRET**: Secret key for JWT token signing (use strong random string in production)
- **AZURE_AD_TENANT_ID**: Azure AD tenant identifier
- **AZURE_AD_CLIENT_ID**: Azure AD application client ID
- **AZURE_AD_CLIENT_SECRET**: Azure AD application client secret
- **AZURE_AD_REDIRECT_URI**: OAuth redirect URI (must match Azure AD app registration)
- **UPLOAD_PATH**: Directory for storing uploaded files
- **MAX_FILE_SIZE**: Maximum file size in bytes (default: 10MB)
- **ALLOWED_FILE_TYPES**: Comma-separated list of allowed file extensions

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 15+
- Docker & Docker Compose (for containerized setup)

### Installation

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Set up database (using Prisma)
npx prisma generate
npx prisma migrate dev
```

### Database Setup

```bash
# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate dev

# Open Prisma Studio (optional - GUI for database)
npx prisma studio
```

## 💻 Development

### Run Development Server

```bash
# Watch mode (recommended for development)
npm run start:dev

# Standard mode
npm run start

# Debug mode
npm run start:debug
```

The server will start on `http://localhost:8000` (or the PORT specified in `.env`).

### Code Quality

```bash
# Format code
npm run format

# Lint code
npm run lint
```

## 🔐 Authentication

### JWT Authentication

All protected endpoints require a JWT token in the `Authorization` header:

```
Authorization: Bearer <your-jwt-token>
```

### Authentication Flow

1. **Local Authentication**: Register/Login with email and password
2. **Azure AD OAuth**: 
   - Get Azure AD login URL: `GET /auth/oauth/azure-ad-url`
   - Redirect user to the login URL
   - Receive authorization code in callback
   - Verify code: `POST /auth/oauth/verify`
   - Refresh tokens: `POST /auth/oauth/refresh`

### Example: Login and Use Token

```bash
# 1. Login
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'

# Response includes access_token
# {
#   "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
#   "user": {...}
# }

# 2. Use token for protected endpoints
curl -X GET http://localhost:8000/auth/profile \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

## 📤 File Upload

### Configuration

Files are uploaded to the directory specified by `UPLOAD_PATH` environment variable (default: `./uploads`).

### Supported File Types

- Documents: PDF, DOC, DOCX, TXT
- Images: JPG, JPEG, PNG, GIF
- Audio: MP3, WAV
- Video: MP4

### Upload Limits

- **Max file size**: 10MB (configurable via `MAX_FILE_SIZE`)
- **Max files per request**: 5 files
- **Storage**: Files stored in `UPLOAD_PATH` directory

### Example: Upload File

```bash
curl -X POST http://localhost:8000/knowledge-base/upload/{workspaceId} \
  -H "Authorization: Bearer <token>" \
  -F "files=@/path/to/file.pdf"
```

## 🧪 Testing

```bash
# Unit tests
npm run test

# Watch mode
npm run test:watch

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## 🏭 Production

### Build

```bash
# Build for production
npm run build

# Start production server
npm run start:prod
```

### Production Considerations

1. **Environment Variables**: Ensure all production environment variables are set
2. **Database**: Use production PostgreSQL instance with proper connection pooling
3. **JWT Secret**: Use a strong, randomly generated secret
4. **File Storage**: Consider using cloud storage (S3, Azure Blob) instead of local filesystem
5. **CORS**: Update `FRONTEND_URL` to production frontend URL
6. **SSL/TLS**: Use reverse proxy (nginx, traefik) with SSL certificates

### Docker Deployment

See root `docker-compose.yml` for containerized deployment configuration.

## 📚 API Usage Examples

### Create Workspace

```bash
curl -X POST http://localhost:8000/workspaces \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Workspace",
    "description": "Description here"
  }'
```

### Create Agent

```bash
curl -X POST http://localhost:8000/agents \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Customer Support Agent",
    "description": "Handles customer inquiries",
    "workspaceId": "workspace-uuid",
    "processPrompt": "You are a helpful customer support agent...",
    "triggerType": "MANUAL",
    "actionType": "RESPONSE",
    "aiModel": "gpt-4"
  }'
```

### Execute Agent

```bash
curl -X POST http://localhost:8000/agents/{agentId}/execute \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "input": "What are your business hours?"
  }'
```

### Add Workspace Member

```bash
curl -X POST http://localhost:8000/workspaces/{workspaceId}/members \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "member@example.com",
    "role": "member"
  }'
```

## 🔧 Troubleshooting

### Common Issues

**Port already in use**
```bash
# Change PORT in .env or kill process using the port
lsof -ti:8000 | xargs kill -9
```

**Database connection errors**
- Verify `DATABASE_URL` is correct
- Ensure PostgreSQL is running
- Check database credentials

**JWT token expired**
- Tokens expire after 24 hours by default
- Use refresh token endpoint or re-login

**File upload fails**
- Check `UPLOAD_PATH` directory exists and is writable
- Verify file size is within `MAX_FILE_SIZE` limit
- Ensure file type is in `ALLOWED_FILE_TYPES`

**CORS errors**
- Update `FRONTEND_URL` in `.env` to match frontend URL
- Restart server after changing environment variables

### Database Migration Issues

```bash
# Reset database (WARNING: Deletes all data)
npx prisma migrate reset

# View migration status
npx prisma migrate status

# Create new migration
npx prisma migrate dev --name migration_name
```

## 📖 Additional Resources

- [NestJS Documentation](https://docs.nestjs.com)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Passport.js Documentation](http://www.passportjs.org)
- [Azure AD App Registration](https://docs.microsoft.com/en-us/azure/active-directory/develop/quickstart-register-app)

## 📝 License

This project is part of the Agent Builder application.
