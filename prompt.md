# **Build a Modern Real-Time Translation Content Editor**

## **Project Overview**
Build a comprehensive translation management platform that combines real-time translation capabilities with professional content editing tools. This is a full-stack SaaS application for managing multilingual content with advanced features like AI-powered translation evaluation, document processing, and export capabilities.

## **Core Features to Implement**

### **1. Real-Time Translation Engine**
- **Multi-language Support**: Support 50+ languages with Google Translate API integration
- **Live Translation**: Real-time translation as users type in the content editor
- **Source Language Flexibility**: Allow any language as source, not just English
- **HTML Structure Preservation**: Maintain formatting, line breaks, and structure during translation
- **Translation Persistence**: Save and manage translations in database
- **Language Selection UI**: Visual language picker with flag icons and language codes

### **2. Advanced Content Editor**
- **Rich Text Editing**: Implement Draft.js-based editor with professional formatting
- **Modern SaaS UI**: Clean, minimalist design with dark/light theme support
- **Content Management**: CRUD operations for content documents
- **Version Control**: Track content changes with version history
- **Translation Tabs**: Organized display of all target languages in tabbed interface
- **Responsive Design**: Mobile-first approach with consistent layouts

### **3. Project Management System**
- **Project Organization**: Multi-project support with project-specific settings
- **Task Management**: Translation tasks with status tracking (NEW, MT_DONE, IN_REVIEW, COMPLETE)
- **User Assignment**: Assign tasks to team members
- **Activity Timeline**: Track all project activities and changes
- **Quality Thresholds**: Configurable quality standards per project

### **4. AI-Powered Translation Evaluation**
- **LLM Integration**: Use OpenAI API for translation quality assessment
- **Customizable Rubrics**: Define evaluation criteria and weights
- **Segment-Level Scoring**: Evaluate individual translation segments
- **Overall Quality Scores**: Aggregate scoring with detailed breakdowns
- **Evaluation History**: Track evaluation runs and results
- **Cost Management**: Daily evaluation limits and usage tracking

### **5. Document Processing & Export**
- **DOCX Support**: Upload, process, and export Word documents
- **Text Extraction**: Extract text from various document formats
- **HTML Export**: Export translations as formatted HTML files
- **Word Export**: Export translations as Microsoft Word documents
- **Batch Export**: Export multiple languages simultaneously
- **Metadata Inclusion**: Include timestamps, language info, and project data

### **6. Translation Memory & Glossary**
- **Translation Memory**: Store and reuse previous translations
- **Glossary Management**: Project-specific terminology management
- **Fuzzy Matching**: Find similar translations for suggestions
- **Approval Workflow**: Review and approve translation suggestions

### **7. Collaboration Features**
- **Comments System**: Comment on segments and documents
- **Threaded Discussions**: Nested comment replies
- **Resolution Tracking**: Mark comments as resolved
- **User Management**: Team member roles and permissions

## **Technical Architecture**

### **Frontend Stack**
```json
{
  "framework": "React 19 with TypeScript",
  "buildTool": "Vite",
  "styling": "Tailwind CSS with CSS variables",
  "components": "shadcn/ui with Radix UI primitives",
  "stateManagement": "TanStack Query (React Query)",
  "forms": "React Hook Form with Zod validation",
  "routing": "React Router DOM",
  "editor": "Draft.js for rich text editing",
  "icons": "Lucide React",
  "notifications": "Sonner",
  "animations": "Framer Motion"
}
```

### **Backend Stack**
```json
{
  "runtime": "Node.js with Express.js",
  "language": "TypeScript",
  "database": "Prisma with SQLite (dev) / PostgreSQL (prod)",
  "translation": "Google Cloud Translation API",
  "ai": "OpenAI API for evaluation",
  "documentProcessing": "mammoth (DOCX), jszip, fast-xml-parser",
  "fileUpload": "multer",
  "email": "nodemailer",
  "testing": "Jest with Supertest"
}
```

### **Database Schema (Prisma)**
Key models to implement:
- **Project**: Project management with settings and limits
- **Document**: Source and target documents with metadata
- **Segment**: Individual translation segments
- **Task**: Translation tasks with status tracking
- **ContentDocument**: Rich content documents for editor
- **ContentTranslation**: Saved translations with positioning
- **EvaluationRun**: AI evaluation results and scores
- **GlossaryTerm**: Project-specific terminology
- **TranslationUnit**: Translation memory entries
- **Comment**: Collaboration and feedback system
- **Activity**: Audit trail for all actions

## **API Endpoints to Implement**

### **Content Management**
- `GET /api/projects/:id/content` - List content documents
- `POST /api/projects/:id/content` - Create content document
- `GET /api/content/:id` - Get specific document
- `PUT /api/content/:id` - Update document
- `DELETE /api/content/:id` - Delete document

### **Translation**
- `POST /api/translate` - Real-time translation endpoint
- `POST /api/content/:id/translations` - Save translation
- `GET /api/content/:id/translations` - Get document translations
- `POST /api/projects/:id/translate` - Batch translation

### **Export**
- `POST /api/export/html` - Export as HTML
- `POST /api/export/docx-from-html` - Export as Word document
- `POST /api/export/docx` - Export DOCX with instrumentation

### **Evaluation**
- `POST /api/tasks/:id/evaluate` - Run AI evaluation
- `GET /api/tasks/:id/evaluations` - Get evaluation history
- `GET /api/evaluations/:id` - Get specific evaluation

### **Project Management**
- `GET /api/projects` - List projects
- `POST /api/projects` - Create project
- `GET /api/projects/:id/tasks` - List project tasks
- `POST /api/projects/:id/tasks` - Create task

## **Key Implementation Details**

### **Real-Time Translation Flow**
1. User types in Draft.js editor
2. Frontend debounces input (300ms delay)
3. Calls `/api/translate` with text and language pairs
4. Backend uses Google Translate API
5. Returns formatted translations preserving HTML structure
6. Frontend updates translation tabs in real-time
7. Optionally saves translations to database

### **Content Editor Architecture**
- **Draft.js Integration**: Rich text editor with custom toolbar
- **Language Management**: Dynamic language selection with visual indicators
- **Translation Display**: Tabbed interface showing all target languages
- **Auto-save**: Periodic saving of content and translations
- **Export Integration**: Direct export from editor interface

### **AI Evaluation System**
- **Rubric Configuration**: JSON-based evaluation criteria
- **Segment Processing**: Individual segment evaluation with scoring
- **LLM Integration**: OpenAI API calls with proper error handling
- **Caching**: Cache evaluation results to reduce API costs
- **Cost Tracking**: Monitor token usage and API costs

### **Document Processing Pipeline**
- **Upload Handling**: Multer-based file upload with validation
- **Text Extraction**: Extract text from DOCX using mammoth
- **Segmentation**: Split text into manageable segments
- **Translation Processing**: Batch translate segments
- **Export Generation**: Create formatted output documents

## **UI/UX Requirements**

### **Design System**
- **Modern SaaS Aesthetic**: Clean, professional interface
- **Dark/Light Themes**: System preference detection with manual override
- **Responsive Design**: Mobile-first with desktop optimization
- **Accessibility**: WCAG AA compliance with proper ARIA attributes
- **Loading States**: Skeleton loaders and progress indicators
- **Error Handling**: User-friendly error messages and recovery

### **Key Pages**
1. **Projects Dashboard**: Project overview with statistics
2. **Content Editor**: Main translation interface with real-time updates
3. **Task Management**: Task list with status tracking
4. **Settings**: Project configuration and user preferences
5. **Evaluation Results**: Detailed AI evaluation reports

### **Component Architecture**
- **shadcn/ui Base**: Use Radix UI primitives for accessibility
- **Custom Components**: Build feature-specific components
- **Layout System**: Consistent app shell with navigation
- **Form Handling**: React Hook Form with Zod validation
- **State Management**: TanStack Query for server state

## **Development Setup**

### **Environment Configuration**
```bash
# Backend (.env)
DATABASE_URL="file:./dev.db"
GOOGLE_APPLICATION_CREDENTIALS="./google-credentials.json"
OPENAI_API_KEY="your-openai-key"
PORT=3001

# Frontend (.env)
VITE_API_URL="http://localhost:3001/api"
```

### **Database Setup**
```bash
# Initialize Prisma
npx prisma migrate dev
npx prisma generate
npx prisma db seed
```

### **Development Scripts**
```bash
# Backend
npm run dev          # Development with hot reload
npm run build        # TypeScript compilation
npm run test         # Run test suite

# Frontend  
npm run dev          # Vite development server
npm run build        # Production build
npm run preview      # Preview production build
```

## **Quality Requirements**

### **Code Quality**
- **TypeScript**: Strict type checking throughout
- **ESLint**: Code linting with React and TypeScript rules
- **Prettier**: Consistent code formatting
- **Testing**: Unit tests for critical business logic
- **Error Boundaries**: React error boundaries for graceful failures

### **Performance**
- **Code Splitting**: Lazy load routes and components
- **Optimistic Updates**: Immediate UI feedback for better UX
- **Caching**: React Query caching for API responses
- **Bundle Optimization**: Tree shaking and minification

### **Security**
- **Input Validation**: Server-side validation for all inputs
- **Rate Limiting**: Prevent API abuse
- **CORS Configuration**: Proper cross-origin setup
- **Environment Variables**: Secure credential management

## **Deployment Considerations**

### **Production Setup**
- **Database**: PostgreSQL for production
- **File Storage**: Cloud storage for uploaded documents
- **Environment**: Docker containerization
- **Monitoring**: Error tracking and performance monitoring
- **CI/CD**: Automated testing and deployment pipeline

### **Scalability**
- **Database Indexing**: Optimize queries with proper indexes
- **API Rate Limiting**: Handle high translation volumes
- **Caching Strategy**: Redis for session and translation caching
- **Load Balancing**: Multiple server instances for high availability

This application should provide a professional, enterprise-grade translation management platform that combines real-time translation capabilities with advanced project management and AI-powered quality assessment tools.
