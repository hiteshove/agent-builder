# AI Builder

AI Builder is a modern, enterprise-grade Next.js application designed for building, managing, and interacting with AI agents. It features a comprehensive dashboard, a chat interface, knowledge base management, and workflow automation capabilities.

## 🚀 Features

- **🤖 Agent Management**: Create, configure, and monitor AI agents.
- **💬 Chat Interface**: Real-time chat interaction with your agents with unified input support.
- **📊 Dashboard**: centralized view of your agents' performance and activity.
- **📚 Knowledge Base**: Manage files and knowledge sources for your agents.
- **🔄 Workflows**: Define and automate agent behaviors and processes.
- **🔐 Secure Authentication**: Integrated with NextAuth.js supporting Azure AD and custom providers.
- **🎨 Theming**: Dynamic theme switching with light/dark mode support and custom color schemes.
- **📱 Responsive Design**: Built with Tailwind CSS and Radix UI for a fully accessible and mobile-friendly experience.

## 🛠 Tech Stack

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS 4](https://tailwindcss.com/) & SCSS Modules
- **State Management**: [Redux Toolkit](https://redux-toolkit.js.org/)
- **UI Components**: 
  - [Radix UI](https://www.radix-ui.com/) (Primitives)
  - [Ant Design](https://ant.design/)
  - [Lucide React](https://lucide.dev/) (Icons)
  - [Framer Motion](https://www.framer.com/motion/) (Animations)
- **Data Fetching**: Axios
- **Forms**: React Hook Form
- **Validation**: Zod (inferred)
- **Charts**: Recharts
- **Scaffolding**: Plop.js

## 🏁 Getting Started

### Prerequisites

- **Node.js**: v18 or higher
- **npm**: v9 or higher

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd ai-builder
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   Create a `.env.local` file in the root directory and add the following variables:

   ```env
   # API Configuration
   NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api

   # NextAuth Configuration
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=your-super-secret-key

   # Azure AD Authentication
   AZURE_AD_CLIENT_ID=your-client-id
   AZURE_AD_CLIENT_SECRET=your-client-secret
   AZURE_AD_TENANT_ID=your-tenant-id
   AZURE_AD_CALLBACK_URL=http://localhost:3000/api/auth/callback/azure-ad
   ```

   > **Note**: You can generate a secret key for `NEXTAUTH_SECRET` using `openssl rand -base64 32`.

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🏗 Code Scaffolding

This project uses [Plop.js](https://plopjs.com/) to enforce consistency and speed up development.

Run the interactive generator:
```bash
npm run generate
```

Or run specific generators directly:

| Command | Description |
|---------|-------------|
| `npm run generate:component` | Create a React component with SCSS module |
| `npm run generate:page` | Create a new Next.js page route |
| `npm run generate:slice` | Generate a Redux slice |
| `npm run generate:api` | Generate an API service |
| `npm run generate:theme` | Create a new theme config |

## 📦 Docker Support

You can build and run the application using Docker.

### Build the Image

```bash
docker build \
  --build-arg NEXT_PUBLIC_API_BASE_URL=http://api.example.com \
  --build-arg NEXTAUTH_URL=http://localhost:3000 \
  --build-arg NEXTAUTH_SECRET=prod-secret \
  -t ai-builder .
```

### Run the Container

```bash
docker run -p 3000:3000 ai-builder
```

## 📂 Project Structure

```
.
├── src/
│   ├── app/                 # Next.js App Router pages & layouts
│   │   ├── (auth)/          # Authentication routes (login, register)
│   │   ├── (main)/          # Main application routes (dashboard, chat, etc.)
│   │   └── api/             # API routes
│   ├── components/          # Reusable UI components
│   │   ├── agent/           # Agent-specific components
│   │   ├── chat/            # Chat interface components
│   │   └── ...
│   ├── config/              # App configuration
│   ├── constants/           # Static constants
│   ├── hooks/               # Custom React hooks
│   ├── lib/                 # Utility functions and libraries
│   ├── store/               # Redux store setup & slices
│   ├── styles/              # Global styles & mixins
│   └── types/               # TypeScript type definitions
├── public/                  # Static assets
├── templates/               # Plop.js templates
└── ...config files
```

## 📜 Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Starts the development server with Turbopack |
| `npm run build` | Builds the application for production |
| `npm run start` | Starts the production server |
| `npm run lint` | Runs ESLint |
| `npm run type-check` | Runs TypeScript compiler check |
| `npm run scss:types` | Generates TypeScript types for SCSS modules in watch mode |

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request
