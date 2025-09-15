# DOCX Instrumentation Module

This module provides advanced DOCX formatting preservation capabilities for the translation system.

## Features

- **Format Preservation**: Maintains original DOCX formatting, styles, tables, lists, headers/footers
- **Segment Binding**: Uses Word content controls (SDT) to bind translation segments
- **Custom XML**: Implements Custom XML parts for translation data storage
- **Non-Intrusive**: Completely separate from existing functionality
- **Graceful Degradation**: Works without dependencies, falls back to standard export

## Installation

To enable DOCX instrumentation features:

1. Install required dependencies:
```bash
npm install jszip fast-xml-parser
npm install --save-dev @types/jszip
```

2. Set environment variable:
```bash
export DOCX_INSTRUMENTATION_ENABLED=true
```

3. Restart the server

## Usage

### Check Status
```bash
curl http://localhost:3001/api/docx-instrumentation/status
```

### Get Requirements
```bash
curl http://localhost:3001/api/docx-instrumentation/requirements
```

### Health Check
```bash
curl http://localhost:3001/api/docx-instrumentation/health
```

### Get Feature Info
```bash
curl http://localhost:3001/api/docx-instrumentation/info
```

## How It Works

1. **Upload**: When a DOCX file is uploaded, it can be optionally instrumented with content controls
2. **Translation**: Segments are bound to Custom XML parts via content controls
3. **Export**: Only the Custom XML is updated with translations, preserving all formatting

## Architecture

- `index.ts` - Core instrumentation functions
- `integration.ts` - Optional integration points for existing routes
- `docxInstrumentationService.ts` - Service layer with graceful degradation
- `docxInstrumentation.ts` - API routes for status and requirements

## Benefits

- **Zero Impact**: Existing functionality remains unchanged
- **Optional**: Can be enabled/disabled without code changes
- **Robust**: Graceful fallback when dependencies are missing
- **Production Ready**: Comprehensive error handling and logging

## Testing

Run the instrumentation tests:
```bash
npm test -- docxInstrumentation.test.ts
```

## API Endpoints

### GET /api/docx-instrumentation/status
Returns the current status of DOCX instrumentation.

**Response:**
```json
{
  "docxInstrumentation": {
    "available": true,
    "enabled": true
  },
  "message": "DOCX instrumentation is available and enabled",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### GET /api/docx-instrumentation/requirements
Returns the requirements for enabling DOCX instrumentation.

**Response:**
```json
{
  "dependencies": [
    {
      "name": "jszip",
      "description": "JavaScript zip library for DOCX file manipulation",
      "installCommand": "npm install jszip",
      "version": "^3.10.1"
    }
  ],
  "environmentVariables": [
    {
      "name": "DOCX_INSTRUMENTATION_ENABLED",
      "value": "true",
      "description": "Enable DOCX instrumentation features",
      "required": true
    }
  ],
  "features": [
    "Preserve original DOCX formatting",
    "Segment-based translation updates",
    "Custom XML data binding",
    "Content control integration"
  ]
}
```

### GET /api/docx-instrumentation/health
Health check endpoint for DOCX instrumentation.

**Response:**
```json
{
  "status": "healthy",
  "available": true,
  "enabled": true,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### GET /api/docx-instrumentation/info
Detailed information about the DOCX instrumentation feature.

**Response:**
```json
{
  "name": "DOCX Instrumentation",
  "description": "Advanced DOCX formatting preservation for translation workflows",
  "version": "1.0.0",
  "status": {
    "available": true,
    "enabled": true
  },
  "capabilities": {
    "formatPreservation": true,
    "segmentBinding": true,
    "customXml": true,
    "contentControls": true
  },
  "supportedFeatures": [
    "Original formatting preservation",
    "Table cell text updates",
    "List item formatting",
    "Header and footer text",
    "Hyperlink preservation"
  ]
}
```

## Integration

### Optional Enhancement Functions

The module provides optional enhancement functions that can be called from existing routes:

```typescript
import { enhanceDocxExport, enhanceDocxUpload } from '../lib/docx-instrumentation/integration';

// In an existing export route
const enhancement = await enhanceDocxExport(taskId, exportType, prisma);
if (enhancement.enhanced) {
  // Use enhanced export
} else {
  // Use standard export
  console.log(`Enhancement not available: ${enhancement.reason}`);
}

// In an existing upload route
const uploadEnhancement = await enhanceDocxUpload(filePath, prisma);
if (uploadEnhancement.enhanced) {
  // Use instrumented DOCX
  console.log('DOCX instrumented:', uploadEnhancement.result);
} else {
  // Use standard processing
  console.log(`Instrumentation not available: ${uploadEnhancement.reason}`);
}
```

### Service Integration

```typescript
import { DocxInstrumentationService } from '../services/docxInstrumentationService';

const service = new DocxInstrumentationService(prisma);
const status = service.getStatus();

if (status.available && status.enabled) {
  // Use instrumentation features
  const result = await service.instrumentDocxFile(filePath);
  if (result) {
    console.log('DOCX instrumented successfully');
  }
} else {
  console.log(`Instrumentation not available: ${status.reason}`);
}
```

## Error Handling

The module provides comprehensive error handling:

- **Missing Dependencies**: Informative error messages when packages are not installed
- **Configuration Issues**: Clear messages about environment variable requirements
- **Processing Errors**: Graceful fallback to standard functionality
- **Invalid Inputs**: Robust handling of malformed DOCX files

## Future Enhancements

- Database integration for storing instrumented DOCX metadata
- Advanced content control types (dropdowns, checkboxes)
- Batch processing for multiple documents
- Integration with existing upload/export workflows
- Support for additional document formats
- Real-time collaboration features

## Troubleshooting

### Dependencies Not Available
```
Error: JSZip not available. Install jszip package to use DOCX instrumentation.
```
**Solution**: Install the required packages:
```bash
npm install jszip fast-xml-parser
```

### Feature Disabled
```
Error: DOCX instrumentation is not enabled or dependencies are not available.
```
**Solution**: Set the environment variable:
```bash
export DOCX_INSTRUMENTATION_ENABLED=true
```

### Health Check Failing
If the health check returns status 503, check:
1. Dependencies are installed
2. Environment variable is set
3. Server has been restarted

## Contributing

When contributing to this module:

1. Maintain backward compatibility
2. Add comprehensive tests
3. Update documentation
4. Ensure graceful degradation
5. Follow the existing error handling patterns

## License

This module is part of the TranslationHub project and follows the same license terms.
