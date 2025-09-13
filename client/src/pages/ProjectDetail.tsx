import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  FileText,
  Plus,
  Upload,
  Users,
  Calendar,
  Globe,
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
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const [showSourceForm, setShowSourceForm] = useState(false);
  const [showTasksForm, setShowTasksForm] = useState(false);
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
    mutationFn: (data: CreateSourceDocumentRequest & { file?: File }) =>
      documentsApi.createSource(id!, data, data.file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      setShowSourceForm(false);
      setSourceFormData({
        language: '',
        originalFileName: '',
        mode: 'paste',
        text: '',
      });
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

    // Validate based on mode
    if (sourceFormData.mode === 'paste') {
      if (sourceFormData.language && sourceFormData.text) {
        createSourceMutation.mutate(sourceFormData);
      }
    } else if (
      sourceFormData.mode === 'txt' ||
      sourceFormData.mode === 'docx'
    ) {
      if (sourceFormData.language && sourceFormData.file) {
        createSourceMutation.mutate(sourceFormData);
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
    { label: 'Tasks', value: project.taskCount.toString(), icon: FileText },
    { label: 'Name', value: project.name, icon: Globe },
  ];

  return (
    <DetailPage
      title={project.title}
      description={project.name}
      breadcrumbs={breadcrumbs}
      metaItems={metaItems}
      actions={
        <div className='flex gap-2'>
          <Dialog open={showSourceForm} onOpenChange={setShowSourceForm}>
            <DialogTrigger asChild>
              <Button variant='outline'>
                <Upload className='h-4 w-4 mr-2' />
                Add Source
              </Button>
            </DialogTrigger>
            <DialogContent className='max-w-2xl max-h-[90vh] overflow-y-auto'>
              <DialogHeader>
                <DialogTitle>Add Source Document</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSourceSubmit} className='space-y-4'>
                <div className='space-y-2'>
                  <Label htmlFor='language'>Language</Label>
                  <Input
                    id='language'
                    value={sourceFormData.language}
                    onChange={e =>
                      setSourceFormData({
                        ...sourceFormData,
                        language: e.target.value,
                      })
                    }
                    placeholder='en'
                    required
                  />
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
                    <Label htmlFor='text'>Text Content</Label>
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
                    />
                  </div>
                )}

                {(sourceFormData.mode === 'txt' ||
                  sourceFormData.mode === 'docx') && (
                  <div className='space-y-2'>
                    <Label htmlFor='file'>
                      Upload {sourceFormData.mode === 'txt' ? 'TXT' : 'DOCX'}{' '}
                      File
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
                    />
                    {sourceFormData.originalFileName && (
                      <p className='text-sm text-muted-foreground'>
                        Selected: {sourceFormData.originalFileName}
                      </p>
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

          <Dialog open={showTasksForm} onOpenChange={setShowTasksForm}>
            <DialogTrigger asChild>
              <Button>
                <Plus className='h-4 w-4 mr-2' />
                Add Tasks
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Tasks</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleTasksSubmit} className='space-y-4'>
                <div className='space-y-2'>
                  <Label htmlFor='languages'>Languages</Label>
                  <div className='flex space-x-2'>
                    <Input
                      id='languages'
                      value={newLanguage}
                      onChange={e => setNewLanguage(e.target.value)}
                      placeholder='es'
                    />
                    <Button
                      type='button'
                      variant='outline'
                      onClick={addLanguage}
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
        </div>
      }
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
                  {project.documents.filter(doc => doc.kind === 'SOURCE')
                    .length === 0
                    ? 'No source documents yet'
                    : `${project.documents.filter(doc => doc.kind === 'SOURCE').length} source document(s)`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {project.documents.filter(doc => doc.kind === 'SOURCE')
                  .length === 0 ? (
                  <div className='text-center py-8 text-muted-foreground'>
                    <FileText className='h-12 w-12 mx-auto mb-4 opacity-50' />
                    <p>No source documents yet</p>
                  </div>
                ) : (
                  <div className='space-y-3'>
                    {project.documents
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
            {project.documents.some(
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
                  {project.tasks.length === 0
                    ? 'No tasks yet'
                    : `${project.tasks.length} task(s)`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {project.tasks.length === 0 ? (
                  <div className='text-center py-8 text-muted-foreground'>
                    <Users className='h-12 w-12 mx-auto mb-4 opacity-50' />
                    <p>No tasks yet</p>
                  </div>
                ) : (
                  <div className='space-y-2'>
                    {project.tasks.map(task => (
                      <Link
                        key={task.id}
                        to={`/projects/${project.id}/tasks/${task.id}`}
                        className='block'
                      >
                        <Card className='hover:shadow-md transition-shadow'>
                          <CardContent className='p-4'>
                            <div className='flex justify-between items-center'>
                              <div>
                                <p className='font-medium'>{task.language}</p>
                                <p className='text-sm text-muted-foreground flex items-center gap-1'>
                                  <Users className='h-4 w-4' />
                                  {task.assignees.length} assignees
                                </p>
                              </div>
                              <Badge
                                variant={
                                  task.status === 'NEW'
                                    ? 'secondary'
                                    : task.status === 'MT_DONE'
                                      ? 'default'
                                      : task.status === 'IN_REVIEW'
                                        ? 'default'
                                        : 'default'
                                }
                              >
                                {task.status}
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
  );
}
