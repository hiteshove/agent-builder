# Local Development Setup Guide

This guide will help you set up and run the Agent Builder NestJS backend application on your local machine.

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** 18.x or higher ([Download](https://nodejs.org/))
- **npm** (comes with Node.js) or **yarn**
- **PostgreSQL** 15.x or higher ([Download](https://www.postgresql.org/download/))
- **Git** (for cloning the repository)

### Verify Installation

```bash
# Check Node.js version
node --version  # Should be 18.x or higher

# Check npm version
npm --version

# Check PostgreSQL version
psql --version  # Should be 15.x or higher
```

## 🚀 Step-by-Step Setup

### Step 1: Clone the Repository

If you haven't already, navigate to the project directory:

```bash
cd nest-app
```

### Step 2: Install Dependencies

Install all required npm packages:

```bash
npm install
```

This will install all dependencies listed in `package.json`, including:
- NestJS framework and core modules
- Prisma ORM
- Authentication libraries (JWT, Passport)
- Validation libraries
- And other required packages

### Step 3: Set Up PostgreSQL Database

#### Option A: Local PostgreSQL Installation

1. **Create a PostgreSQL database:**

```bash
# Connect to PostgreSQL (you may need to enter your postgres user password)
psql -U postgres

# Create database
CREATE DATABASE agent_builder;

# Exit psql
\q
```

2. **Note your database connection details:**
   - Host: `localhost` (default)
   - Port: `5432` (default)
   - Database: `agent_builder`
   - Username: `postgres` (or your PostgreSQL username)
   - Password: Your PostgreSQL password

#### Option B: Using Docker (Recommended for Quick Setup)

If you have Docker installed, you can run PostgreSQL in a container:

```bash
# Run PostgreSQL in Docker
docker run --name agent-builder-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=agent_builder -p 5432:5432 -d postgres:15

> **Optional: Run a PostgreSQL UI with Docker**

You can also run a PostgreSQL UI like [pgAdmin](https://www.pgadmin.org/) using Docker, which makes it easy to visually inspect and manage your database.

```bash
# Run pgAdmin 4 in Docker (browser UI at http://localhost:5050)
docker run --name agent-builder-pgadmin -e PGADMIN_DEFAULT_EMAIL=admin@example.com -e PGADMIN_DEFAULT_PASSWORD=admin123 -p 5050:80 -d dpage/pgadmin4
```

Then open [http://localhost:5050](http://localhost:5050) in your browser and log in with the email (`admin@example.com`) and password (`admin123`) you set above.

To connect pgAdmin to your local PostgreSQL, use the following details:
- **Host**: `host.docker.internal` (or `localhost` if running pgAdmin outside Docker)
- **Port**: `5432`
- **Database**: `agent_builder`
- **Username**: `postgres`
- **Password**: `postgres` (or your custom password)



# Connection details:
# Host: localhost
# Port: 5432
# Database: agent_builder
# Username: postgres
# Password: postgres
```

### Step 4: Configure Environment Variables

Create a `.env` file in the `BE-Nestjs` directory (or copy from the example at the repo root).

#### Core backend configuration

```env
NODE_ENV=development
PORT=8000

# Database Configuration
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/agent_builder?schema=public

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# File Upload Configuration
UPLOAD_PATH=./uploads
MAX_FILE_UPLOAD=10485760
MAX_FILE_COUNT=5
ALLOWED_FILE_TYPES=pdf,doc,docx,txt,jpg,jpeg,png,gif,mp4,mp3,wav

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000
```

#### Azure AD OAuth (optional)

```env
AZURE_AD_TENANT_ID=
AZURE_AD_CLIENT_ID=
AZURE_AD_CLIENT_SECRET=
AZURE_AD_REDIRECT_URI=http://localhost:3000/api/auth/azure-ad/custom-callback
```

Leave these empty if you don’t need Azure AD login.

#### Super Admin seeder

On app startup, the backend can auto-create or upgrade a Super Admin user:

```env
SUPER_ADMIN_EMAIL=superadmin@example.com
SUPER_ADMIN_PASSWORD=StrongPass123!
SUPER_ADMIN_NAME=Super Admin
```

If `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD` are set, a user with that email will be created (or updated) with `globalRole=SUPER_ADMIN`.

#### Mail / SMTP configuration (for invite emails)

These are used by the company invite flow to send owner/member invitation emails and temporary passwords:

```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_ENCRYPTION=tls        # "ssl" => secure SMTP, anything else => STARTTLS/plain
MAIL_FROM_ADDRESS=your@gmail.com
MAIL_FROM_NAME=Agent Builder
MAIL_MISSING_INFO=log-only # or "silent" to suppress logs when misconfigured
```

If any of `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, or `MAIL_FROM_ADDRESS` are missing, email sending is disabled but the API still works.

**Important Notes:**
- Replace `postgres:postgres` in `DATABASE_URL` with your actual PostgreSQL username and password.
- Generate a strong random string for `JWT_SECRET` (minimum 32 characters).
- Update `FRONTEND_URL` to match your frontend.
- Use an **app password** (not your main password) for `MAIL_PASSWORD` when using Gmail.

### Step 5: Set Up Database Schema

Generate Prisma Client and run database migrations:

```bash
# Generate Prisma Client
npx prisma generate

# Run database migrations to create tables
npx prisma migrate dev

# (Optional) Open Prisma Studio to view your database in a GUI
npx prisma studio
```

**What this does:**
- `prisma generate`: Generates the Prisma Client based on your schema
- `prisma migrate dev`: Creates all database tables according to the schema
- `prisma studio`: Opens a web interface at `http://localhost:5555` to browse your database

### Step 6: Create Uploads Directory

Create the directory for file uploads (if it doesn't exist):

```bash
# Linux/Mac
mkdir -p uploads

# Windows (PowerShell)
New-Item -ItemType Directory -Path uploads
```

Or the application will create it automatically on first file upload.

### Step 7: Start the Development Server

Run the application in development mode:

```bash
npm run start:dev
```

You should see output similar to:

```
[Nest] 12345  - 01/01/2024, 10:00:00 AM     LOG [NestFactory] Starting Nest application...
[Nest] 12345  - 01/01/2024, 10:00:00 AM     LOG [InstanceLoader] AppModule dependencies initialized
[Nest] 12345  - 01/01/2024, 10:00:00 AM     LOG [NestFactory] Nest application successfully started
```

The server is now running at `http://localhost:3000` (or the PORT specified in your `.env` file).

### Step 8: Verify the Setup

Test that the API is working:

```bash
# Health check
curl http://localhost:3000/

# Or open in your browser
# http://localhost:3000/
```

You should see a response indicating the server is running.

## 🧪 Test the API

### 1. Register a New User

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "name": "Test User",
    "password": "TestPass123!"
  }'
```

### 2. Login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123!"
  }'
```

Save the `access_token` from the response for authenticated requests.

### 3. Test Protected Endpoint

```bash
curl -X GET http://localhost:3000/auth/profile \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN_HERE"
```

## 📝 Available Scripts

The following npm scripts are available:

| Script | Description |
|--------|-------------|
| `npm run start` | Start the application (standard mode) |
| `npm run start:dev` | Start in watch mode (auto-reload on changes) |
| `npm run start:debug` | Start in debug mode |
| `npm run start:prod` | Start production build |
| `npm run build` | Build the application for production |
| `npm run test` | Run unit tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:e2e` | Run end-to-end tests |
| `npm run lint` | Lint the code |
| `npm run format` | Format code with Prettier |

## 🔧 Development Workflow

### Making Changes

1. **Edit code** in the `src/` directory
2. **Save files** - the server will automatically reload (if using `start:dev`)
3. **Test your changes** using the API endpoints

### Database Changes

If you modify the Prisma schema (`prisma/schema.prisma`):

```bash
# Create a new migration
npx prisma migrate dev --name description_of_changes

# This will:
# 1. Create a migration file
# 2. Apply it to the database
# 3. Regenerate Prisma Client
```

### Viewing Database

Use Prisma Studio to view and edit data:

```bash
npx prisma studio
```

This opens a web interface at `http://localhost:5555` where you can:
- View all tables
- Add, edit, and delete records
- Explore relationships

## 🐛 Troubleshooting

### Port Already in Use

**Error:** `EADDRINUSE: address already in use :::3000`

**Solution:**
```bash
# Option 1: Change PORT in .env file
PORT=3001

# Option 2: Kill the process using the port (Linux/Mac)
lsof -ti:3000 | xargs kill -9

# Option 2: Kill the process using the port (Windows)
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### Database Connection Error

**Error:** `Can't reach database server` or `Connection refused`

**Solutions:**
1. **Verify PostgreSQL is running:**
   ```bash
   # Linux/Mac
   sudo service postgresql status
   # or
   pg_isready

   # Windows
   # Check Services app for PostgreSQL service
   ```

2. **Check DATABASE_URL in .env:**
   - Verify username, password, host, port, and database name
   - Ensure the database exists

3. **Test connection manually:**
   ```bash
   psql -U postgres -d agent_builder
   ```

### Prisma Client Not Generated

**Error:** `Cannot find module '@prisma/client'`

**Solution:**
```bash
npx prisma generate
```

### Migration Errors

**Error:** Migration conflicts or database out of sync

**Solutions:**
```bash
# View migration status
npx prisma migrate status

# Reset database (WARNING: Deletes all data)
npx prisma migrate reset

# Create new migration
npx prisma migrate dev --name migration_name
```

### JWT Token Errors

**Error:** `Unauthorized` or token validation fails

**Solutions:**
1. Ensure `JWT_SECRET` is set in `.env`
2. Use a strong secret (minimum 32 characters)
3. Restart the server after changing `JWT_SECRET`
4. Make sure you're including the token in the Authorization header:
   ```
   Authorization: Bearer YOUR_TOKEN_HERE
   ```

### File Upload Errors

**Error:** File upload fails or directory not found

**Solutions:**
1. **Create uploads directory:**
   ```bash
   mkdir uploads
   ```

2. **Check permissions:**
   - Ensure the directory is writable
   - On Linux/Mac: `chmod 755 uploads`

3. **Verify environment variables:**
   - `UPLOAD_PATH` should point to a valid directory
   - `MAX_FILE_SIZE` should be in bytes
   - `ALLOWED_FILE_TYPES` should include your file extension

### CORS Errors

**Error:** CORS policy errors in browser

**Solutions:**
1. Update `FRONTEND_URL` in `.env` to match your frontend URL
2. Restart the server after changing environment variables
3. Ensure the frontend URL includes the protocol (`http://` or `https://`)

### Module Not Found Errors

**Error:** `Cannot find module` or import errors

**Solution:**
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

## 📚 Next Steps

Once your local setup is working:

1. **Explore the API:** Use the Postman collection (`API_ROUTES_POSTMAN.json`) to test endpoints
2. **Read the API documentation:** Check `API_ROUTES.md` for all available endpoints
3. **Review the code:** Explore the `src/` directory to understand the architecture
4. **Check the main README:** See `README.md` for more detailed information

## 🆘 Getting Help

If you encounter issues not covered here:

1. Check the main `README.md` for additional information
2. Review error messages carefully - they often contain helpful clues
3. Verify all environment variables are set correctly
4. Ensure all prerequisites are installed and up to date
5. Check that PostgreSQL is running and accessible

## ✅ Quick Checklist

Before starting development, ensure:

- [ ] Node.js 18+ is installed
- [ ] PostgreSQL is installed and running
- [ ] Database `agent_builder` is created
- [ ] `.env` file is created with all required variables
- [ ] Dependencies are installed (`npm install`)
- [ ] Prisma Client is generated (`npx prisma generate`)
- [ ] Database migrations are run (`npx prisma migrate dev`)
- [ ] Server starts without errors (`npm run start:dev`)
- [ ] Health check endpoint responds (`GET /`)

Happy coding! 🚀

