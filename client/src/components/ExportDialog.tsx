import { useState } from 'react';
import { Download } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

interface ExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: (exportType: 'target-only' | 'both-languages' | 'pure-text') => void;
  targetLanguage: string;
  sourceLanguage?: string;
  isExporting?: boolean;
}

export default function ExportDialog({
  isOpen,
  onClose,
  onExport,
  targetLanguage,
  sourceLanguage = 'English',
  isExporting = false,
}: ExportDialogProps) {
  const [exportType, setExportType] = useState<'target-only' | 'both-languages' | 'pure-text'>('target-only');

  const handleExport = () => {
    onExport(exportType);
  };

  const getLanguageName = (code: string) => {
    const languageMap: Record<string, string> = {
      'en': 'English',
      'es': 'Spanish',
      'fr': 'French',
      'de': 'German',
      'it': 'Italian',
      'pt': 'Portuguese',
      'ru': 'Russian',
      'ja': 'Japanese',
      'ko': 'Korean',
      'zh': 'Chinese',
      'ar': 'Arabic',
      'hi': 'Hindi',
      'nl': 'Dutch',
      'sv': 'Swedish',
      'da': 'Danish',
      'no': 'Norwegian',
      'fi': 'Finnish',
      'pl': 'Polish',
      'th': 'Thai',
    };
    return languageMap[code] || code.toUpperCase();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className='max-w-md'>
        <DialogHeader>
          <DialogTitle className='text-xl font-semibold'>Export Options</DialogTitle>
        </DialogHeader>

        <div className='space-y-6'>
          <div className='space-y-4'>
            <Label className='text-base font-medium'>Select Export Format</Label>
            <RadioGroup value={exportType} onValueChange={(value: 'target-only' | 'both-languages' | 'pure-text') => setExportType(value)}>
              <div className={`flex items-center space-x-3 p-3 border-2 rounded-lg transition-all duration-200 ${
                exportType === 'target-only' 
                  ? 'bg-green-50 border-green-500 shadow-sm' 
                  : 'border-gray-200 hover:bg-gray-50 hover:border-gray-300'
              }`}>
                <RadioGroupItem value='target-only' id='target-only' />
                <div className='flex-1'>
                  <Label htmlFor='target-only' className='cursor-pointer'>
                    <div className='font-medium'>Target Language Only</div>
                    <div className='text-sm text-muted-foreground'>
                      Export only the translated text in {getLanguageName(targetLanguage)}
                    </div>
                  </Label>
                </div>
                <Badge variant='outline' className='bg-green-50 text-green-700 border-green-200'>
                  {getLanguageName(targetLanguage)}
                </Badge>
              </div>
              
              <div className={`flex items-center space-x-3 p-3 border-2 rounded-lg transition-all duration-200 ${
                exportType === 'pure-text' 
                  ? 'bg-green-50 border-green-500 shadow-sm' 
                  : 'border-gray-200 hover:bg-gray-50 hover:border-gray-300'
              }`}>
                <RadioGroupItem value='pure-text' id='pure-text' />
                <div className='flex-1'>
                  <Label htmlFor='pure-text' className='cursor-pointer'>
                    <div className='font-medium'>Pure Text (No Formatting)</div>
                    <div className='text-sm text-muted-foreground'>
                      Export as plain text file with no tables or formatting
                    </div>
                  </Label>
                </div>
                <Badge variant='outline' className='bg-blue-50 text-blue-700 border-blue-200'>
                  TXT
                </Badge>
              </div>
              
              <div className={`flex items-center space-x-3 p-3 border-2 rounded-lg transition-all duration-200 ${
                exportType === 'both-languages' 
                  ? 'bg-green-50 border-green-500 shadow-sm' 
                  : 'border-gray-200 hover:bg-gray-50 hover:border-gray-300'
              }`}>
                <RadioGroupItem value='both-languages' id='both-languages' />
                <div className='flex-1'>
                  <Label htmlFor='both-languages' className='cursor-pointer'>
                    <div className='font-medium'>Both Languages</div>
                    <div className='text-sm text-muted-foreground'>
                      Export source and target text side by side
                    </div>
                  </Label>
                </div>
                <div className='flex gap-1'>
                  <Badge variant='outline' className='bg-blue-50 text-blue-700 border-blue-200'>
                    {sourceLanguage}
                  </Badge>
                  <Badge variant='outline' className='bg-green-50 text-green-700 border-green-200'>
                    {getLanguageName(targetLanguage)}
                  </Badge>
                </div>
              </div>
            </RadioGroup>
          </div>

          <div className='flex justify-end space-x-3 pt-4'>
            <Button
              variant='outline'
              onClick={onClose}
              disabled={isExporting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleExport}
              disabled={isExporting}
              className='bg-blue-600 hover:bg-blue-700'
            >
              <Download className='h-4 w-4 mr-2' />
              {isExporting ? 'Exporting...' : 'Download'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
