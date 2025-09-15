/**
 * DOCX Instrumentation Integration
 * 
 * This module provides optional integration points for existing routes
 * without modifying the core functionality.
 */

import { DocxInstrumentationService } from '../../services/docxInstrumentationService';
import { PrismaClient } from '@prisma/client';

/**
 * Optional enhancement for DOCX export
 * This function can be called from existing routes to add instrumentation support
 */
export async function enhanceDocxExport(
  taskId: string,
  exportType: 'target-only' | 'both-languages' | 'pure-text',
  prisma: PrismaClient
): Promise<{ enhanced: boolean; reason?: string; result?: { buffer: Buffer; filename: string } }> {
  try {
    const service = new DocxInstrumentationService(prisma);
    const status = service.getStatus();
    
    if (!status.available || !status.enabled) {
      return {
        enhanced: false,
        reason: status.reason || 'DOCX instrumentation not available'
      };
    }
    
    // Try to export with instrumentation
    const result = await service.exportWithTranslations(taskId, exportType);
    
    if (result) {
      // The service has handled the export with formatting preservation
      // We need to return the result to the calling route
      return { 
        enhanced: true, 
        result: result 
      };
    } else {
      return {
        enhanced: false,
        reason: 'No instrumented DOCX available for this project'
      };
    }
  } catch (error) {
    console.error('Error in DOCX export enhancement:', error);
    return {
      enhanced: false,
      reason: 'Error during instrumentation export'
    };
  }
}

/**
 * Optional enhancement for DOCX upload
 * This function can be called from existing upload routes to add instrumentation
 */
export async function enhanceDocxUpload(
  filePath: string,
  prisma: PrismaClient
): Promise<{ enhanced: boolean; result?: any; reason?: string }> {
  try {
    const service = new DocxInstrumentationService(prisma);
    const status = service.getStatus();
    
    if (!status.available || !status.enabled) {
      return {
        enhanced: false,
        reason: status.reason || 'DOCX instrumentation not available'
      };
    }
    
    // Try to instrument the DOCX
    const result = await service.instrumentDocxFile(filePath);
    
    if (result) {
      return {
        enhanced: true,
        result: {
          instrumentedPath: result.instrumentedPath,
          mappings: result.mappings
        }
      };
    } else {
      return {
        enhanced: false,
        reason: 'Failed to instrument DOCX file'
      };
    }
  } catch (error) {
    console.error('Error in DOCX upload enhancement:', error);
    return {
      enhanced: false,
      reason: 'Error during DOCX instrumentation'
    };
  }
}

/**
 * Get instrumentation status for API endpoints
 */
export function getInstrumentationStatus(): { available: boolean; enabled: boolean; reason?: string } {
  const { DocxInstrumentationService } = require('../../services/docxInstrumentationService');
  const mockPrisma = {} as any;
  const service = new DocxInstrumentationService(mockPrisma);
  return service.getStatus();
}

/**
 * Check if instrumentation can be used for a specific operation
 */
export function canUseInstrumentation(): boolean {
  const status = getInstrumentationStatus();
  return status.available && status.enabled;
}

/**
 * Get user-friendly message about instrumentation availability
 */
export function getInstrumentationMessage(): string {
  const status = getInstrumentationStatus();
  
  if (status.available && status.enabled) {
    return 'DOCX instrumentation is available and enabled';
  } else if (status.available && !status.enabled) {
    return 'DOCX instrumentation is available but disabled. Set DOCX_INSTRUMENTATION_ENABLED=true to enable.';
  } else {
    return 'DOCX instrumentation is not available. Install jszip and fast-xml-parser packages to enable.';
  }
}
