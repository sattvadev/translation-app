import { Document, Packer, Paragraph, TextRun } from 'docx';

export class ExportService {
  async exportHtmlToDocx(htmlContent: string, fileName: string): Promise<Buffer> {
    try {
      console.log(`🔄 Converting HTML to DOCX: "${fileName}"`);
      
      // Convert HTML content to plain text (remove HTML tags)
      const plainText = htmlContent
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .trim();

      // Create a new document
      const doc = new Document({
        sections: [{
          properties: {},
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: `Exported: ${new Date().toLocaleString()}`,
                  bold: true,
                  size: 20,
                }),
              ],
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: plainText,
                  size: 24,
                }),
              ],
            }),
          ],
        }],
      });

      // Generate the DOCX buffer
      const docxBuffer = await Packer.toBuffer(doc);
      
      console.log(`✅ DOCX conversion successful: "${fileName}"`);
      return docxBuffer;
    } catch (error) {
      console.error('❌ Error converting HTML to DOCX:', error);
      throw new Error('Failed to convert HTML to DOCX');
    }
  }
}

export const exportService = new ExportService();
