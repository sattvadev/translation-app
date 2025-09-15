import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();

// In-memory storage for settings (in production, this would be in a database)
let settings = {
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  evaluationEnabled: true,
};

// GET /api/settings
router.get('/settings', async (req, res) => {
  try {
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get settings' });
  }
});

// PUT /api/settings
router.put('/settings', async (req, res) => {
  try {
    console.log('Settings update request:', req.body);
    const { openaiApiKey, evaluationEnabled } = req.body;
    
    if (openaiApiKey !== undefined) {
      settings.openaiApiKey = openaiApiKey;
      console.log('API key updated in settings (note: this is in-memory only)');
      console.log('To persist the API key, update the OPENAI_API_KEY in .env file');
    }
    
    if (evaluationEnabled !== undefined) {
      settings.evaluationEnabled = evaluationEnabled;
    }
    
    console.log('Settings updated:', settings);
    res.json(settings);
  } catch (error) {
    console.error('❌ Settings update error:', error);
    res.status(500).json({ 
      error: 'Failed to update settings',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/settings/test-api-key
router.post('/settings/test-api-key', async (req, res) => {
  try {
    const { apiKey } = req.body;
    
    if (!apiKey) {
      return res.status(400).json({ error: 'API key is required' });
    }
    
    // Basic validation - in production, you might want to make a test call to OpenAI
    const isValid = apiKey.startsWith('sk-') && apiKey.length > 20;
    
    res.json({ valid: isValid });
  } catch (error) {
    res.status(500).json({ error: 'Failed to test API key' });
  }
});

export default router;
