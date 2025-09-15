import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  FileText,
  Plus,
  Upload,
  Users,
  Calendar,
  Globe,
  Edit,
  Save,
  X,
  PenTool,
} from 'lucide-react';
import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';

import {
  projectsApi,
  documentsApi,
  tasksApi,
  translationApi,
  activitiesApi,
} from '../api/client';
import ActivityTimeline from '../components/ActivityTimeline';
import GlossaryManager from '../components/GlossaryManager';
import LanguagePicker from '../components/LanguagePicker';
import LanguageFlag from '../components/LanguageFlag';
import {
  CreateSourceDocumentRequest,
  CreateTasksRequest,
  TranslateRequest,
} from '../types';

import { DetailPage } from '@/components/templates/detail-page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';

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

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  
  if (!id) {
    return <div>No project ID provided</div>;
  }
  const [showSourceForm, setShowSourceForm] = useState(false);
  const [showTasksForm, setShowTasksForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState({
    name: '',
    title: '',
  });
  const [sourceFormData, setSourceFormData] = useState<
    CreateSourceDocumentRequest & { file?: File }
  >({
    language: '',
    originalFileName: '',
    mode: 'paste',
    text: '',
  });
  const [tasksFormData, setTasksFormData] = useState<CreateTasksRequest>({
    languages: [],
  });
  const [newLanguage, setNewLanguage] = useState('');
  const [activeTab, setActiveTab] = useState<
    'overview' | 'activities' | 'glossary'
  >('overview');
  const [translationResults, setTranslationResults] = useState<
    Array<{
      language: string;
      success: boolean;
      error?: string;
      timestamp: string;
    }>
  >([]);
  const queryClient = useQueryClient();

  // Language options
  const languages = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'it', name: 'Italian' },
    { code: 'pt', name: 'Portuguese' },
    { code: 'ru', name: 'Russian' },
    { code: 'ja', name: 'Japanese' },
    { code: 'ko', name: 'Korean' },
    { code: 'zh', name: 'Chinese' },
    { code: 'ar', name: 'Arabic' },
    { code: 'hi', name: 'Hindi' },
    { code: 'auto', name: 'Auto-detect' },
  ];

  const {
    data: projectData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['project', id],
    queryFn: () => projectsApi.getById(id!),
    enabled: !!id,
  });

  const { data: activitiesData, isLoading: activitiesLoading } = useQuery({
    queryKey: ['activities', id],
    queryFn: () => activitiesApi.getByProject(id!),
    enabled: !!id && activeTab === 'activities',
  });

  const createSourceMutation = useMutation({
    mutationFn: (data: CreateSourceDocumentRequest & { file?: File }) => {
      console.log('🚀 Creating source document with data:', data);
      return documentsApi.createSource(id!, data, data.file);
    },
    onSuccess: (response) => {
      console.log('✅ Source document created successfully:', response);
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      setShowSourceForm(false);
      setSourceFormData({
        language: '',
        originalFileName: '',
        mode: 'paste',
        text: '',
      });
    },
    onError: (error) => {
      console.error('❌ Failed to create source document:', error);
    },
  });

  const createTasksMutation = useMutation({
    mutationFn: (data: CreateTasksRequest) => tasksApi.create(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      setShowTasksForm(false);
      setTasksFormData({ languages: [] });
    },
  });

  const updateProjectMutation = useMutation({
    mutationFn: (data: { name: string; title: string }) => 
      projectsApi.update(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setIsEditing(false);
      setEditFormData({ name: '', title: '' });
    },
    onError: (error) => {
      console.error('Failed to update project:', error);
    },
  });

  const translateMutation = useMutation({
    mutationFn: (data: TranslateRequest) => translationApi.translate(id!, data),
    onSuccess: response => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });

      // Update translation results
      const results = [
        ...response.results.map(result => ({
          language: result.language,
          success: true,
          timestamp: new Date().toLocaleTimeString(),
        })),
        ...response.errors.map(error => ({
          language: error.language,
          success: false,
          error: error.error,
          timestamp: new Date().toLocaleTimeString(),
        })),
      ];
      setTranslationResults(results);
    },
    onError: (error: any) => {
      console.error('Translation error:', error);
      setTranslationResults([
        {
          language: 'all',
          success: false,
          error: error.response?.data?.error || 'Translation failed',
          timestamp: new Date().toLocaleTimeString(),
        },
      ]);
    },
  });

  const handleSourceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('📝 Form submitted with data:', sourceFormData);

    // Check if language is selected
    if (!sourceFormData.language) {
      alert('Please select a source language before uploading.');
      return;
    }

    // Validate based on mode
    if (sourceFormData.mode === 'paste') {
      if (sourceFormData.text) {
        console.log('✅ Paste mode validation passed, submitting...');
        createSourceMutation.mutate(sourceFormData);
      } else {
        console.log('❌ Paste mode validation failed: text missing');
        alert('Please paste some text before uploading.');
      }
    } else if (
      sourceFormData.mode === 'txt' ||
      sourceFormData.mode === 'docx'
    ) {
      if (sourceFormData.file) {
        console.log('✅ File mode validation passed, submitting...');
        createSourceMutation.mutate(sourceFormData);
      } else {
        console.log('❌ File mode validation failed: file missing');
        alert('Please select a file before uploading.');
      }
    }
  };

  const handleTasksSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tasksFormData.languages.length > 0) {
      createTasksMutation.mutate(tasksFormData);
    }
  };

  const addLanguage = () => {
    if (newLanguage && !tasksFormData.languages.includes(newLanguage)) {
      setTasksFormData({
        ...tasksFormData,
        languages: [...tasksFormData.languages, newLanguage],
      });
      setNewLanguage('');
    }
  };

  const removeLanguage = (language: string) => {
    setTasksFormData({
      ...tasksFormData,
      languages: tasksFormData.languages.filter(l => l !== language),
    });
  };

  const handleTranslate = (sourceLanguage: string, destLanguages: string[]) => {
    translateMutation.mutate({
      sourceLanguage,
      destLanguages,
    });
  };

  const handleEditProject = () => {
    if (projectData?.project) {
      setEditFormData({
        name: projectData.project.name,
        title: projectData.project.title,
      });
      setIsEditing(true);
    }
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (editFormData.name && editFormData.title) {
      updateProjectMutation.mutate(editFormData);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditFormData({ name: '', title: '' });
  };

  if (isLoading)
    return <div className='text-center py-8'>Loading project...</div>;
  if (error)
    return (
      <div className='text-center py-8 text-red-600'>Error loading project</div>
    );
  if (!projectData)
    return <div className='text-center py-8'>Project not found</div>;

  const { project } = projectData;

  const breadcrumbs = [
    { label: 'Projects', href: '/' },
    { label: project.title, href: `/projects/${project.id}` },
  ];

  const metaItems = [
    {
      label: 'Created',
      value: new Date(project.createdAt).toLocaleDateString(),
      icon: Calendar,
    },
    { label: 'Tasks', value: (project.taskCount || 0).toString(), icon: FileText },
    { label: 'Name', value: project.name, icon: Globe },
  ];

  return (
    <>
      <DetailPage
        title={
          isEditing ? (
            <form onSubmit={handleSaveProject} className='flex items-center gap-2'>
              <Input
                value={editFormData.title}
                onChange={e => setEditFormData({ ...editFormData, title: e.target.value })}
                className='text-2xl font-bold border-none bg-transparent p-0 h-auto'
                required
              />
              <Button type='submit' size='sm' disabled={updateProjectMutation.isPending}>
                <Save className='h-4 w-4' />
              </Button>
              <Button type='button' size='sm' variant='outline' onClick={handleCancelEdit}>
                <X className='h-4 w-4' />
              </Button>
            </form>
          ) : (
            <div className='flex items-center gap-2'>
              <span>{project.title}</span>
              <Button size='sm' variant='ghost' onClick={handleEditProject}>
                <Edit className='h-4 w-4' />
              </Button>
            </div>
          )
        }
        description={
          isEditing ? (
            <Input
              value={editFormData.name}
              onChange={e => setEditFormData({ ...editFormData, name: e.target.value })}
              className='text-lg border-none bg-transparent p-0 h-auto'
              required
            />
          ) : (
            project.name
          )
        }
        breadcrumbs={breadcrumbs}
        metaItems={metaItems}
        secondaryActions={[
          {
            label: 'Content Editor',
            onClick: () => window.location.href = `/projects/${id}/content`,
            icon: PenTool,
            variant: 'outline',
          },
          {
            label: 'Add Source',
            onClick: () => setShowSourceForm(true),
            icon: Upload,
            variant: 'outline',
          },
          {
            label: 'Add Tasks',
            onClick: () => setShowTasksForm(true),
            icon: Plus,
          },
        ]}
      >
        <Tabs
          value={activeTab}
          onValueChange={value => setActiveTab(value as any)}
        >
          <TabsList>
            <TabsTrigger value='overview'>Overview</TabsTrigger>
            <TabsTrigger value='activities'>Activity Timeline</TabsTrigger>
            <TabsTrigger value='glossary'>Glossary</TabsTrigger>
          </TabsList>

          <TabsContent value='overview' className='space-y-6'>
            <div className='grid gap-6 lg:grid-cols-2'>
              {/* Source Documents */}
              <Card>
                <CardHeader>
                  <CardTitle>Source Documents</CardTitle>
                  <CardDescription>
                    {(project.documents || []).filter(doc => doc.kind === 'SOURCE')
                      .length === 0
                      ? 'No source documents yet'
                      : `${(project.documents || []).filter(doc => doc.kind === 'SOURCE').length} source document(s)`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {(project.documents || []).filter(doc => doc.kind === 'SOURCE')
                    .length === 0 ? (
                    <div className='text-center py-8 text-muted-foreground'>
                      <FileText className='h-12 w-12 mx-auto mb-4 opacity-50' />
                      <p>No source documents yet</p>
                    </div>
                  ) : (
                    <div className='space-y-3'>
                      {(project.documents || [])
                        .filter(doc => doc.kind === 'SOURCE')
                        .map(doc => (
                          <Card
                            key={doc.id}
                            className='border-l-4 border-l-green-500'
                          >
                            <CardHeader className='pb-3'>
                              <div className='flex justify-between items-start'>
                                <div>
                                  <CardTitle className='text-base'>
                                    {doc.originalFileName || 'Pasted Text'}
                                  </CardTitle>
                                  <CardDescription className='flex items-center gap-2'>
                                    <Globe className='h-4 w-4' />
                                    {doc.language}
                                  </CardDescription>
                                </div>
                                <Badge variant='secondary'>
                                  {new Date(doc.createdAt).toLocaleDateString()}
                                </Badge>
                              </div>
                            </CardHeader>
                            {doc.documentText && (
                              <CardContent className='pt-0'>
                                <div className='bg-muted p-3 rounded text-sm max-h-32 overflow-y-auto'>
                                  {doc.documentText.text
                                    .split('\n')
                                    .slice(0, 10)
                                    .join('\n')}
                                  {doc.documentText.text.split('\n').length >
                                    10 && (
                                    <span className='text-muted-foreground'>
                                      ...
                                    </span>
                                  )}
                                </div>
                              </CardContent>
                            )}
                          </Card>
                        ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Translation */}
              {(project.documents || []).some(
                doc => doc.kind === 'SOURCE' && doc.documentText
              ) && (
                <Card>
                  <CardHeader>
                    <CardTitle>Translation</CardTitle>
                    <CardDescription>
                      Generate translations for your source documents
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <LanguagePicker
                      onTranslate={handleTranslate}
                      isTranslating={translateMutation.isPending}
                      translationResults={translationResults}
                    />
                  </CardContent>
                </Card>
              )}

              {/* Tasks */}
              <Card className='lg:col-span-2'>
                <CardHeader>
                  <CardTitle>Tasks</CardTitle>
                  <CardDescription>
                    {(project.tasks || []).length === 0
                      ? 'No tasks yet'
                      : `${(project.tasks || []).length} task(s)`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {(project.tasks || []).length === 0 ? (
                    <div className='text-center py-8 text-muted-foreground'>
                      <Users className='h-12 w-12 mx-auto mb-4 opacity-50' />
                      <p>No tasks yet</p>
                    </div>
                  ) : (
                    <div className='space-y-2'>
                      {(project.tasks || []).map(task => (
                        <Link
                          key={task.id}
                          to={`/projects/${project.id}/tasks/${task.id}`}
                          className='block'
                        >
                          <Card className='hover:shadow-md transition-shadow'>
                            <CardContent className='p-4'>
                              <div className='flex justify-between items-center'>
                                <div className='flex items-center gap-3'>
                                  <LanguageFlag language={task.language} size="lg" showName={true} />
                                  <div>
                                    <p className='text-sm text-muted-foreground flex items-center gap-1'>
                                      <Users className='h-4 w-4' />
                                      {task.assignees.length} assignees
                                    </p>
                                  </div>
                                </div>
                                <Badge
                                  variant={getStatusInfo(task.status).variant}
                                  className={getStatusInfo(task.status).color}
                                >
                                  {getStatusInfo(task.status).label}
                                </Badge>
                              </div>
                            </CardContent>
                          </Card>
                        </Link>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value='activities'>
            <Card>
              <CardHeader>
                <CardTitle>Activity Timeline</CardTitle>
                <CardDescription>
                  Recent activity for this project
                </CardDescription>
              </CardHeader>
              <CardContent>
                {activitiesLoading ? (
                  <div className='text-center py-8'>
                    <p className='text-muted-foreground'>Loading activities...</p>
                  </div>
                ) : (
                  <ActivityTimeline
                    activities={activitiesData?.activities || []}
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value='glossary'>
            <Card>
              <CardHeader>
                <CardTitle>Glossary</CardTitle>
                <CardDescription>
                  Manage translation terms for this project
                </CardDescription>
              </CardHeader>
              <CardContent>
                <GlossaryManager projectId={id!} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DetailPage>

      {/* Source Document Dialog */}
      <Dialog open={showSourceForm} onOpenChange={setShowSourceForm}>
        <DialogContent className='max-w-2xl max-h-[90vh] overflow-y-auto'>
          <DialogHeader>
            <DialogTitle>Add Source Document</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSourceSubmit} className='space-y-6'>
            <div className='space-y-2'>
              <Label htmlFor='language'>Source Language *</Label>
              <Select 
                value={sourceFormData.language} 
                onValueChange={(value) =>
                  setSourceFormData({
                    ...sourceFormData,
                    language: value,
                  })
                }
                required
              >
                <SelectTrigger className={!sourceFormData.language ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select source language" />
                </SelectTrigger>
                <SelectContent>
                  {languages.map((lang) => (
                    <SelectItem key={lang.code} value={lang.code}>
                      {lang.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!sourceFormData.language && (
                <p className="text-sm text-red-500">Please select a source language</p>
              )}
            </div>

            <div className='space-y-2'>
              <Label>Input Method</Label>
              <div className='grid grid-cols-3 gap-2'>
                <Button
                  type='button'
                  variant={
                    sourceFormData.mode === 'paste' ? 'default' : 'outline'
                  }
                  onClick={() =>
                    setSourceFormData({ ...sourceFormData, mode: 'paste' })
                  }
                  className='h-auto p-3'
                >
                  📝 Paste Text
                </Button>
                <Button
                  type='button'
                  variant={
                    sourceFormData.mode === 'txt' ? 'default' : 'outline'
                  }
                  onClick={() =>
                    setSourceFormData({ ...sourceFormData, mode: 'txt' })
                  }
                  className='h-auto p-3'
                >
                  📄 TXT File
                </Button>
                <Button
                  type='button'
                  variant={
                    sourceFormData.mode === 'docx' ? 'default' : 'outline'
                  }
                  onClick={() =>
                    setSourceFormData({ ...sourceFormData, mode: 'docx' })
                  }
                  className='h-auto p-3'
                >
                  📋 DOCX File
                </Button>
              </div>
            </div>

            {sourceFormData.mode === 'paste' && (
              <div className='space-y-2'>
                <Label htmlFor='text'>Text Content *</Label>
                <Textarea
                  id='text'
                  value={sourceFormData.text || ''}
                  onChange={e =>
                    setSourceFormData({
                      ...sourceFormData,
                      text: e.target.value,
                    })
                  }
                  placeholder='Paste your text here...'
                  rows={8}
                  required
                  className={!sourceFormData.text ? 'border-red-500' : ''}
                />
                {!sourceFormData.text && (
                  <p className="text-sm text-red-500">Please paste some text</p>
                )}
              </div>
            )}

            {(sourceFormData.mode === 'txt' ||
              sourceFormData.mode === 'docx') && (
              <div className='space-y-2'>
                <Label htmlFor='file'>
                  Upload {sourceFormData.mode === 'txt' ? 'TXT' : 'DOCX'}{' '}
                  File *
                </Label>
                <Input
                  id='file'
                  type='file'
                  accept={sourceFormData.mode === 'txt' ? '.txt' : '.docx'}
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setSourceFormData({
                        ...sourceFormData,
                        originalFileName: file.name,
                        file: file,
                      });
                    }
                  }}
                  required
                  className={!sourceFormData.file ? 'border-red-500' : ''}
                />
                {sourceFormData.originalFileName && (
                  <p className='text-sm text-muted-foreground'>
                    Selected: {sourceFormData.originalFileName}
                  </p>
                )}
                {!sourceFormData.file && (
                  <p className="text-sm text-red-500">Please select a file</p>
                )}
              </div>
            )}

            <div className='flex justify-end space-x-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setShowSourceForm(false)}
              >
                Cancel
              </Button>
              <Button
                type='submit'
                disabled={createSourceMutation.isPending}
              >
                {createSourceMutation.isPending ? 'Uploading...' : 'Upload'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Tasks Dialog */}
      <Dialog open={showTasksForm} onOpenChange={setShowTasksForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Tasks</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleTasksSubmit} className='space-y-6'>
            <div className='space-y-2'>
              <Label htmlFor='languages'>Target Languages</Label>
              <div className='flex space-x-2'>
                <Select value={newLanguage} onValueChange={setNewLanguage}>
                  <SelectTrigger className='flex-1'>
                    <SelectValue placeholder="Select target language" />
                  </SelectTrigger>
                  <SelectContent>
                    {languages.filter(lang => lang.code !== 'auto').map((lang) => (
                      <SelectItem key={lang.code} value={lang.code}>
                        {lang.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type='button'
                  variant='outline'
                  onClick={addLanguage}
                  disabled={!newLanguage || tasksFormData.languages.includes(newLanguage)}
                >
                  Add
                </Button>
              </div>
              <div className='space-y-1'>
                {tasksFormData.languages.map(lang => (
                  <div
                    key={lang}
                    className='flex justify-between items-center p-2 bg-muted rounded'
                  >
                    <span>{lang}</span>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      onClick={() => removeLanguage(lang)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            </div>
            <div className='flex justify-end space-x-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setShowTasksForm(false)}
              >
                Cancel
              </Button>
              <Button
                type='submit'
                disabled={
                  createTasksMutation.isPending ||
                  tasksFormData.languages.length === 0
                }
              >
                {createTasksMutation.isPending
                  ? 'Creating...'
                  : 'Create Tasks'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}