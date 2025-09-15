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

## Evaluation System Configuration

The application includes a comprehensive LLM-powered evaluation system with caching, rate limiting, and cost control features. This section documents the configuration options and best practices.

### Environment Variables

Add these variables to your `.env` file in the server directory:

```env
# OpenAI API Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Database
DATABASE_URL="file:./dev.db"

# Google Translation API (if using translation features)
GOOGLE_APPLICATION_CREDENTIALS=./path-to-service-account.json
GOOGLE_CLOUD_PROJECT_ID=your-project-id
```

### Evaluation System Features

#### 1. Caching System
- **Purpose**: Reduces costs by caching evaluation results for identical segments
- **Storage**: SQLite table `SegmentEvalCache` with unique constraints
- **Key Components**: Source text hash, target text hash, model, rubric hash
- **Benefits**: Significant cost savings on repeated evaluations

#### 2. Token Budget & Safety Limits
- **Max Tokens per Request**: 8,000 (configurable in `types.ts`)
- **Max Segment Length**: 1,000 characters (auto-truncated with marker)
- **Batch Processing**: Intelligent splitting based on token estimates
- **Safety Features**: Automatic text truncation with visible markers

#### 3. Rate Limiting
- **Default Limit**: 10 evaluations per project per day
- **Configurable**: Per-project limits via `dailyEvalLimit` field
- **Enforcement**: HTTP 429 responses when limits exceeded
- **Reset**: Daily at midnight (local time)

#### 4. Cost Monitoring
- **Token Tracking**: Automatic logging of prompt and completion tokens
- **Cost Estimation**: Real-time cost calculation based on model pricing
- **Persistence**: Usage data stored in `EvaluationRun.usageData` field
- **Reporting**: Detailed usage statistics in console logs

#### 5. Golden Set Calibration
- **Purpose**: Validate model performance with known test cases
- **Endpoint**: `POST /api/evaluations/calibrate`
- **Test Cases**: 15 built-in segments with expected score ranges
- **Metrics**: Score accuracy, flag detection accuracy

### Configuration Options

#### Model Settings (in `types.ts`)
```typescript
export const BATCH_SIZE = 20;                    // Segments per batch
export const MAX_RETRIES = 1;                    // Retry attempts
export const LLM_TEMPERATURE = 0;                // Model temperature
export const MAX_TOKENS_PER_REQUEST = 8000;      // Token budget
export const MAX_SEGMENT_LENGTH = 1000;          // Character limit
export const ESTIMATED_TOKENS_PER_CHAR = 0.25;   // Token estimation
```

#### Project Settings
- **Quality Threshold**: Default 80, configurable per project
- **Daily Evaluation Limit**: Default 10, configurable per project
- **Rate Limit Enforcement**: Automatic with friendly error messages

### API Endpoints

#### Evaluation Management
- `POST /api/tasks/:taskId/versions/:versionId/evaluate` - Start evaluation
- `GET /api/evaluations/:id` - Get evaluation results
- `GET /api/tasks/:taskId/versions/:versionId/evaluations` - List evaluations
- `POST /api/evaluations/calibrate` - Run calibration test

#### Quality Control
- `PATCH /api/projects/:id/quality-threshold` - Update quality threshold
- `PATCH /api/tasks/:taskId/segments/:segmentId/apply-fix` - Apply suggested fix

### Usage Statistics

The system provides comprehensive usage tracking:

#### Per-Evaluation Metrics
- Prompt tokens used
- Completion tokens generated
- Total tokens consumed
- Estimated cost (USD)
- Model used
- Cache hit/miss ratio

#### Project-Level Analytics
- Daily usage patterns
- Rate limit utilization
- Average evaluation scores
- Cost trends over time

#### Global Statistics
- Total evaluations across all projects
- Projects at rate limits
- Average limit utilization
- Cost optimization opportunities

### Best Practices

#### Cost Optimization
1. **Enable Caching**: Ensure identical segments are cached
2. **Batch Processing**: Use appropriate batch sizes for efficiency
3. **Text Truncation**: Keep segments under the character limit
4. **Rate Limiting**: Set appropriate daily limits per project
5. **Model Selection**: Use GPT-3.5-turbo for cost-sensitive workloads

#### Quality Assurance
1. **Run Calibration**: Regularly test with the golden set
2. **Monitor Scores**: Track evaluation score distributions
3. **Review Flags**: Validate automatic flag detection
4. **Apply Fixes**: Use suggested fixes to improve translations
5. **Set Thresholds**: Configure quality gates appropriately

#### Performance Monitoring
1. **Token Usage**: Monitor token consumption trends
2. **Cache Hit Rate**: Aim for >30% cache hit rate
3. **Error Rates**: Track evaluation failures
4. **Response Times**: Monitor API response latency
5. **Cost Tracking**: Set up alerts for cost thresholds

### Troubleshooting

#### Common Issues
1. **Rate Limit Exceeded**: Increase daily limits or wait for reset
2. **High Costs**: Enable caching, reduce batch sizes, or use cheaper models
3. **Low Cache Hit Rate**: Check for consistent segment formatting
4. **Evaluation Failures**: Verify OpenAI API key and model availability
5. **Quality Gate Blocking**: Review and adjust quality thresholds

#### Debug Information
- Check server logs for detailed token usage
- Monitor cache statistics in evaluation logs
- Review rate limit status in API responses
- Examine usage data in database records

### Security Considerations

1. **API Key Management**: Store OpenAI API key securely in `.env`
2. **Rate Limiting**: Prevents abuse and cost overruns
3. **Input Validation**: All evaluation inputs are validated
4. **Error Handling**: Graceful degradation when services unavailable
5. **Access Control**: Evaluation endpoints require proper authentication

## License

ISC