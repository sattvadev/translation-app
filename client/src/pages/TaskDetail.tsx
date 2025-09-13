import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useCallback } from 'react';
import { tasksApi, segmentsApi, docxApi } from '../api/client';
import { Segment, TranslationMemoryMatch } from '../types';
import VersionsDrawer from '../components/VersionsDrawer';
import CommentsPanel from '../components/CommentsPanel';
import SegmentComments from '../components/SegmentComments';
import GlossaryHighlighter from '../components/GlossaryHighlighter';
import TranslationMemorySuggestions from '../components/TranslationMemorySuggestions';

export default function TaskDetail() {
  const { projectId, taskId } = useParams<{ projectId: string; taskId: string }>();
  const queryClient = useQueryClient();
  const [editingSegments, setEditingSegments] = useState<Record<string, string>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isVersionsDrawerOpen, setIsVersionsDrawerOpen] = useState(false);
  const [showCommentsPanel, setShowCommentsPanel] = useState(false);
  const [openSegmentComments, setOpenSegmentComments] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Array<{ id: string; message: string; type: 'success' | 'error' | 'warning' }>>([]);
  
  // For now, use a hardcoded current user - in a real app this would come from auth
  const currentUser = 'user@example.com';

  const { data: taskData, isLoading: taskLoading, error: taskError } = useQuery({
    queryKey: ['task', projectId, taskId],
    queryFn: () => tasksApi.getById(projectId!, taskId!),
    enabled: !!projectId && !!taskId,
  });

  const { data: segmentsData, isLoading: segmentsLoading, error: segmentsError } = useQuery({
    queryKey: ['segments', taskId],
    queryFn: () => segmentsApi.getByTask(taskId!, true), // Include translation memory
    enabled: !!taskId,
  });

  const updateSegmentMutation = useMutation({
    mutationFn: ({ segmentId, targetText }: { segmentId: string; targetText: string }) =>
      segmentsApi.update(taskId!, segmentId, { targetText }),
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
    onSuccess: (blob) => {
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `task-${taskId}-export.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      addToast('DOCX exported successfully!', 'success');
    },
    onError: (error: any) => {
      addToast(`Export failed: ${error.response?.data?.error || 'Unknown error'}`, 'error');
    },
  });

  // DOCX Import mutation
  const importDocxMutation = useMutation({
    mutationFn: (file: File) => docxApi.importDocx(taskId!, file),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['segments', taskId] });
      queryClient.invalidateQueries({ queryKey: ['versions', taskId] });
      
      let message = `Import successful! ${result.updatedSegments} segments updated.`;
      if (result.warnings && result.warnings.length > 0) {
        message += ` Warnings: ${result.warnings.join(', ')}`;
      }
      
      addToast(message, result.warnings && result.warnings.length > 0 ? 'warning' : 'success');
    },
    onError: (error: any) => {
      addToast(`Import failed: ${error.response?.data?.error || 'Unknown error'}`, 'error');
    },
  });

  // Toast management
  const addToast = useCallback((message: string, type: 'success' | 'error' | 'warning') => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id));
    }, 5000);
  }, []);

  const handleMemorySuggestion = useCallback((segmentId: string, suggestion: TranslationMemoryMatch) => {
    setEditingSegments(prev => ({
      ...prev,
      [segmentId]: suggestion.targetSegment,
    }));
    setHasUnsavedChanges(true);
    addToast(`Applied translation memory suggestion (${Math.round(suggestion.similarity * 100)}% match)`, 'success');
  }, [addToast]);

  const handleSegmentChange = useCallback((segmentId: string, value: string) => {
    setEditingSegments(prev => ({ ...prev, [segmentId]: value }));
    setHasUnsavedChanges(true);
  }, []);

  const handleSaveSegment = useCallback((segmentId: string) => {
    const targetText = editingSegments[segmentId];
    if (targetText !== undefined) {
      updateSegmentMutation.mutate({ segmentId, targetText });
      setEditingSegments(prev => {
        const newState = { ...prev };
        delete newState[segmentId];
        return newState;
      });
    }
  }, [editingSegments, updateSegmentMutation]);

  const handleSaveAll = useCallback(() => {
    const segmentsToSave = Object.entries(editingSegments).map(([id, targetText]) => ({
      id,
      targetText,
    }));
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
      if (file.type !== 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        addToast('Please select a valid DOCX file', 'error');
        return;
      }
      importDocxMutation.mutate(file);
    }
    // Reset the input
    event.target.value = '';
  };

  if (taskLoading || segmentsLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-8">Loading task...</div>
        </div>
      </div>
    );
  }

  if (taskError || segmentsError) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-8 text-red-600">Error loading task or segments</div>
        </div>
      </div>
    );
  }

  if (!taskData || !segmentsData) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-8">Task or segments not found</div>
        </div>
      </div>
    );
  }

  const { task } = taskData;
  const { segments, hasMisalignment } = segmentsData;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link 
            to={`/projects/${projectId}`} 
            className="text-blue-600 hover:text-blue-800 mb-4 inline-block"
          >
            ← Back to Project
          </Link>
          
          {/* Sticky Header */}
          <div className="bg-white rounded-lg shadow-sm border p-6 sticky top-4 z-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <h1 className="text-2xl font-bold text-gray-900">
                  {task.language.toUpperCase()} Translation
                </h1>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  task.status === 'NEW' ? 'bg-gray-200 text-gray-800' :
                  task.status === 'MT_DONE' ? 'bg-yellow-200 text-yellow-800' :
                  task.status === 'IN_REVIEW' ? 'bg-blue-200 text-blue-800' :
                  'bg-green-200 text-green-800'
                }`}>
                  {task.status}
                </span>
                {hasMisalignment && (
                  <span className="px-3 py-1 rounded-full text-sm font-medium bg-orange-200 text-orange-800">
                    ⚠️ Misalignment
                  </span>
                )}
              </div>
              
              <div className="flex items-center space-x-3">
                {hasUnsavedChanges && (
                  <span className="text-sm text-orange-600">Unsaved changes</span>
                )}
                <button
                  onClick={() => setIsVersionsDrawerOpen(true)}
                  className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
                >
                  Versions
                </button>
                <button
                  onClick={() => setShowCommentsPanel(!showCommentsPanel)}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  Comments
                </button>
                <button
                  onClick={handleExportDocx}
                  disabled={exportDocxMutation.isPending}
                  className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:opacity-50"
                >
                  {exportDocxMutation.isPending ? 'Exporting...' : '📄 Export DOCX'}
                </button>
                <label className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 cursor-pointer disabled:opacity-50">
                  {importDocxMutation.isPending ? 'Importing...' : '📤 Import DOCX'}
                  <input
                    type="file"
                    accept=".docx"
                    onChange={handleImportDocx}
                    className="hidden"
                    disabled={importDocxMutation.isPending}
                  />
                </label>
                <button
                  onClick={handleSaveAll}
                  disabled={!hasUnsavedChanges || saveAllMutation.isPending}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saveAllMutation.isPending ? 'Saving...' : 'Save All'}
                </button>
                {task.status === 'MT_DONE' && (
                  <button
                    onClick={handleMarkInReview}
                    disabled={updateTaskMutation.isPending}
                    className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 disabled:opacity-50"
                  >
                    Mark In Review
                  </button>
                )}
                {task.status === 'IN_REVIEW' && (
                  <button
                    onClick={handleMarkComplete}
                    disabled={updateTaskMutation.isPending}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
                  >
                    Mark Complete
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Source Segments (Left Column) */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Source Text</h2>
            <div className="space-y-3">
              {segments.map((segment, index) => (
                <div key={segment.id} className="bg-white rounded-lg border p-4">
                  <div className="flex items-start space-x-3">
                    <span className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-sm font-medium text-gray-600">
                      {index + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <GlossaryHighlighter
                        text={segment.sourceText}
                        projectId={projectId!}
                        language={taskData?.language || ''}
                        className="text-gray-900 leading-relaxed"
                      />
                    </div>
                    <button
                      onClick={() => setOpenSegmentComments(segment.id)}
                      className="flex-shrink-0 px-3 py-1 text-sm bg-gray-100 text-gray-600 rounded hover:bg-gray-200"
                    >
                      💬
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Target Segments (Right Column) */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Translation</h2>
            <div className="space-y-3">
              {segments.map((segment, index) => {
                const isEditing = segment.id in editingSegments;
                const currentValue = isEditing ? editingSegments[segment.id] : (segment.targetText || '');
                const hasChanges = isEditing && currentValue !== (segment.targetText || '');
                
                return (
                  <div key={segment.id} className="bg-white rounded-lg border p-4">
                    <div className="flex items-start space-x-3">
                      <span className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-sm font-medium text-blue-600">
                        {index + 1}
                      </span>
                      <div className="flex-1 min-w-0 relative">
                        <textarea
                          value={currentValue}
                          onChange={(e) => handleSegmentChange(segment.id, e.target.value)}
                          className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                          rows={Math.max(2, Math.ceil(segment.sourceText.length / 50))}
                          placeholder="Enter translation..."
                        />
                        
                        {/* Translation Memory Suggestions */}
                        {!currentValue && (
                          <TranslationMemorySuggestions
                            sourceText={segment.sourceText}
                            projectId={projectId!}
                            language={taskData?.language || ''}
                            onSelectSuggestion={(suggestion) => handleMemorySuggestion(segment.id, suggestion)}
                            className="absolute top-full left-0 right-0"
                          />
                        )}
                        
                        {hasChanges && (
                          <div className="mt-2 flex justify-end">
                            <button
                              onClick={() => handleSaveSegment(segment.id)}
                              disabled={updateSegmentMutation.isPending}
                              className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 disabled:opacity-50"
                            >
                              Save
                            </button>
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => setOpenSegmentComments(segment.id)}
                        className="flex-shrink-0 px-3 py-1 text-sm bg-gray-100 text-gray-600 rounded hover:bg-gray-200"
                      >
                        💬
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="mt-8 bg-white rounded-lg border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{segments.length}</div>
              <div className="text-sm text-gray-500">Total Segments</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {segments.filter(s => s.targetText && s.targetText.trim()).length}
              </div>
              <div className="text-sm text-gray-500">Translated</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {Object.keys(editingSegments).length}
              </div>
              <div className="text-sm text-gray-500">Pending Changes</div>
            </div>
          </div>
        </div>

        {/* Comments Panel */}
        {showCommentsPanel && (
          <div className="mt-6">
            <CommentsPanel
              taskId={taskId!}
              currentUser={currentUser}
            />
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

        {/* Toast Notifications */}
        <div className="fixed top-4 right-4 z-50 space-y-2">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`px-4 py-3 rounded-md shadow-lg max-w-sm ${
                toast.type === 'success'
                  ? 'bg-green-100 text-green-800 border border-green-200'
                  : toast.type === 'error'
                  ? 'bg-red-100 text-red-800 border border-red-200'
                  : 'bg-yellow-100 text-yellow-800 border border-yellow-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{toast.message}</span>
                <button
                  onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                  className="ml-2 text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}