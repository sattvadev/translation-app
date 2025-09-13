# Project Management App

A full-stack project management application built with React, Node.js, Express, TypeScript, Prisma, and SQLite.

## Features

- **Projects**: Create and manage projects with name and title
- **Documents**: Upload source documents with metadata
- **Tasks**: Create translation tasks for different languages
- **Modern UI**: Built with React, Tailwind CSS, and TanStack Query
- **Type Safety**: Full TypeScript support with shared types
- **Database**: SQLite with Prisma ORM

## Tech Stack

### Backend
- Node.js with Express
- TypeScript
- Prisma ORM
- SQLite database
- Jest for testing

### Frontend
- React with Vite
- TypeScript
- Tailwind CSS
- React Router
- TanStack Query
- Axios

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm

### Installation

1. Clone the repository and install dependencies:
```bash
npm run install-all
```

2. Set up the database:
```bash
cd server
npm run db:push
```

3. Start the development servers:
```bash
npm run dev
```

This will start:
- Backend server on http://localhost:3001
- Frontend app on http://localhost:5173

### Individual Commands

#### Backend
```bash
cd server
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm test             # Run tests
npm run db:push      # Push schema to database
npm run db:studio    # Open Prisma Studio
```

#### Frontend
```bash
cd client
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
```

## API Endpoints

### Projects
- `POST /api/projects` - Create a new project
- `GET /api/projects` - List all projects
- `GET /api/projects/:id` - Get project details

### Documents
- `POST /api/projects/:id/documents/source` - Upload source document metadata

### Tasks
- `GET /api/projects/:id/tasks` - List project tasks
- `POST /api/projects/:id/tasks` - Create tasks for languages
- `GET /api/projects/:id/tasks/:taskId` - Get task details

## Database Schema

### Project
- `id`: UUID (primary key)
- `name`: String (unique identifier)
- `title`: String (display name)
- `createdAt`: DateTime
- `updatedAt`: DateTime

### Document
- `id`: UUID (primary key)
- `projectId`: UUID (foreign key)
- `kind`: Enum (SOURCE | TARGET)
- `language`: String
- `originalFileName`: String (nullable)
- `storagePath`: String (nullable)
- `createdAt`: DateTime

### Task
- `id`: UUID (primary key)
- `projectId`: UUID (foreign key)
- `language`: String
- `status`: Enum (NEW | MT_DONE | IN_REVIEW | COMPLETE)
- `assignees`: JSON string (array of strings)
- `createdAt`: DateTime
- `updatedAt`: DateTime

## Project Structure

```
├── server/                 # Backend API
│   ├── src/
│   │   ├── routes/        # API routes
│   │   ├── types/         # TypeScript types
│   │   ├── middleware/    # Express middleware
│   │   └── tests/         # Test files
│   ├── prisma/            # Database schema
│   └── package.json
├── client/                # Frontend React app
│   ├── src/
│   │   ├── pages/         # React pages
│   │   ├── components/    # React components
│   │   ├── api/           # API client
│   │   └── types/         # Shared types
│   └── package.json
└── package.json           # Root package.json
```

## Development

### Adding New Features

1. **Backend**: Add routes in `server/src/routes/`
2. **Frontend**: Add pages in `client/src/pages/`
3. **Types**: Update shared types in both `server/src/types/` and `client/src/types/`
4. **Database**: Update Prisma schema in `server/prisma/schema.prisma`

### Testing

Run tests for the backend:
```bash
cd server
npm test
```

### Database Management

- **View data**: `npm run db:studio`
- **Reset database**: Delete `server/dev.db` and run `npm run db:push`
- **Schema changes**: Update `prisma/schema.prisma` and run `npm run db:push`

## Deployment

1. Build the application:
```bash
npm run build
```

2. Start the production server:
```bash
cd server
npm start
```

## License

ISC