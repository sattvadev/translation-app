import express from 'express';
import { PrismaClient } from '@prisma/client';
import { createError } from '../middleware/errorHandler';
import { translationService } from '../services/translationService';
import { exportService } from '../services/exportService';

const router = express.Router();
const prisma = new PrismaClient();

// Get all content documents for a project
router.get('/projects/:projectId/content', async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { page = 1, limit = 10, search } = req.query;

    const where: any = {
      projectId,
    };

    if (search) {
      where.OR = [
        { title: { contains: search as string, mode: 'insensitive' } },
        { content: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const [documents, total] = await Promise.all([
      prisma.contentDocument.findMany({
        where,
        include: {
          _count: {
            select: { translations: true, versions: true }
          }
        },
        orderBy: { updatedAt: 'desc' },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
      }),
      prisma.contentDocument.count({ where })
    ]);

    res.json({
      documents,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get a specific content document
router.get('/content/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const document = await prisma.contentDocument.findUnique({
      where: { id },
      include: {
        translations: {
          orderBy: { createdAt: 'asc' }
        },
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 10
        }
      }
    });

    if (!document) {
      throw createError('Content document not found', 404);
    }

    res.json({ document });
  } catch (error) {
    next(error);
  }
});

// Create a new content document
router.post('/projects/:projectId/content', async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { title, content, language = 'en' } = req.body;
    const userId = 'system'; // TODO: Implement proper user authentication

    if (!title || !content) {
      throw createError('Title and content are required', 400);
    }

    const document = await prisma.contentDocument.create({
      data: {
        title,
        content,
        language,
        projectId,
        createdBy: userId,
      },
      include: {}
    });

    // Create initial version
    await prisma.contentVersion.create({
      data: {
        documentId: document.id,
        versionNumber: 1,
        content,
        changeSummary: 'Initial version',
        createdBy: userId,
      }
    });

    res.status(201).json({ document });
  } catch (error) {
    next(error);
  }
});

// Update a content document
router.put('/content/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, content, language, isPublished } = req.body;
    const userId = 'system'; // TODO: Implement proper user authentication

    const existingDocument = await prisma.contentDocument.findUnique({
      where: { id },
      include: { versions: true }
    });

    if (!existingDocument) {
      throw createError('Content document not found', 404);
    }

    const updateData: any = { updatedAt: new Date() };
    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = content;
    if (language !== undefined) updateData.language = language;
    if (isPublished !== undefined) updateData.isPublished = isPublished;

    const document = await prisma.contentDocument.update({
      where: { id },
      data: updateData,
      include: {}
    });

    // Create new version if content changed
    if (content !== undefined && content !== existingDocument.content) {
      const nextVersion = existingDocument.versions.length + 1;
      await prisma.contentVersion.create({
        data: {
          documentId: id,
          versionNumber: nextVersion,
          content,
          changeSummary: 'Content updated',
          createdBy: userId,
        }
      });
    }

    res.json({ document });
  } catch (error) {
    next(error);
  }
});

// Delete a content document
router.delete('/content/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const document = await prisma.contentDocument.findUnique({
      where: { id }
    });

    if (!document) {
      throw createError('Content document not found', 404);
    }

    await prisma.contentDocument.delete({
      where: { id }
    });

    res.json({ message: 'Content document deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// Add translation to content
router.post('/content/:id/translations', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { 
      sourceText, 
      targetText, 
      sourceLanguage, 
      targetLanguage, 
      positionStart, 
      positionEnd 
    } = req.body;
    const userId = 'system'; // TODO: Implement proper user authentication

    if (!sourceText || !targetText || !sourceLanguage || !targetLanguage) {
      throw createError('All translation fields are required', 400);
    }

    const document = await prisma.contentDocument.findUnique({
      where: { id }
    });

    if (!document) {
      throw createError('Content document not found', 404);
    }

    const translation = await prisma.contentTranslation.create({
      data: {
        documentId: id,
        sourceText,
        targetText,
        sourceLanguage,
        targetLanguage,
        positionStart: positionStart || 0,
        positionEnd: positionEnd || sourceText.length,
        createdBy: userId,
      }
    });

    res.status(201).json({ translation });
  } catch (error) {
    next(error);
  }
});

// Get translations for content
router.get('/content/:id/translations', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { targetLanguage } = req.query;

    const where: any = { documentId: id };
    if (targetLanguage) {
      where.targetLanguage = targetLanguage;
    }

    const translations = await prisma.contentTranslation.findMany({
      where,
      include: {},
      orderBy: { createdAt: 'asc' }
    });

    res.json({ translations });
  } catch (error) {
    next(error);
  }
});

// Export content as HTML
router.get('/content/:id/export/html', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { targetLanguage } = req.query;

    const document = await prisma.contentDocument.findUnique({
      where: { id },
      include: {
        translations: targetLanguage ? {
          where: { targetLanguage: targetLanguage as string }
        } : true
      }
    });

    if (!document) {
      throw createError('Content document not found', 404);
    }

    let content = document.content;
    
    // Apply translations if target language specified
    if (targetLanguage && document.translations.length > 0) {
      // Sort translations by position to avoid conflicts
      const sortedTranslations = document.translations.sort((a: any, b: any) => b.positionStart - a.positionStart);
      
      for (const translation of sortedTranslations) {
        if (translation.targetLanguage === targetLanguage) {
          // Simple text replacement (can be enhanced)
          content = content.replace(translation.sourceText, translation.targetText);
        }
      }
    }

    const html = `
<!DOCTYPE html>
<html lang="${targetLanguage || document.language}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${document.title}</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
        h1, h2, h3 { color: #333; }
        p { line-height: 1.6; }
    </style>
</head>
<body>
    <h1>${document.title}</h1>
    <div>${content}</div>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `attachment; filename="${document.title}.html"`);
    res.send(html);
  } catch (error) {
    next(error);
  }
});

// Export content as PDF
router.get('/content/:id/export/pdf', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { targetLanguage } = req.query;

    const document = await prisma.contentDocument.findUnique({
      where: { id },
      include: {
        translations: targetLanguage ? {
          where: { targetLanguage: targetLanguage as string }
        } : true
      }
    });

    if (!document) {
      throw createError('Content document not found', 404);
    }

    let content = document.content;
    
    // Apply translations if target language specified
    if (targetLanguage && document.translations.length > 0) {
      const sortedTranslations = document.translations.sort((a: any, b: any) => b.positionStart - a.positionStart);
      
      for (const translation of sortedTranslations) {
        if (translation.targetLanguage === targetLanguage) {
          content = content.replace(translation.sourceText, translation.targetText);
        }
      }
    }

    // For now, return HTML that can be converted to PDF by the client
    // In production, you'd use a library like puppeteer or pdfkit
    const htmlForPdf = `
<!DOCTYPE html>
<html lang="${targetLanguage || document.language}">
<head>
    <meta charset="UTF-8">
    <title>${document.title}</title>
    <style>
        @page { margin: 1in; }
        body { font-family: Arial, sans-serif; font-size: 12pt; line-height: 1.4; }
        h1 { font-size: 18pt; color: #333; margin-bottom: 12pt; }
        h2 { font-size: 14pt; color: #333; margin-bottom: 8pt; }
        h3 { font-size: 12pt; color: #333; margin-bottom: 6pt; }
        p { margin-bottom: 6pt; }
        ul, ol { margin-bottom: 6pt; }
    </style>
</head>
<body>
    <h1>${document.title}</h1>
    <div>${content}</div>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `attachment; filename="${document.title}.pdf.html"`);
    res.send(htmlForPdf);
  } catch (error) {
    next(error);
  }
});

// Export content as Word document
router.get('/content/:id/export/docx', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { targetLanguage } = req.query;

    const document = await prisma.contentDocument.findUnique({
      where: { id },
      include: {
        translations: targetLanguage ? {
          where: { targetLanguage: targetLanguage as string }
        } : true
      }
    });

    if (!document) {
      throw createError('Content document not found', 404);
    }

    let content = document.content;
    
    // Apply translations if target language specified
    if (targetLanguage && document.translations.length > 0) {
      const sortedTranslations = document.translations.sort((a: any, b: any) => b.positionStart - a.positionStart);
      
      for (const translation of sortedTranslations) {
        if (translation.targetLanguage === targetLanguage) {
          content = content.replace(translation.sourceText, translation.targetText);
        }
      }
    }

    // Create a simple Word document using HTML that Word can open
    const wordHtml = `
<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
    <meta charset="UTF-8">
    <meta name="ProgId" content="Word.Document">
    <meta name="Generator" content="Microsoft Word 15">
    <meta name="Originator" content="Microsoft Word 15">
    <title>${document.title}</title>
    <style>
        @page { margin: 1in; }
        body { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.15; }
        h1 { font-size: 18pt; color: #000; margin-bottom: 12pt; }
        h2 { font-size: 14pt; color: #000; margin-bottom: 8pt; }
        h3 { font-size: 12pt; color: #000; margin-bottom: 6pt; }
        p { margin-bottom: 6pt; }
        ul, ol { margin-bottom: 6pt; }
    </style>
</head>
<body>
    <h1>${document.title}</h1>
    <div>${content}</div>
</body>
</html>`;

    res.setHeader('Content-Type', 'application/msword');
    res.setHeader('Content-Disposition', `attachment; filename="${document.title}.doc"`);
    res.send(wordHtml);
  } catch (error) {
    next(error);
  }
});

// Delete a specific translation
router.delete('/translations/:translationId', async (req, res, next) => {
  try {
    const { translationId } = req.params;

    const translation = await prisma.contentTranslation.findUnique({
      where: { id: translationId }
    });

    if (!translation) {
      throw createError('Translation not found', 404);
    }

    await prisma.contentTranslation.delete({
      where: { id: translationId }
    });

    res.json({ message: 'Translation deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// Translation endpoint for content editor using Google Translate API
router.post('/translate', async (req, res, next) => {
  try {
    const { text, sourceLanguage, targetLanguage } = req.body;

    if (!text || !sourceLanguage || !targetLanguage) {
      throw createError('Text, sourceLanguage, and targetLanguage are required', 400);
    }

    console.log(`🔄 Content Editor Translation: "${text}" from ${sourceLanguage} to ${targetLanguage}`);

    // Use the real Google Translate API
    const result = await translationService.translateText(text, targetLanguage, sourceLanguage);

    if (!result.success) {
      throw createError(result.error || 'Translation failed', 500);
    }

    res.json({
      translatedText: result.translatedText,
      sourceText: text,
      sourceLanguage,
      targetLanguage,
      detectedLanguage: result.detectedLanguage,
    });
  } catch (error) {
    console.error('Translation error:', error);
    next(error);
  }
});

// Export HTML content to DOCX
router.post('/export/docx-from-html', async (req, res, next) => {
  try {
    const { htmlContent, fileName } = req.body;

    if (!htmlContent || !fileName) {
      throw createError('htmlContent and fileName are required', 400);
    }

    console.log(`🔄 Exporting HTML to DOCX: "${fileName}"`);
    const docxBuffer = await exportService.exportHtmlToDocx(htmlContent, fileName);
    console.log(`✅ DOCX export successful: "${fileName}"`);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}.docx"`);
    res.send(docxBuffer);
  } catch (error) {
    console.error('DOCX export API error:', error);
    next(createError('Failed to export DOCX', 500));
  }
});

export default router;
