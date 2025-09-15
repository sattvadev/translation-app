import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, CheckCircle, MessageSquare, Download, AlertCircle, BarChart3, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Link } from 'react-router-dom';

import { tasksApi, segmentsApi, docxApi } from '@/api/client';
import GlossaryHighlighter from '@/components/GlossaryHighlighter';
import SegmentDetailModal from '@/components/SegmentDetailModal';
import CommentsPanel from '@/components/CommentsPanel';
import ExportDialog from '@/components/ExportDialog';
import QualityTab from '@/components/QualityTab';
import QualityGate from '@/components/QualityGate';
import LanguageFlag from '@/components/LanguageFlag';

// Helper function to get user-friendly status info
const getStatusInfo = (status: string) => {
  const statusMap: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; color: string }> = {
    'NEW': { label: 'Ready', variant: 'secondary', color: 'bg-red-100 text-red-800 border-red-200' },
    'MT_DONE': { label: 'In Review', variant: 'outline', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
    'IN_REVIEW': { label: 'In Review', variant: 'outline', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
    'COMPLETE': { label: 'Complete', variant: 'default', color: 'bg-green-100 text-green-800 border-green-200' },
  };
  return statusMap[status] || { label: status, variant: 'secondary', color: 'bg-gray-100 text-gray-800 border-gray-200' };
};

// Helper function to get full language name
const getLanguageName = (langCode: string) => {
  const languageMap: Record<string, string> = {
    'en': 'English',
    'it': 'Italian', 
    'hi': 'Hindi',
    'es': 'Spanish',
    'fr': 'French',
    'de': 'German',
    'pt': 'Portuguese',
    'ru': 'Russian',
    'ja': 'Japanese',
    'ko': 'Korean',
    'zh': 'Chinese',
    'ar': 'Arabic',
    'nl': 'Dutch',
    'sv': 'Swedish',
    'no': 'Norwegian',
    'da': 'Danish',
    'fi': 'Finnish',
    'pl': 'Polish',
    'tr': 'Turkish',
    'th': 'Thai',
    'vi': 'Vietnamese',
    'id': 'Indonesian',
    'ms': 'Malay',
    'tl': 'Filipino',
    'uk': 'Ukrainian',
    'cs': 'Czech',
    'hu': 'Hungarian',
    'ro': 'Romanian',
    'bg': 'Bulgarian',
    'hr': 'Croatian',
    'sk': 'Slovak',
    'sl': 'Slovenian',
    'et': 'Estonian',
    'lv': 'Latvian',
    'lt': 'Lithuanian',
    'mt': 'Maltese',
    'cy': 'Welsh',
    'ga': 'Irish',
    'is': 'Icelandic',
    'mk': 'Macedonian',
    'sq': 'Albanian',
    'sr': 'Serbian',
    'bs': 'Bosnian',
    'me': 'Montenegrin',
    'ca': 'Catalan',
    'eu': 'Basque',
    'gl': 'Galician',
    'af': 'Afrikaans',
    'sw': 'Swahili',
    'am': 'Amharic',
    'az': 'Azerbaijani',
    'be': 'Belarusian',
    'bn': 'Bengali',
    'fa': 'Persian',
    'gu': 'Gujarati',
    'he': 'Hebrew',
    'ka': 'Georgian',
    'kk': 'Kazakh',
    'km': 'Khmer',
    'ky': 'Kyrgyz',
    'lo': 'Lao',
    'my': 'Burmese',
    'ne': 'Nepali',
    'si': 'Sinhala',
    'ta': 'Tamil',
    'te': 'Telugu',
    'ur': 'Urdu',
    'uz': 'Uzbek',
    'yo': 'Yoruba',
    'zu': 'Zulu',
  };
  return languageMap[langCode?.toLowerCase()] || langCode?.toUpperCase() || 'Translation';
};

export default function TaskDetail() {
  const { projectId, taskId } = useParams<{
    projectId: string;
    taskId: string;
  }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  // State management
  const [editingSegments, setEditingSegments] = useState<Record<string, string>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showCommentsPanel, setShowCommentsPanel] = useState(false);
  const [openSegmentModal, setOpenSegmentModal] = useState<string | null>(null);
  const [viewedSegments, setViewedSegments] = useState<Set<string>>(new Set());
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [activeTab, setActiveTab] = useState('translation');
  
  // For now, use a hardcoded current user - in a real app this would come from auth
  const currentUser = 'user@example.com';

  // Data fetching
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
    queryFn: () => segmentsApi.getByTask(taskId!, true),
    enabled: !!taskId,
  });

  // Fetch versions for the task
  const {
    data: versionsData,
    isLoading: versionsLoading,
    error: versionsError,
  } = useQuery({
    queryKey: ['versions', taskId],
    queryFn: () => segmentsApi.getVersions(taskId!),
    enabled: !!taskId,
  });

  // Mutations
  const updateSegmentMutation = useMutation({
    mutationFn: ({ segmentId, targetText }: { segmentId: string; targetText: string }) =>
      segmentsApi.update(taskId!, segmentId, { targetText }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['segments', taskId] });
      setHasUnsavedChanges(false);
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: (data: any) => tasksApi.update(projectId!, taskId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', projectId, taskId] });
    },
  });

  const exportDocxMutation = useMutation({
    mutationFn: ({ exportType }: { exportType: 'target-only' | 'both-languages' | 'pure-text' }) =>
      docxApi.exportDocx(taskId!, exportType),
    onSuccess: ({ blob, filename }) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: () => tasksApi.delete(projectId!, taskId!),
    onSuccess: () => {
      // Navigate back to project page after successful deletion
      navigate(`/projects/${projectId}`);
    },
  });

  // Loading and error states
  if (taskLoading || segmentsLoading || versionsLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading task...</p>
        </div>
      </div>
    );
  }

  if (taskError || segmentsError || versionsError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 mb-4">
            <AlertCircle className="h-12 w-12 mx-auto mb-2" />
            <h2 className="text-xl font-semibold">Error Loading Task</h2>
            <p className="text-sm text-muted-foreground mt-2">
              {taskError?.message || segmentsError?.message}
            </p>
          </div>
          <Button onClick={() => navigate('/')} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Projects
          </Button>
        </div>
      </div>
    );
  }

  if (!taskData || !segmentsData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Task Not Found</h2>
          <p className="text-muted-foreground mb-4">The requested task could not be found.</p>
          <Button onClick={() => navigate('/')} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Projects
          </Button>
        </div>
      </div>
    );
  }

  const { task } = taskData;
  const segments = segmentsData?.segments || [];

  if (!task || !task.id) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Invalid Task Data</h2>
          <p className="text-muted-foreground mb-4">The task data is invalid or corrupted.</p>
          <Button onClick={() => navigate('/')} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Projects
          </Button>
        </div>
      </div>
    );
  }

  // Event handlers
  const handleSegmentEdit = (segmentId: string, value: string) => {
    setEditingSegments(prev => ({ ...prev, [segmentId]: value }));
    setHasUnsavedChanges(true);
  };

  const handleSegmentSave = (segmentId: string) => {
    const value = editingSegments[segmentId];
    if (value !== undefined) {
      updateSegmentMutation.mutate({ segmentId, targetText: value });
      setEditingSegments(prev => {
        const newState = { ...prev };
        delete newState[segmentId];
        return newState;
      });
    }
  };

  const handleSegmentCancel = (segmentId: string) => {
    setEditingSegments(prev => {
      const newState = { ...prev };
      delete newState[segmentId];
      return newState;
    });
  };

  const handleSaveAll = () => {
    Object.entries(editingSegments).forEach(([segmentId, value]) => {
      updateSegmentMutation.mutate({ segmentId, targetText: value });
    });
    setEditingSegments({});
  };

  const handleMarkInReview = () => {
    updateTaskMutation.mutate({ status: 'IN_REVIEW' });
  };

  const handleMarkComplete = () => {
    updateTaskMutation.mutate({ status: 'COMPLETE' });
  };

  const handleOpenSegmentModal = (segmentId: string) => {
    setOpenSegmentModal(segmentId);
    setViewedSegments(prev => new Set([...prev, segmentId]));
  };

  const handleMemorySuggestion = (segmentId: string, suggestion: string) => {
    setEditingSegments(prev => ({ ...prev, [segmentId]: suggestion }));
    setHasUnsavedChanges(true);
  };

  const handleExportWithOptions = (exportType: 'target-only' | 'both-languages' | 'pure-text') => {
    exportDocxMutation.mutate({ exportType });
  };

  const breadcrumbs = [
    { label: 'Projects', href: '/' },
    { label: 'Project', href: `/projects/${projectId}` },
    {
      label: `${getLanguageName(task?.language || '')} Translation`,
      href: `/projects/${projectId}/tasks/${taskId}`,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-6">
          {/* Breadcrumbs */}
          <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-4">
            {breadcrumbs.map((breadcrumb, index) => (
              <React.Fragment key={breadcrumb.href}>
                {index === 0 ? (
                  <Link
                    to={breadcrumb.href}
                    className="flex items-center hover:text-foreground transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4 mr-1" />
                    {breadcrumb.label}
                  </Link>
                ) : (
                  <Link
                    to={breadcrumb.href}
                    className="hover:text-foreground transition-colors"
                  >
                    {breadcrumb.label}
                  </Link>
                )}
                {index < breadcrumbs.length - 1 && (
                  <span className="text-muted-foreground">/</span>
                )}
              </React.Fragment>
            ))}
          </nav>

          {/* Page Title and Actions */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div>
                <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
                  <LanguageFlag language={task?.language || 'en'} size="lg" showName={true} /> Translation
                </h1>
                <p className="text-muted-foreground mt-1">
                  {segments.length} segments • {Math.round(segments.reduce((acc, s) => acc + (s.sourceText?.length || 0), 0) / 1000)}k characters
                </p>
              </div>
            </div>
            
            {/* Toolbar Actions */}
            <div className="flex items-center gap-2">
              {hasUnsavedChanges && (
                <Badge variant="outline" className="text-orange-600 border-orange-200">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  Unsaved changes
                </Badge>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCommentsPanel(!showCommentsPanel)}
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Comments
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowExportDialog(true)}
              >
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSaveAll}
                disabled={!hasUnsavedChanges || updateSegmentMutation.isPending}
              >
                <Save className="h-4 w-4 mr-2" />
                {updateSegmentMutation.isPending ? 'Saving...' : 'Save All'}
              </Button>
              {task?.status === 'MT_DONE' && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleMarkInReview}
                  disabled={updateTaskMutation.isPending}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Mark In Review
                </Button>
              )}
              {task?.status === 'IN_REVIEW' && (
                <QualityGate
                  taskId={taskId!}
                  projectId={projectId!}
                  onComplete={handleMarkComplete}
                  disabled={updateTaskMutation.isPending}
                />
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDeleteDialog(true)}
                className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Task
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="translation" className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Translation
            </TabsTrigger>
            <TabsTrigger value="quality" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Quality
            </TabsTrigger>
          </TabsList>

          <TabsContent value="translation" className="mt-0">
            {/* Translation Interface */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {/* Source Text Column */}
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-foreground">Source Text</h2>
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary" className="px-3 py-1">
                      {segments.length} segments
                    </Badge>
                    <Badge variant="outline" className="px-3 py-1">
                      {Math.round(segments.reduce((acc, s) => acc + (s.sourceText?.length || 0), 0) / 1000)}k chars
                    </Badge>
                  </div>
                </div>
                
                <div className="space-y-4 max-h-[calc(100vh-300px)] overflow-y-auto pr-2 segment-scroll">
                  {segments.map((segment, index) => (
                    <Card key={segment.id} className="group hover:shadow-md transition-all duration-200 border-l-4 border-l-blue-500/20 hover:border-l-blue-500 relative">
                      <CardContent className="p-6">
                        <div className="flex items-start space-x-4">
                          <div className="flex flex-col items-center">
                            <Badge 
                              variant="outline" 
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium border-blue-200 ${
                                viewedSegments.has(segment.id) 
                                  ? 'bg-blue-100 text-blue-800 border-blue-300' 
                                  : 'bg-blue-50 text-blue-700'
                              }`}
                            >
                              {index + 1}
                            </Badge>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="bg-gray-50/50 rounded-lg p-4 border border-gray-100 min-h-[120px] flex items-start">
                              <GlossaryHighlighter
                                text={segment.sourceText}
                                projectId={projectId!}
                                language={task?.language || ''}
                                className="text-foreground leading-relaxed text-base"
                              />
                            </div>
                            <div className="mt-2 text-xs text-muted-foreground">
                              {segment.sourceText.length} characters
                            </div>
                          </div>
                        </div>
                        
                        {/* Open Button - Bottom Right */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenSegmentModal(segment.id)}
                          className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity h-8 px-3 text-xs"
                        >
                          Open
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Translation Column */}
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-foreground">Translation</h2>
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary" className="px-3 py-1">
                      {segments.filter(s => s.targetText && s.targetText.trim()).length} translated
                    </Badge>
                    {Object.keys(editingSegments).length > 0 && (
                      <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50 px-3 py-1">
                        {Object.keys(editingSegments).length} pending
                      </Badge>
                    )}
                  </div>
                </div>
                
                <div className="space-y-4 max-h-[calc(100vh-300px)] overflow-y-auto pr-2 segment-scroll">
                  {segments.map((segment, index) => {
                    const isEditing = segment.id in editingSegments;
                    const currentValue = isEditing ? editingSegments[segment.id] : segment.targetText || '';
                    const hasChanges = isEditing && currentValue !== (segment.targetText || '');

                    return (
                      <Card key={segment.id} className="group hover:shadow-md transition-all duration-200 border-l-4 border-l-green-500/20 hover:border-l-green-500">
                        <CardContent className="p-6">
                          <div className="flex items-start space-x-4">
                            <div className="flex flex-col items-center space-y-2">
                              <Badge variant="outline" className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium bg-green-50 text-green-700 border-green-200">
                                {index + 1}
                              </Badge>
                              {currentValue && (
                                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                              )}
                              {hasChanges && (
                                <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="bg-gray-50/50 rounded-lg p-4 border border-gray-100 min-h-[120px]">
                                {isEditing ? (
                                  <div className="space-y-3">
                                    <Textarea
                                      value={currentValue}
                                      onChange={(e) => handleSegmentEdit(segment.id, e.target.value)}
                                      className="min-h-[80px] resize-none border-0 bg-transparent p-0 text-base leading-relaxed focus-visible:ring-0"
                                      placeholder="Enter translation..."
                                    />
                                    <div className="flex items-center justify-between">
                                      <div className="text-xs text-muted-foreground">
                                        {currentValue.length} characters
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() => handleSegmentSave(segment.id)}
                                          disabled={!hasChanges || updateSegmentMutation.isPending}
                                          className="h-7 px-3 text-xs"
                                        >
                                          Save
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => handleSegmentCancel(segment.id)}
                                          className="h-7 px-3 text-xs"
                                        >
                                          Cancel
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="space-y-3">
                                    <div className="text-foreground leading-relaxed text-base min-h-[80px]">
                                      {currentValue || (
                                        <span className="text-muted-foreground italic">
                                          No translation yet. Click to edit.
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center justify-between">
                                      <div className="text-xs text-muted-foreground">
                                        {currentValue.length} characters
                                      </div>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleSegmentEdit(segment.id, currentValue)}
                                        className="opacity-0 group-hover:opacity-100 transition-opacity h-7 px-3 text-xs"
                                      >
                                        Edit
                                      </Button>
                                    </div>
                                  </div>
                                )}
                              </div>
                              
                              {/* Translation Memory */}
                              {(segment as any).memoryMatches && (segment as any).memoryMatches.length > 0 && (
                                <div className="mt-3 space-y-2">
                                  <div className="text-xs font-medium text-muted-foreground">
                                    Translation Memory:
                                  </div>
                                  {(segment as any).memoryMatches.map((match: any, matchIndex: number) => (
                                    <div
                                      key={matchIndex}
                                      className="bg-blue-50 border border-blue-200 rounded-lg p-3 cursor-pointer hover:bg-blue-100 transition-colors"
                                      onClick={() => handleMemorySuggestion(segment.id, match.targetText)}
                                    >
                                      <div className="text-sm text-blue-900 font-medium mb-1">
                                        {Math.round(match.score * 100)}% match
                                      </div>
                                      <GlossaryHighlighter
                                        text={match.targetText}
                                        projectId={projectId!}
                                        language={task?.language || ''}
                                        className="text-sm text-blue-800"
                                      />
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="quality" className="mt-0">
            <QualityTab
              taskId={`${projectId}/${taskId}`}
              versionId={versionsData?.versions?.[0]?.id || 'no-version'}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Modals and Panels */}
      {openSegmentModal && (
        <SegmentDetailModal
          isOpen={!!openSegmentModal}
          onClose={() => setOpenSegmentModal(null)}
          segment={segments.find(s => s.id === openSegmentModal) as any}
          onSaveTranslation={handleSegmentSave}
          currentUser={currentUser}
          projectId={projectId!}
          language={task?.language || ''}
        />
      )}

      {showCommentsPanel && (
        <CommentsPanel
          taskId={taskId!}
          currentUser={currentUser}
          projectId={projectId!}
          language={task?.language || ''}
        />
      )}

      <ExportDialog
        isOpen={showExportDialog}
        onClose={() => setShowExportDialog(false)}
        onExport={handleExportWithOptions}
        targetLanguage={task?.language || ''}
        sourceLanguage="English"
        isExporting={exportDocxMutation.isPending}
      />

      {/* Delete Task Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <Trash2 className="h-5 w-5" />
              Delete Task
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this {task?.language?.toUpperCase()} translation task? 
              This action cannot be undone and will permanently remove:
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li>All translation segments and their content</li>
              <li>All comments and feedback</li>
              <li>All evaluation results and quality scores</li>
              <li>All versions and change history</li>
              <li>All related documents and files</li>
            </ul>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDeleteDialog(false)}
              disabled={deleteTaskMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteTaskMutation.mutate()}
              disabled={deleteTaskMutation.isPending}
              className="flex items-center gap-2"
            >
              {deleteTaskMutation.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  Delete Task
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}