import { Document, Packer, Paragraph, Table, TableRow, TableCell, TextRun, WidthType } from 'docx';
import * as mammoth from 'mammoth';

describe('DOCX Export/Import', () => {
  describe('DOCX Generation', () => {
    it('should generate a DOCX with proper table structure and segment markers', async () => {
      const mockSegments = [
        {
          id: 'segment-1',
          sourceText: 'Hello world',
          targetText: 'Hola mundo',
          index: 0,
        },
        {
          id: 'segment-2',
          sourceText: 'Good morning',
          targetText: 'Buenos días',
          index: 1,
        },
      ];

      // Create table rows for segments
      const tableRows = mockSegments.map((segment) => {
        return new TableRow({
          children: [
            new TableCell({
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: `SEG:${segment.id}`,
                      size: 20,
                      color: '666666',
                    }),
                  ],
                }),
                new Paragraph({
                  children: [
                    new TextRun({
                      text: segment.sourceText,
                      size: 24,
                    }),
                  ],
                }),
              ],
              width: {
                size: 50,
                type: WidthType.PERCENTAGE,
              },
            }),
            new TableCell({
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: segment.targetText || '',
                      size: 24,
                    }),
                  ],
                }),
              ],
              width: {
                size: 50,
                type: WidthType.PERCENTAGE,
              },
            }),
          ],
        });
      });

      // Create the document
      const doc = new Document({
        sections: [
          {
            properties: {},
            children: [
              new Table({
                width: {
                  size: 100,
                  type: WidthType.PERCENTAGE,
                },
                rows: [
                  new TableRow({
                    children: [
                      new TableCell({
                        children: [
                          new Paragraph({
                            children: [
                              new TextRun({
                                text: 'Source Text',
                                bold: true,
                                size: 24,
                              }),
                            ],
                          }),
                        ],
                        width: {
                          size: 50,
                          type: WidthType.PERCENTAGE,
                        },
                      }),
                      new TableCell({
                        children: [
                          new Paragraph({
                            children: [
                              new TextRun({
                                text: 'Target Text (Editable)',
                                bold: true,
                                size: 24,
                              }),
                            ],
                          }),
                        ],
                        width: {
                          size: 50,
                          type: WidthType.PERCENTAGE,
                        },
                      }),
                    ],
                  }),
                  ...tableRows,
                ],
              }),
            ],
          },
        ],
      });

      // Generate the DOCX buffer
      const buffer = await Packer.toBuffer(doc);
      
      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);
    });
  });

  describe('DOCX Parsing', () => {
    it('should parse DOCX and extract segment markers correctly', async () => {
      // Create a mock HTML representation of a DOCX table
      const mockHtml = `
        <table>
          <tr>
            <td>Source Text</td>
            <td>Target Text (Editable)</td>
          </tr>
          <tr>
            <td>SEG:segment-1<br>Hello world</td>
            <td>Hola mundo</td>
          </tr>
          <tr>
            <td>SEG:segment-2<br>Good morning</td>
            <td>Buenos días</td>
          </tr>
        </table>
      `;

      // Extract segment updates from the HTML
      const segmentUpdates: Array<{ segmentId: string; targetText: string }> = [];
      const warnings: string[] = [];

      // Parse HTML to find table rows with segment markers
      const tableRowRegex = /<tr[^>]*>.*?<\/tr>/gs;
      const tableRows = mockHtml.match(tableRowRegex) || [];

      for (const row of tableRows) {
        // Look for SEG: markers in the row (handle multiline)
        const segmentMarkerRegex = /SEG:([a-zA-Z0-9\-]+)/is;
        const markerMatch = row.match(segmentMarkerRegex);
        
        if (markerMatch) {
          const segmentId = markerMatch[1];
          
          // Extract text from the second column (target text)
          const cellRegex = /<td[^>]*>(.*?)<\/td>/gs;
          const cells = row.match(cellRegex) || [];
          
          if (cells.length >= 2) {
            // Get the second cell (target text)
            const targetCell = cells[1];
            // Remove HTML tags and decode entities
            const targetText = targetCell
              .replace(/<[^>]*>/g, '') // Remove HTML tags
              .replace(/&nbsp;/g, ' ') // Replace non-breaking spaces
              .replace(/&amp;/g, '&') // Decode ampersands
              .replace(/&lt;/g, '<') // Decode less than
              .replace(/&gt;/g, '>') // Decode greater than
              .replace(/&quot;/g, '"') // Decode quotes
              .trim();

            segmentUpdates.push({ segmentId, targetText });
          } else {
            warnings.push(`Row with segment ${segmentId} has unexpected structure`);
          }
        }
      }

      expect(segmentUpdates).toHaveLength(2);
      expect(segmentUpdates[0]).toEqual({
        segmentId: 'segment-1',
        targetText: 'Hola mundo',
      });
      expect(segmentUpdates[1]).toEqual({
        segmentId: 'segment-2',
        targetText: 'Buenos días',
      });
      expect(warnings).toHaveLength(0);
    });

    it('should handle missing segment markers gracefully', async () => {
      const mockHtml = `
        <table>
          <tr>
            <td>Source Text</td>
            <td>Target Text (Editable)</td>
          </tr>
          <tr>
            <td>Hello world</td>
            <td>Hola mundo</td>
          </tr>
          <tr>
            <td>SEG:segment-2<br>Good morning</td>
            <td>Buenos días</td>
          </tr>
        </table>
      `;

      const segmentUpdates: Array<{ segmentId: string; targetText: string }> = [];
      const warnings: string[] = [];

      const tableRowRegex = /<tr[^>]*>.*?<\/tr>/gs;
      const tableRows = mockHtml.match(tableRowRegex) || [];

      for (const row of tableRows) {
        const segmentMarkerRegex = /SEG:([a-zA-Z0-9\-]+)/is;
        const markerMatch = row.match(segmentMarkerRegex);
        
        if (markerMatch) {
          const segmentId = markerMatch[1];
          
          const cellRegex = /<td[^>]*>(.*?)<\/td>/gs;
          const cells = row.match(cellRegex) || [];
          
          if (cells.length >= 2) {
            const targetCell = cells[1];
            const targetText = targetCell
              .replace(/<[^>]*>/g, '')
              .replace(/&nbsp;/g, ' ')
              .replace(/&amp;/g, '&')
              .replace(/&lt;/g, '<')
              .replace(/&gt;/g, '>')
              .replace(/&quot;/g, '"')
              .trim();

            segmentUpdates.push({ segmentId, targetText });
          } else {
            warnings.push(`Row with segment ${segmentId} has unexpected structure`);
          }
        }
      }

      // Should only find one segment (the one with marker)
      expect(segmentUpdates).toHaveLength(1);
      expect(segmentUpdates[0]).toEqual({
        segmentId: 'segment-2',
        targetText: 'Buenos días',
      });
    });

    it('should handle malformed table rows with warnings', async () => {
      const mockHtml = `
        <table>
          <tr>
            <td>SEG:segment-1<br>Hello world</td>
            <!-- Missing second cell -->
          </tr>
          <tr>
            <td>SEG:segment-2<br>Good morning</td>
            <td>Buenos días</td>
          </tr>
        </table>
      `;

      const segmentUpdates: Array<{ segmentId: string; targetText: string }> = [];
      const warnings: string[] = [];

      const tableRowRegex = /<tr[^>]*>.*?<\/tr>/gs;
      const tableRows = mockHtml.match(tableRowRegex) || [];

      for (const row of tableRows) {
        const segmentMarkerRegex = /SEG:([a-zA-Z0-9\-]+)/is;
        const markerMatch = row.match(segmentMarkerRegex);
        
        if (markerMatch) {
          const segmentId = markerMatch[1];
          
          const cellRegex = /<td[^>]*>(.*?)<\/td>/gs;
          const cells = row.match(cellRegex) || [];
          
          if (cells.length >= 2) {
            const targetCell = cells[1];
            const targetText = targetCell
              .replace(/<[^>]*>/g, '')
              .replace(/&nbsp;/g, ' ')
              .replace(/&amp;/g, '&')
              .replace(/&lt;/g, '<')
              .replace(/&gt;/g, '>')
              .replace(/&quot;/g, '"')
              .trim();

            segmentUpdates.push({ segmentId, targetText });
          } else {
            warnings.push(`Row with segment ${segmentId} has unexpected structure`);
          }
        }
      }

      expect(segmentUpdates).toHaveLength(1);
      expect(segmentUpdates[0]).toEqual({
        segmentId: 'segment-2',
        targetText: 'Buenos días',
      });
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toBe('Row with segment segment-1 has unexpected structure');
    });

    it('should handle HTML entities correctly', async () => {
      const mockHtml = `
        <table>
          <tr>
            <td>SEG:segment-1<br>Hello &amp; welcome</td>
            <td>Hola &amp; bienvenido</td>
          </tr>
        </table>
      `;

      const segmentUpdates: Array<{ segmentId: string; targetText: string }> = [];

      const tableRowRegex = /<tr[^>]*>.*?<\/tr>/gs;
      const tableRows = mockHtml.match(tableRowRegex) || [];

      for (const row of tableRows) {
        const segmentMarkerRegex = /SEG:([a-zA-Z0-9\-]+)/is;
        const markerMatch = row.match(segmentMarkerRegex);
        
        if (markerMatch) {
          const segmentId = markerMatch[1];
          
          const cellRegex = /<td[^>]*>(.*?)<\/td>/gs;
          const cells = row.match(cellRegex) || [];
          
          if (cells.length >= 2) {
            const targetCell = cells[1];
            const targetText = targetCell
              .replace(/<[^>]*>/g, '')
              .replace(/&nbsp;/g, ' ')
              .replace(/&amp;/g, '&')
              .replace(/&lt;/g, '<')
              .replace(/&gt;/g, '>')
              .replace(/&quot;/g, '"')
              .trim();

            segmentUpdates.push({ segmentId, targetText });
          }
        }
      }

      expect(segmentUpdates).toHaveLength(1);
      expect(segmentUpdates[0]).toEqual({
        segmentId: 'segment-1',
        targetText: 'Hola & bienvenido',
      });
    });
  });
});
