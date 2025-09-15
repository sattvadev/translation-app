/**
 * DOCX Instrumentation Service
 * 
 * This service provides a clean API for DOCX instrumentation features.
 * It gracefully handles cases where the feature is not available.
 */

import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';
import { 
  isDocxInstrumentationAvailable,
  getInstrumentationConfig,
  instrumentDocx,
  exportInstrumentedDocx,
  InstrumentationResult,
  SegmentMapping
} from '../lib/docx-instrumentation';

export class DocxInstrumentationService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Check if DOCX instrumentation is available
   */
  isAvailable(): boolean {
    return isDocxInstrumentationAvailable();
  }

  /**
   * Get service status
   */
  getStatus(): { available: boolean; enabled: boolean; reason?: string } {
    const config = getInstrumentationConfig();
    
    if (!config.dependenciesAvailable) {
      return {
        available: false,
        enabled: false,
        reason: 'Dependencies not installed. Install jszip and fast-xml-parser packages.'
      };
    }
    
    if (!config.enabled) {
      return {
        available: true,
        enabled: false,
        reason: 'Feature disabled. Set DOCX_INSTRUMENTATION_ENABLED=true to enable.'
      };
    }
    
    return {
      available: true,
      enabled: true
    };
  }

  /**
   * Instrument a DOCX file (OPTIONAL FEATURE)
   */
  async instrumentDocxFile(filePath: string): Promise<InstrumentationResult | null> {
    const status = this.getStatus();
    
    if (!status.available || !status.enabled) {
      console.log(`📦 DOCX instrumentation not available: ${status.reason}`);
      return null;
    }

    try {
      // Read the original DOCX
      const buffer = fs.readFileSync(filePath);
      
      // Instrument the DOCX
      const result = await instrumentDocx(buffer);
      
      // Save the instrumented DOCX
      const instrumentedPath = filePath.replace(/\.docx$/, '_instrumented.docx');
      fs.writeFileSync(instrumentedPath, result.instrumentedBuffer);
      
      result.instrumentedPath = instrumentedPath;
      
      console.log(`📄 DOCX instrumented: ${result.mappings.length} segments mapped`);
      console.log(`📄 Instrumented file saved: ${instrumentedPath}`);
      
      return result;
    } catch (error) {
      console.error('Error instrumenting DOCX:', error);
      return null;
    }
  }

  /**
   * Export an instrumented DOCX with translations (OPTIONAL FEATURE)
   */
  async exportWithTranslations(
    taskId: string,
    exportType: 'target-only' | 'both-languages' | 'pure-text' = 'both-languages'
  ): Promise<{ buffer: Buffer; filename: string } | null> {
    const status = this.getStatus();
    
    if (!status.available || !status.enabled) {
      console.log(`📦 DOCX instrumentation not available: ${status.reason}`);
      return null;
    }

    try {
      // Get task with related data
      const task = await this.prisma.task.findUnique({
        where: { id: taskId },
        include: {
          project: {
            include: {
              documents: {
                where: { kind: 'SOURCE' },
                take: 1,
              },
            },
          },
          versions: {
            orderBy: { number: 'desc' },
            take: 1,
          },
        },
      });

      if (!task) {
        throw new Error('Task not found');
      }

      // Get segments
      const segments = await this.prisma.segment.findMany({
        where: {
          document: {
            projectId: task.projectId,
            kind: 'TARGET',
            language: task.language,
          },
        },
        orderBy: { index: 'asc' },
      });

      if (segments.length === 0) {
        throw new Error('No segments found for this task');
      }

      // Look for the original source DOCX file
      const sourceDoc = task.project.documents.find(doc => doc.kind === 'SOURCE');
      if (!sourceDoc) {
        console.log('📦 No source document found');
        return null;
      }

      // Check if the source document is a DOCX file
      const originalFilename = sourceDoc.originalFileName || 'document.docx';
      
      // Use storagePath if available, otherwise construct the path
      let sourceFilePath: string;
      if (sourceDoc.storagePath) {
        sourceFilePath = sourceDoc.storagePath;
      } else {
        sourceFilePath = path.join(process.cwd(), 'storage', sourceDoc.id, originalFilename);
      }
      
      if (!fs.existsSync(sourceFilePath) || !originalFilename.toLowerCase().endsWith('.docx')) {
        console.log(`📦 Source document not found at: ${sourceFilePath}`);
        return null;
      }

      // Read the original DOCX file
      const originalDocxBuffer = fs.readFileSync(sourceFilePath);
      
      // Create translated segments array with both source and target for proper matching
      const translatedSegments = segments.map(segment => ({
        id: segment.id,
        sourceText: segment.sourceText || '',
        targetText: segment.targetText || ''
      }));

      // Export with original formatting preserved
      const exportedBuffer = await exportInstrumentedDocx(
        originalDocxBuffer,
        translatedSegments,
        exportType
      );

      // Generate filename
      const baseFilename = originalFilename.replace('.docx', '');
      const languageCode = task.language;
      const version = `v1`; // Default version
      let exportFilename: string;
      
      if (exportType === 'pure-text') {
        exportFilename = `${baseFilename}-${languageCode}-${version}.txt`;
      } else {
        exportFilename = `${baseFilename}-${languageCode}-${version}.docx`;
      }

      console.log(`📝 Exporting with original formatting preserved: ${exportFilename}`);
      return { buffer: exportedBuffer, filename: exportFilename };
    } catch (error) {
      console.error('Error exporting instrumented DOCX:', error);
      return null;
    }
  }

  /**
   * Check if a project has an instrumented DOCX
   */
  async hasInstrumentedDocx(projectId: string): Promise<boolean> {
    const status = this.getStatus();
    
    if (!status.available || !status.enabled) {
      return false;
    }

    try {
      // This would check the database for instrumented DOCX info
      // For now, return false to indicate standard export should be used
      return false;
    } catch (error) {
      console.error('Error checking for instrumented DOCX:', error);
      return false;
    }
  }

  /**
   * Get segment mappings for a project
   */
  async getSegmentMappings(projectId: string): Promise<SegmentMapping[]> {
    const status = this.getStatus();
    
    if (!status.available || !status.enabled) {
      return [];
    }

    try {
      // This would retrieve segment mappings from the database
      // For now, return empty array
      return [];
    } catch (error) {
      console.error('Error getting segment mappings:', error);
      return [];
    }
  }

  /**
   * Clean up instrumented files for a project
   */
  async cleanupInstrumentedFiles(projectId: string): Promise<void> {
    const status = this.getStatus();
    
    if (!status.available || !status.enabled) {
      return;
    }

    try {
      // This would clean up instrumented files
      // For now, just log that cleanup would happen
      console.log(`🗑️ Would clean up instrumented files for project ${projectId}`);
    } catch (error) {
      console.error('Error cleaning up instrumented files:', error);
      // Don't throw - this is cleanup, should be non-fatal
    }
  }
}
