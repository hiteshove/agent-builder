# Agent Builder API Routes

Complete list of all API endpoints for the NestJS application.

**Base URL**: `http://localhost:3000` (default, configurable via `PORT` env variable)

## Authentication

All authentication endpoints are under `/auth` prefix.

| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/auth/register` | No | Register new user (email/password) |
| POST | `/auth/login` | No | Login with email/password |
| GET | `/auth/profile` | Yes | Get current user profile |
| GET | `/auth/me` | Yes | Get current user details |
| GET | `/auth/oauth/azure-ad-url` | No | Get Azure AD login URL |
| POST | `/auth/oauth/verify` | No | Verify OAuth authorization code |
| POST | `/auth/oauth/refresh` | No | Refresh access token |
| POST | `/auth/invite/set-password` | No | Set password from invite/reset link token |

### Request Examples

**Register:**
```json
POST /auth/register
{
  "email": "user@example.com",
  "name": "John Doe",
  "password": "StrongPass123!",
  "provider": "LOCAL"
}
```

**Login:**
```json
POST /auth/login
{
  "email": "user@example.com",
  "password": "StrongPass123!"
}
```

**Verify OAuth:**
```json
POST /auth/oauth/verify
{
  "code": "oauth_authorization_code_here"
}
```

**Refresh Token:**
```json
POST /auth/oauth/refresh
{
  "refresh_token": "your_refresh_token_here"
}
```

---

## Users

All user endpoints are under `/users` prefix and require authentication.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/users` | Create new user |
| GET | `/users` | Get all users |
| GET | `/users/me` | Get current user |
| GET | `/users/:id` | Get user by ID |
| PATCH | `/users/:id` | Update user |
| DELETE | `/users/:id` | Delete user |
| PATCH | `/admin/users/:id/activate` | Activate user account (Super Admin) |
| PATCH | `/admin/users/:id/deactivate` | Deactivate user account (Super Admin) |

### Request Examples

**Create User:**
```json
POST /users
Authorization: Bearer <token>
{
  "email": "newuser@example.com",
  "name": "New User",
  "password": "StrongPass123!"
}
```

**Update User:**
```json
PATCH /users/:id
Authorization: Bearer <token>
{
  "name": "Updated Name",
  "email": "updated@example.com"
}
```

---

## Workspaces

All workspace endpoints are under `/workspaces` prefix and require authentication.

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

### Request Examples

**Create Workspace:**
```json
POST /workspaces
Authorization: Bearer <token>
{
  "name": "My Workspace",
  "description": "Workspace description"
}
```

**Update Workspace:**
```json
PATCH /workspaces/:id
Authorization: Bearer <token>
{
  "name": "Updated Workspace Name",
  "description": "Updated description"
}
```

**Add Member:**
```json
POST /workspaces/:id/members
Authorization: Bearer <token>
{
  "userId": "user-id-to-add",
  "role": "MEMBER"
}
```

**Update Member Role:**
```json
PATCH /workspaces/:id/members/:userId
Authorization: Bearer <token>
{
  "role": "ADMIN"
}
```

---

## Companies

All company endpoints are under `/companies` prefix and require authentication.

| Method | Endpoint | Description | Permissions |
|--------|----------|-------------|-------------|
| POST | `/companies` | Create a new company | Super Admin |
| GET | `/companies` | Get all companies | Super Admin |
| GET | `/companies/:id` | Get company details (with workspaces) | Super Admin |
| POST | `/companies/:id/owners` | Invite or assign a company owner by email | Super Admin |
| GET | `/companies/:id/members` | List members of a specific company | Super Admin |
| GET | `/companies/members` | List members of current owner/admin's company | Owner/Admin |
| POST | `/companies/members/invite` | Invite member to current owner's company | Owner/Admin |
| PATCH | `/companies/members/:userId` | Update member in current owner's company | Owner/Admin |
| DELETE | `/companies/members/:userId/permissions/:permission` | Remove member permission override in current owner's company | Owner/Admin |


## Agents

All agent endpoints are under `/agents` prefix and require authentication.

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

### Query Parameters

**GET /agents** supports:
- `workspaceId` (UUID, optional): Filter by workspace
- `isActive` (boolean, optional): Filter by active status

**GET /agents/:id/executions** supports:
- `status` (string, optional): Filter by execution status
- `agentId` (UUID, optional): Filter by agent ID

### Request Examples

**Create Agent:**
```json
POST /agents
Authorization: Bearer <token>
{
  "name": "My Agent",
  "description": "Agent description",
  "workspaceId": "workspace-id-here",
  "prompt": "You are a helpful assistant that answers questions about the knowledge base."
}
```

**Update Agent:**
```json
PATCH /agents/:id
Authorization: Bearer <token>
{
  "name": "Updated Agent Name",
  "description": "Updated description",
  "prompt": "Updated prompt",
  "isActive": true
}
```

**Execute Agent:**
```json
POST /agents/:id/execute
Authorization: Bearer <token>
{
  "input": "What is the main topic of the knowledge base?"
}
```

**Get Agents with Filters:**
```
GET /agents?workspaceId=workspace-id&isActive=true
Authorization: Bearer <token>
```

---

## Knowledge Base

All knowledge base endpoints are under `/knowledge-base` prefix and require authentication.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/knowledge-base/upload/:workspaceId` | Upload file(s) (max 5 at once) |
| DELETE | `/knowledge-base/file/:fileId` | Delete file |
| GET | `/knowledge-base/files/:workspaceId` | Get files by workspace |
| GET | `/knowledge-base/file/:fileId` | Get file by ID |
| GET | `/knowledge-base/count/:workspaceId` | Get file count for workspace |
| POST | `/knowledge-base/folder/:workspaceId` | Create folder in workspace (optionally under parent) |
| PATCH | `/knowledge-base/item/:fileId` | Rename/move a knowledge base file or folder |

### Request Examples

**Upload Files:**
```
POST /knowledge-base/upload/:workspaceId
Authorization: Bearer <token>
Content-Type: multipart/form-data

Form Data:
- files: [file1, file2, ...] (max 5 files)
```

**Note:** Use `multipart/form-data` with key `files` for file uploads. Can upload 1-5 files at once.

---

## App

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Health check / Hello endpoint |

---

## Authentication

Most endpoints require JWT authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

To get a token:
1. Register a new user: `POST /auth/register`
2. Login: `POST /auth/login`
3. Use the returned `access_token` in subsequent requests

---

## Notes

- All endpoints use JSON format except file uploads (multipart/form-data)
- The base URL defaults to `http://localhost:3000` but can be configured via `PORT` environment variable
- All protected endpoints require a valid JWT token in the Authorization header
- Workspace permissions: OWNER > ADMIN > MEMBER
- File uploads support maximum 5 files per request
- Password requirements: Minimum 8 characters, must be strong password

