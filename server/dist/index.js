"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const client_1 = require("@prisma/client");
const projects_1 = __importDefault(require("./routes/projects"));
const segments_1 = __importDefault(require("./routes/segments"));
const versions_1 = __importDefault(require("./routes/versions"));
const comments_1 = __importDefault(require("./routes/comments"));
const activities_1 = __importDefault(require("./routes/activities"));
const glossary_1 = __importDefault(require("./routes/glossary"));
const translationMemory_1 = __importDefault(require("./routes/translationMemory"));
const evaluations_1 = __importDefault(require("./routes/evaluations"));
const settings_1 = __importDefault(require("./routes/settings"));
const docxInstrumentation_1 = __importDefault(require("./routes/docxInstrumentation"));
const content_1 = __importDefault(require("./routes/content"));
// Evaluation routes loaded with error handling
const errorHandler_1 = require("./middleware/errorHandler");
dotenv_1.default.config();
const app = (0, express_1.default)();
const prisma = new client_1.PrismaClient();
const PORT = process.env.PORT || 3001;
// Middleware
app.use((0, cors_1.default)());
app.use(express_1.default.json({ limit: '50mb' }));
// Set server timeout for long-running requests (like LLM evaluations)
app.use((req, res, next) => {
    res.setTimeout(120000, () => {
        console.error(`⏰ Request timeout for ${req.method} ${req.path}`);
        res.status(408).json({ error: 'Request timeout' });
    });
    next();
});
// Make prisma available to routes
app.use((req, res, next) => {
    req.prisma = prisma;
    next();
});
// Routes
app.use('/api', settings_1.default);
app.use('/api/projects', projects_1.default);
app.use('/api/tasks', evaluations_1.default); // Register evaluation routes at /api/tasks
app.use('/api/tasks', segments_1.default);
app.use('/api/versions', versions_1.default);
app.use('/api/tasks', comments_1.default);
app.use('/api/comments', comments_1.default);
app.use('/api/projects', activities_1.default);
app.use('/api/tasks', activities_1.default);
app.use('/api/projects', glossary_1.default);
app.use('/api/glossary', glossary_1.default);
app.use('/api/projects', translationMemory_1.default);
app.use('/api/translation-memory', translationMemory_1.default);
app.use('/api/docx-instrumentation', docxInstrumentation_1.default);
app.use('/api', content_1.default);
// Evaluation routes registered
// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});
// Error handling
app.use(errorHandler_1.errorHandler);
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
exports.default = app;
//# sourceMappingURL=index.js.map