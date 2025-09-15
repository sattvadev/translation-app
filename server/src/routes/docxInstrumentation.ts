/**
 * DOCX Instrumentation API Routes
 * 
 * These routes provide information about DOCX instrumentation capabilities
 * without affecting existing functionality.
 */

import { Router, Request, Response, NextFunction } from 'express';
import { createError } from '../middleware/errorHandler';
import { getInstrumentationStatus, getInstrumentationMessage } from '../lib/docx-instrumentation/integration';

const router = Router();

// GET /api/docx-instrumentation/status - Get instrumentation status
router.get('/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = getInstrumentationStatus();
    const message = getInstrumentationMessage();
    
    res.json({
      docxInstrumentation: status,
      message,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/docx-instrumentation/requirements - Get requirements for enabling instrumentation
router.get('/requirements', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requirements = {
      dependencies: [
        {
          name: 'jszip',
          description: 'JavaScript zip library for DOCX file manipulation',
          installCommand: 'npm install jszip',
          version: '^3.10.1'
        },
        {
          name: 'fast-xml-parser',
          description: 'Fast XML parser for processing Word document XML',
          installCommand: 'npm install fast-xml-parser',
          version: '^4.3.2'
        }
      ],
      devDependencies: [
        {
          name: '@types/jszip',
          description: 'TypeScript definitions for jszip',
          installCommand: 'npm install --save-dev @types/jszip',
          version: '^3.4.1'
        }
      ],
      environmentVariables: [
        {
          name: 'DOCX_INSTRUMENTATION_ENABLED',
          value: 'true',
          description: 'Enable DOCX instrumentation features',
          required: true
        }
      ],
      features: [
        'Preserve original DOCX formatting',
        'Segment-based translation updates',
        'Custom XML data binding',
        'Content control integration',
        'Table cell text preservation',
        'List item formatting',
        'Header and footer support',
        'Hyperlink preservation'
      ],
      benefits: [
        'Maintains exact original formatting',
        'Enables round-trip editing in Word',
        'Preserves complex document structures',
        'Supports professional document workflows'
      ],
      setupSteps: [
        'Install required dependencies',
        'Set environment variable',
        'Restart the server',
        'Upload DOCX files to enable instrumentation'
      ]
    };
    
    res.json(requirements);
  } catch (error) {
    next(error);
  }
});

// GET /api/docx-instrumentation/health - Health check for instrumentation
router.get('/health', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = getInstrumentationStatus();
    
    const health = {
      status: status.available && status.enabled ? 'healthy' : 'degraded',
      available: status.available,
      enabled: status.enabled,
      reason: status.reason,
      timestamp: new Date().toISOString()
    };
    
    const httpStatus = health.status === 'healthy' ? 200 : 503;
    res.status(httpStatus).json(health);
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Failed to check instrumentation health',
      timestamp: new Date().toISOString()
    });
  }
});

// GET /api/docx-instrumentation/info - Get detailed information about the feature
router.get('/info', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = getInstrumentationStatus();
    
    const info = {
      name: 'DOCX Instrumentation',
      description: 'Advanced DOCX formatting preservation for translation workflows',
      version: '1.0.0',
      status,
      capabilities: {
        formatPreservation: status.available && status.enabled,
        segmentBinding: status.available && status.enabled,
        customXml: status.available && status.enabled,
        contentControls: status.available && status.enabled
      },
      supportedFeatures: [
        'Original formatting preservation',
        'Table cell text updates',
        'List item formatting',
        'Header and footer text',
        'Hyperlink preservation',
        'Style inheritance',
        'Complex document structures'
      ],
      limitations: [
        'Requires jszip and fast-xml-parser packages',
        'Must be explicitly enabled via environment variable',
        'Only works with DOCX files (not DOC)',
        'Requires Word 2007 or later for full compatibility'
      ],
      timestamp: new Date().toISOString()
    };
    
    res.json(info);
  } catch (error) {
    next(error);
  }
});

export default router;
