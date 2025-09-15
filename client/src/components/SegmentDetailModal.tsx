import { useState } from 'react';
import { Save, MessageSquare, Plus } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import GlossaryHighlighter from './GlossaryHighlighter';
import LanguageFlag from './LanguageFlag';

interface Segment {
  id: string;
  sourceText: string;
  targetText: string;
}

interface SegmentDetailModalProps {
  segment: Segment | undefined;
  isOpen: boolean;
  onClose: () => void;
  onSaveTranslation: (segmentId: string, translation: string) => void;
  currentUser: string;
  projectId: string;
  language: string;
}

export default function SegmentDetailModal({
  segment,
  isOpen,
  onClose,
  onSaveTranslation,
  currentUser,
  projectId,
  language,
}: SegmentDetailModalProps) {
  const [translation, setTranslation] = useState(segment?.targetText || '');
  const [newComment, setNewComment] = useState('');
  const [comments, setComments] = useState<Array<{
    id: string;
    text: string;
    author: string;
    timestamp: string;
  }>>([]);

  if (!segment) return null;

  const handleSave = () => {
    onSaveTranslation(segment.id, translation);
    onClose();
  };

  const handleAddComment = () => {
    if (newComment.trim()) {
      const comment = {
        id: Date.now().toString(),
        text: newComment.trim(),
        author: currentUser,
        timestamp: new Date().toLocaleString(),
      };
      setComments(prev => [...prev, comment]);
      setNewComment('');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className='max-w-4xl max-h-[90vh] overflow-y-auto'>
        <DialogHeader>
          <DialogTitle className='text-xl font-semibold'>
            Segment Details
          </DialogTitle>
        </DialogHeader>

        <div className='space-y-6'>
          {/* Source Text Section */}
          <Card>
            <CardHeader className='pb-3'>
              <div className='flex items-center justify-between'>
                <CardTitle className='text-lg text-blue-700 flex items-center gap-2'>
                  <LanguageFlag language="en" size="sm" showName={true} />
                </CardTitle>
                <Badge variant='outline' className='bg-blue-50 text-blue-700 border-blue-200'>
                  {segment.sourceText.length} characters
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className='bg-blue-50/50 rounded-lg p-4 border border-blue-100'>
                <GlossaryHighlighter
                  text={segment.sourceText}
                  projectId={projectId}
                  language={language}
                  className='text-foreground leading-relaxed text-base'
                />
              </div>
            </CardContent>
          </Card>

          {/* Translation Section */}
          <Card>
            <CardHeader className='pb-3'>
              <div className='flex items-center justify-between'>
                <CardTitle className='text-lg text-green-700 flex items-center gap-2'>
                  <LanguageFlag language={language} size="sm" showName={true} />
                </CardTitle>
                <Badge variant='outline' className='bg-green-50 text-green-700 border-green-200'>
                  {translation.length} characters
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className='space-y-4'>
                <Textarea
                  value={translation}
                  onChange={(e) => setTranslation(e.target.value)}
                  className='min-h-[200px] resize-none text-base leading-relaxed border-2 focus:border-green-500 transition-colors'
                  placeholder='Enter translation...'
                />
                <div className='flex justify-end'>
                  <Button
                    onClick={handleSave}
                    className='bg-green-600 hover:bg-green-700'
                    disabled={translation === segment.targetText}
                  >
                    <Save className='h-4 w-4 mr-2' />
                    Save Translation
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Comments Section */}
          <Card>
            <CardHeader className='pb-3'>
              <div className='flex items-center justify-between'>
                <CardTitle className='text-lg text-gray-700 flex items-center gap-2'>
                  <MessageSquare className='h-5 w-5' />
                  Comments
                </CardTitle>
                <Badge variant='outline' className='bg-gray-50 text-gray-700 border-gray-200'>
                  {comments.length} comments
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className='space-y-4'>
                {/* Add Comment Form */}
                <div className='space-y-3'>
                  <Label htmlFor='new-comment'>Add Comment</Label>
                  <div className='flex gap-2'>
                    <Input
                      id='new-comment'
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder='Add a comment about this segment...'
                      className='flex-1'
                    />
                    <Button
                      onClick={handleAddComment}
                      disabled={!newComment.trim()}
                      size='sm'
                    >
                      <Plus className='h-4 w-4 mr-1' />
                      Add
                    </Button>
                  </div>
                </div>

                {/* Comments List */}
                <div className='space-y-3'>
                  {comments.length === 0 ? (
                    <div className='text-center py-8 text-muted-foreground'>
                      <MessageSquare className='h-8 w-8 mx-auto mb-2 opacity-50' />
                      <p>No comments yet. Be the first to add one!</p>
                    </div>
                  ) : (
                    comments.map((comment) => (
                      <div
                        key={comment.id}
                        className='bg-gray-50 rounded-lg p-3 border border-gray-100'
                      >
                        <div className='flex items-center justify-between mb-2'>
                          <span className='text-sm font-medium text-gray-700'>
                            {comment.author}
                          </span>
                          <span className='text-xs text-muted-foreground'>
                            {comment.timestamp}
                          </span>
                        </div>
                        <p className='text-sm text-gray-600'>{comment.text}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}
