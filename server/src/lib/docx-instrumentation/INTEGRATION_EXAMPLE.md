# DOCX Instrumentation Integration Example

This document shows how to integrate DOCX instrumentation into existing routes without breaking current functionality.

## Example: Enhancing Existing Export Route

Here's how you could enhance an existing DOCX export route:

```typescript
// In your existing export route (e.g., segments.ts)
import { enhanceDocxExport } from '../lib/docx-instrumentation/integration';

router.get('/:id/export/docx', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { id: taskId } = req.params;
    const { type = 'both-languages' } = req.query;

    // ... existing code to get task and segments ...

    // OPTIONAL: Try enhanced export first
    const enhancement = await enhanceDocxExport(taskId, type, prisma);
    
    if (enhancement.enhanced) {
      console.log('📄 Using enhanced DOCX export with instrumentation');
      // The enhancement would handle the export internally
      // For now, it returns null, so we fall through to standard export
    } else {
      console.log(`📄 Using standard export: ${enhancement.reason}`);
    }

    // ... existing standard export code continues unchanged ...
    
    // Generate the DOCX buffer
    const buffer = await Packer.toBuffer(doc);
    
    // Set headers for download
    const fileName = `${task.project.name}-${task.language}-v${nextVersionNumber}.docx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', buffer.length);

    res.send(buffer);
  } catch (error) {
    next(error);
  }
});
```

## Example: Enhancing Existing Upload Route

Here's how you could enhance an existing upload route:

```typescript
// In your existing upload route (e.g., projects.ts)
import { enhanceDocxUpload } from '../lib/docx-instrumentation/integration';

router.post('/:id/documents/source', upload.single('file'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { id } = req.params;
    const { language, text, mode } = req.body;

    // ... existing validation code ...

    if (mode === 'docx' && req.file) {
      const filePath = req.file.path;
      
      // ... existing file processing ...

      // OPTIONAL: Try to instrument the DOCX
      const uploadEnhancement = await enhanceDocxUpload(filePath, prisma);
      
      if (uploadEnhancement.enhanced) {
        console.log('📄 DOCX instrumented successfully');
        console.log('📄 Instrumented file:', uploadEnhancement.result.instrumentedPath);
        console.log('📄 Segment mappings:', uploadEnhancement.result.mappings.length);
        
        // You could store the instrumentation data in the database here
        // documentData.instrumentedPath = uploadEnhancement.result.instrumentedPath;
        // documentData.segmentMappings = JSON.stringify(uploadEnhancement.result.mappings);
      } else {
        console.log(`📄 Standard DOCX processing: ${uploadEnhancement.reason}`);
      }

      // ... existing text extraction continues unchanged ...
    }

    // ... rest of existing code unchanged ...
  } catch (error) {
    next(error);
  }
});
```

## Example: Service Integration

Here's how to use the service directly:

```typescript
import { DocxInstrumentationService } from '../services/docxInstrumentationService';

// In your route handler
const service = new DocxInstrumentationService(prisma);
const status = service.getStatus();

console.log('DOCX Instrumentation Status:', status);

if (status.available && status.enabled) {
  // Check if project has instrumented DOCX
  const hasInstrumented = await service.hasInstrumentedDocx(projectId);
  
  if (hasInstrumented) {
    // Use instrumented export
    const result = await service.exportWithTranslations(taskId, 'both-languages');
    if (result) {
      // Send the instrumented DOCX
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      res.send(result.buffer);
      return;
    }
  }
}

// Fall back to standard export
// ... existing export code ...
```

## Key Benefits of This Approach

1. **Zero Breaking Changes**: Existing functionality works exactly as before
2. **Optional Enhancement**: Only adds value when dependencies are available
3. **Graceful Degradation**: Clear messages when features aren't available
4. **Easy Integration**: Simple function calls that return enhancement status
5. **Future-Proof**: Easy to extend when full integration is ready

## Testing the Integration

You can test the integration without installing dependencies:

```bash
# Check status (should show dependencies not available)
curl http://localhost:3001/api/docx-instrumentation/status

# Check requirements
curl http://localhost:3001/api/docx-instrumentation/requirements

# Test health check
curl http://localhost:3001/api/docx-instrumentation/health
```

## Next Steps

When you're ready to fully enable the feature:

1. Install dependencies: `npm install jszip fast-xml-parser`
2. Set environment variable: `export DOCX_INSTRUMENTATION_ENABLED=true`
3. Restart the server
4. Test the status endpoint to confirm it's enabled
5. Optionally integrate the enhancement functions into existing routes

The system is designed to be completely additive - it enhances capabilities when available but never interferes with existing functionality.
