import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MessageSquare,
  History,
  Download,
  Upload,
  Save,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'sonner';

import { tasksApi, segmentsApi, docxApi } from '../api/client';
import CommentsPanel from '../components/CommentsPanel';
import GlossaryHighlighter from '../components/GlossaryHighlighter';
import SegmentComments from '../components/SegmentComments';
import TranslationMemorySuggestions from '../components/TranslationMemorySuggestions';
import VersionsDrawer from '../components/VersionsDrawer';
import { TranslationMemoryMatch } from '../types';

import { EditorPage } from '@/components/templates/editor-page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';

export default function TaskDetail() {
  const { projectId, taskId } = useParams<{
    projectId: string;
    taskId: string;
  }>();
  const queryClient = useQueryClient();
  const [editingSegments, setEditingSegments] = useState<
    Record<string, string>
  >({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isVersionsDrawerOpen, setIsVersionsDrawerOpen] = useState(false);
  const [showCommentsPanel, setShowCommentsPanel] = useState(false);
  const [openSegmentComments, setOpenSegmentComments] = useState<string | null>(
    null
  );
  // For now, use a hardcoded current user - in a real app this would come from auth
  const currentUser = 'user@example.com';

  const {
    data: taskData,
    isLoading: taskLoading,
    error: taskError,
  } = useQuery({
    queryKey: ['task', projectId, taskId],
    queryFn: () => tasksApi.getById(projectId!, taskId!),
    enabled: !!projectId && !!taskId,
  });

  const {
    data: segmentsData,
    isLoading: segmentsLoading,
    error: segmentsError,
  } = useQuery({
    queryKey: ['segments', taskId],
    queryFn: () => segmentsApi.getByTask(taskId!, true), // Include translation memory
    enabled: !!taskId,
  });

  const updateSegmentMutation = useMutation({
    mutationFn: ({
      segmentId,
      targetText,
    }: {
      segmentId: string;
      targetText: string;
    }) => segmentsApi.update(taskId!, segmentId, { targetText }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['segments', taskId] });
      setHasUnsavedChanges(false);
    },
  });

  const saveAllMutation = useMutation({
    mutationFn: (segments: Array<{ id: string; targetText: string }>) =>
      segmentsApi.saveAll(taskId!, { segments }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['segments', taskId] });
      queryClient.invalidateQueries({ queryKey: ['versions', taskId] });
      setEditingSegments({});
      setHasUnsavedChanges(false);
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: (status: 'IN_REVIEW' | 'COMPLETE') =>
      tasksApi.update(projectId!, taskId!, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', projectId, taskId] });
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
    },
  });

  // DOCX Export mutation
  const exportDocxMutation = useMutation({
    mutationFn: () => docxApi.exportDocx(taskId!),
    onSuccess: blob => {
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `task-${taskId}-export.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success('DOCX exported successfully!');
    },
    onError: (error: any) => {
      toast.error(
        `Export failed: ${error.response?.data?.error || 'Unknown error'}`
      );
    },
  });

  // DOCX Import mutation
  const importDocxMutation = useMutation({
    mutationFn: (file: File) => docxApi.importDocx(taskId!, file),
    onSuccess: result => {
      queryClient.invalidateQueries({ queryKey: ['segments', taskId] });
      queryClient.invalidateQueries({ queryKey: ['versions', taskId] });

      let message = `Import successful! ${result.updatedSegments} segments updated.`;
      if (result.warnings && result.warnings.length > 0) {
        message += ` Warnings: ${result.warnings.join(', ')}`;
      }

      if (result.warnings && result.warnings.length > 0) {
        toast.warning(message);
      } else {
        toast.success(message);
      }
    },
    onError: (error: any) => {
      toast.error(
        `Import failed: ${error.response?.data?.error || 'Unknown error'}`
      );
    },
  });

  const handleMemorySuggestion = useCallback(
    (segmentId: string, suggestion: TranslationMemoryMatch) => {
      setEditingSegments(prev => ({
        ...prev,
        [segmentId]: suggestion.targetSegment,
      }));
      setHasUnsavedChanges(true);
      toast.success(
        `Applied translation memory suggestion (${Math.round(suggestion.similarity * 100)}% match)`
      );
    },
    []
  );

  const handleSegmentChange = useCallback(
    (segmentId: string, value: string) => {
      setEditingSegments(prev => ({ ...prev, [segmentId]: value }));
      setHasUnsavedChanges(true);
    },
    []
  );

  const handleSaveSegment = useCallback(
    (segmentId: string) => {
      const targetText = editingSegments[segmentId];
      if (targetText !== undefined) {
        updateSegmentMutation.mutate({ segmentId, targetText });
        setEditingSegments(prev => {
          const newState = { ...prev };
          delete newState[segmentId];
          return newState;
        });
      }
    },
    [editingSegments, updateSegmentMutation]
  );

  const handleSaveAll = useCallback(() => {
    const segmentsToSave = Object.entries(editingSegments).map(
      ([id, targetText]) => ({
        id,
        targetText,
      })
    );
    if (segmentsToSave.length > 0) {
      saveAllMutation.mutate(segmentsToSave);
    }
  }, [editingSegments, saveAllMutation]);

  const handleMarkInReview = useCallback(() => {
    updateTaskMutation.mutate('IN_REVIEW');
  }, [updateTaskMutation]);

  const handleMarkComplete = useCallback(() => {
    updateTaskMutation.mutate('COMPLETE');
  }, [updateTaskMutation]);

  const handleExportDocx = () => {
    exportDocxMutation.mutate();
  };

  const handleImportDocx = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (
        file.type !==
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ) {
        toast.error('Please select a valid DOCX file');
        return;
      }
      importDocxMutation.mutate(file);
    }
    // Reset the input
    event.target.value = '';
  };

  if (taskLoading || segmentsLoading) {
    return <div className='text-center py-8'>Loading task...</div>;
  }

  if (taskError || segmentsError) {
    return (
      <div className='text-center py-8 text-red-600'>
        Error loading task or segments
      </div>
    );
  }

  if (!taskData || !segmentsData) {
    return <div className='text-center py-8'>Task or segments not found</div>;
  }

  const { task } = taskData;
  const { segments } = segmentsData;

  const breadcrumbs = [
    { label: 'Projects', href: '/' },
    { label: 'Project', href: `/projects/${projectId}` },
    {
      label: `${task.language.toUpperCase()} Translation`,
      href: `/projects/${projectId}/tasks/${taskId}`,
    },
  ];

  const toolbarActions = (
    <div className='flex items-center gap-2'>
      {hasUnsavedChanges && (
        <Badge variant='outline' className='text-orange-600 border-orange-200'>
          <AlertCircle className='h-3 w-3 mr-1' />
          Unsaved changes
        </Badge>
      )}
      <Button
        variant='outline'
        size='sm'
        onClick={() => setIsVersionsDrawerOpen(true)}
      >
        <History className='h-4 w-4 mr-2' />
        Versions
      </Button>
      <Button
        variant='outline'
        size='sm'
        onClick={() => setShowCommentsPanel(!showCommentsPanel)}
      >
        <MessageSquare className='h-4 w-4 mr-2' />
        Comments
      </Button>
      <Button
        variant='outline'
        size='sm'
        onClick={handleExportDocx}
        disabled={exportDocxMutation.isPending}
      >
        <Download className='h-4 w-4 mr-2' />
        {exportDocxMutation.isPending ? 'Exporting...' : 'Export DOCX'}
      </Button>
      <Button variant='outline' size='sm' asChild>
        <label className='cursor-pointer'>
          <Upload className='h-4 w-4 mr-2' />
          {importDocxMutation.isPending ? 'Importing...' : 'Import DOCX'}
          <input
            type='file'
            accept='.docx'
            onChange={handleImportDocx}
            className='hidden'
            disabled={importDocxMutation.isPending}
          />
        </label>
      </Button>
      <Button
        size='sm'
        onClick={handleSaveAll}
        disabled={!hasUnsavedChanges || saveAllMutation.isPending}
      >
        <Save className='h-4 w-4 mr-2' />
        {saveAllMutation.isPending ? 'Saving...' : 'Save All'}
      </Button>
      {task.status === 'MT_DONE' && (
        <Button
          variant='default'
          size='sm'
          onClick={handleMarkInReview}
          disabled={updateTaskMutation.isPending}
        >
          <CheckCircle className='h-4 w-4 mr-2' />
          Mark In Review
        </Button>
      )}
      {task.status === 'IN_REVIEW' && (
        <Button
          variant='default'
          size='sm'
          onClick={handleMarkComplete}
          disabled={updateTaskMutation.isPending}
        >
          <CheckCircle className='h-4 w-4 mr-2' />
          Mark Complete
        </Button>
      )}
    </div>
  );

  return (
    <EditorPage
      title={`${task.language.toUpperCase()} Translation`}
      breadcrumbs={breadcrumbs}
      toolbarActions={toolbarActions}
      leftPane={
        <div className='space-y-4'>
          <div className='flex items-center justify-between'>
            <h2 className='text-lg font-semibold'>Source Text</h2>
            <Badge variant='secondary'>{segments.length} segments</Badge>
          </div>
          <div className='space-y-3'>
            {segments.map((segment, index) => (
              <Card key={segment.id}>
                <CardContent className='p-4'>
                  <div className='flex items-start space-x-3'>
                    <Badge variant='outline' className='flex-shrink-0'>
                      {index + 1}
                    </Badge>
                    <div className='flex-1 min-w-0'>
                      <GlossaryHighlighter
                        text={segment.sourceText}
                        projectId={projectId!}
                        language={taskData?.language || ''}
                        className='text-foreground leading-relaxed'
                      />
                    </div>
                    <Button
                      variant='ghost'
                      size='sm'
                      onClick={() => setOpenSegmentComments(segment.id)}
                    >
                      <MessageSquare className='h-4 w-4' />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      }
      rightPane={
        <div className='space-y-4'>
          <div className='flex items-center justify-between'>
            <h2 className='text-lg font-semibold'>Translation</h2>
            <div className='flex items-center gap-2'>
              <Badge variant='secondary'>
                {
                  segments.filter(s => s.targetText && s.targetText.trim())
                    .length
                }{' '}
                translated
              </Badge>
              {Object.keys(editingSegments).length > 0 && (
                <Badge variant='outline' className='text-orange-600'>
                  {Object.keys(editingSegments).length} pending
                </Badge>
              )}
            </div>
          </div>
          <div className='space-y-3'>
            {segments.map((segment, index) => {
              const isEditing = segment.id in editingSegments;
              const currentValue = isEditing
                ? editingSegments[segment.id]
                : segment.targetText || '';
              const hasChanges =
                isEditing && currentValue !== (segment.targetText || '');

              return (
                <Card key={segment.id}>
                  <CardContent className='p-4'>
                    <div className='flex items-start space-x-3'>
                      <Badge variant='outline' className='flex-shrink-0'>
                        {index + 1}
                      </Badge>
                      <div className='flex-1 min-w-0 relative'>
                        <Textarea
                          value={currentValue}
                          onChange={e =>
                            handleSegmentChange(segment.id, e.target.value)
                          }
                          className='min-h-[80px] resize-none'
                          placeholder='Enter translation...'
                        />

                        {/* Translation Memory Suggestions */}
                        {!currentValue && (
                          <TranslationMemorySuggestions
                            sourceText={segment.sourceText}
                            projectId={projectId!}
                            language={taskData?.language || ''}
                            onSelectSuggestion={suggestion =>
                              handleMemorySuggestion(segment.id, suggestion)
                            }
                            className='absolute top-full left-0 right-0 z-10'
                          />
                        )}

                        {hasChanges && (
                          <div className='mt-2 flex justify-end'>
                            <Button
                              size='sm'
                              onClick={() => handleSaveSegment(segment.id)}
                              disabled={updateSegmentMutation.isPending}
                            >
                              <Save className='h-3 w-3 mr-1' />
                              Save
                            </Button>
                          </div>
                        )}
                      </div>
                      <Button
                        variant='ghost'
                        size='sm'
                        onClick={() => setOpenSegmentComments(segment.id)}
                      >
                        <MessageSquare className='h-4 w-4' />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      }
      summary={
        <Card>
          <CardHeader>
            <CardTitle>Translation Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
              <div className='text-center'>
                <div className='text-2xl font-bold text-foreground'>
                  {segments.length}
                </div>
                <div className='text-sm text-muted-foreground'>
                  Total Segments
                </div>
              </div>
              <div className='text-center'>
                <div className='text-2xl font-bold text-blue-600'>
                  {
                    segments.filter(s => s.targetText && s.targetText.trim())
                      .length
                  }
                </div>
                <div className='text-sm text-muted-foreground'>Translated</div>
              </div>
              <div className='text-center'>
                <div className='text-2xl font-bold text-orange-600'>
                  {Object.keys(editingSegments).length}
                </div>
                <div className='text-sm text-muted-foreground'>
                  Pending Changes
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      }
    >
      {/* Comments Panel */}
      {showCommentsPanel && (
        <div className='mt-6'>
          <CommentsPanel taskId={taskId!} currentUser={currentUser} />
        </div>
      )}

      {/* Versions Drawer */}
      <VersionsDrawer
        taskId={taskId!}
        isOpen={isVersionsDrawerOpen}
        onClose={() => setIsVersionsDrawerOpen(false)}
      />

      {/* Segment Comments Modal */}
      {openSegmentComments && (
        <SegmentComments
          taskId={taskId!}
          segmentId={openSegmentComments}
          currentUser={currentUser}
          isOpen={!!openSegmentComments}
          onClose={() => setOpenSegmentComments(null)}
        />
      )}
    </EditorPage>
  );
}
