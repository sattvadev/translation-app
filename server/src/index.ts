import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import projectRoutes from './routes/projects';
import segmentRoutes from './routes/segments';
import versionRoutes from './routes/versions';
import commentRoutes from './routes/comments';
import activityRoutes from './routes/activities';
import glossaryRoutes from './routes/glossary';
import translationMemoryRoutes from './routes/translationMemory';
import { errorHandler } from './middleware/errorHandler';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Make prisma available to routes
app.use((req, res, next) => {
  (req as any).prisma = prisma;
  next();
});

// Routes
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', segmentRoutes);
app.use('/api/versions', versionRoutes);
app.use('/api/tasks', commentRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/projects', activityRoutes);
app.use('/api/tasks', activityRoutes);
app.use('/api/projects', glossaryRoutes);
app.use('/api/glossary', glossaryRoutes);
app.use('/api/projects', translationMemoryRoutes);
app.use('/api/translation-memory', translationMemoryRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

export default app;
