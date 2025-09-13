import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectsApi, documentsApi, tasksApi, translationApi, activitiesApi } from '../api/client';
import { CreateSourceDocumentRequest, CreateTasksRequest, TranslateRequest } from '../types';
import LanguagePicker from '../components/LanguagePicker';
import ActivityTimeline from '../components/ActivityTimeline';
import GlossaryManager from '../components/GlossaryManager';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const [showSourceForm, setShowSourceForm] = useState(false);
  const [showTasksForm, setShowTasksForm] = useState(false);
  const [sourceFormData, setSourceFormData] = useState<CreateSourceDocumentRequest & { file?: File }>({
    language: '',
    originalFileName: '',
    mode: 'paste',
    text: '',
  });
  const [tasksFormData, setTasksFormData] = useState<CreateTasksRequest>({
    languages: [],
  });
  const [newLanguage, setNewLanguage] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'activities' | 'glossary'>('overview');
  const [translationResults, setTranslationResults] = useState<Array<{
    language: string;
    success: boolean;
    error?: string;
    timestamp: string;
  }>>([]);
  const queryClient = useQueryClient();

  const { data: projectData, isLoading, error } = useQuery({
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
    mutationFn: (data: CreateSourceDocumentRequest & { file?: File }) => documentsApi.createSource(id!, data, data.file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      setShowSourceForm(false);
      setSourceFormData({ language: '', originalFileName: '', mode: 'paste', text: '' });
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
    onSuccess: (response) => {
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
      setTranslationResults([{
        language: 'all',
        success: false,
        error: error.response?.data?.error || 'Translation failed',
        timestamp: new Date().toLocaleTimeString(),
      }]);
    },
  });

  const handleSourceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate based on mode
    if (sourceFormData.mode === 'paste') {
      if (sourceFormData.language && sourceFormData.text) {
        createSourceMutation.mutate(sourceFormData);
      }
    } else if (sourceFormData.mode === 'txt' || sourceFormData.mode === 'docx') {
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

  if (isLoading) return <div className="text-center py-8">Loading project...</div>;
  if (error) return <div className="text-center py-8 text-red-600">Error loading project</div>;
  if (!projectData) return <div className="text-center py-8">Project not found</div>;

  const { project } = projectData;

  return (
    <div>
      <div className="mb-8">
        <Link to="/" className="text-blue-600 hover:text-blue-800 mb-4 inline-block">
          ← Back to Projects
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">{project.title}</h1>
        <p className="text-gray-600 mt-2">{project.name}</p>
        <p className="text-sm text-gray-500 mt-2">
          Created: {new Date(project.createdAt).toLocaleDateString()}
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'overview'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('activities')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'activities'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Activity Timeline
          </button>
          <button
            onClick={() => setActiveTab('glossary')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'glossary'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Glossary
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid gap-8 lg:grid-cols-2">
        {/* Source Documents */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Source Documents</h2>
            <button
              onClick={() => setShowSourceForm(true)}
              className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
            >
              Add Source
            </button>
          </div>
          
          {project.documents.filter(doc => doc.kind === 'SOURCE').length === 0 ? (
            <p className="text-gray-500 text-sm">No source documents yet</p>
          ) : (
            <div className="space-y-3">
              {project.documents
                .filter(doc => doc.kind === 'SOURCE')
                .map((doc) => (
                  <div key={doc.id} className="p-4 bg-gray-50 rounded-lg border">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-medium text-gray-900">
                          {doc.originalFileName || 'Pasted Text'}
                        </p>
                        <p className="text-sm text-gray-600">Language: {doc.language}</p>
                      </div>
                      <span className="text-xs text-gray-500">
                        {new Date(doc.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {doc.documentText && (
                      <div className="mt-3">
                        <p className="text-xs text-gray-500 mb-1">Preview:</p>
                        <div className="bg-white p-3 rounded border text-sm text-gray-700 max-h-32 overflow-y-auto">
                          {doc.documentText.text.split('\n').slice(0, 10).join('\n')}
                          {doc.documentText.text.split('\n').length > 10 && (
                            <span className="text-gray-400">...</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Translation */}
        {project.documents.some(doc => doc.kind === 'SOURCE' && doc.documentText) && (
          <LanguagePicker
            onTranslate={handleTranslate}
            isTranslating={translateMutation.isPending}
            translationResults={translationResults}
          />
        )}

        {/* Tasks */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Tasks</h2>
            <button
              onClick={() => setShowTasksForm(true)}
              className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
            >
              Add Tasks
            </button>
          </div>
          
          {project.tasks.length === 0 ? (
            <p className="text-gray-500 text-sm">No tasks yet</p>
          ) : (
            <div className="space-y-2">
              {project.tasks.map((task) => (
                <Link
                  key={task.id}
                  to={`/projects/${project.id}/tasks/${task.id}`}
                  className="block p-3 bg-gray-50 rounded hover:bg-gray-100"
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">{task.language}</p>
                      <p className="text-sm text-gray-600">{task.assignees.length} assignees</p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs ${
                      task.status === 'NEW' ? 'bg-gray-200 text-gray-800' :
                      task.status === 'MT_DONE' ? 'bg-yellow-200 text-yellow-800' :
                      task.status === 'IN_REVIEW' ? 'bg-blue-200 text-blue-800' :
                      'bg-green-200 text-green-800'
                    }`}>
                      {task.status}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Source Document Form */}
      {showSourceForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold mb-4">Add Source Document</h2>
            <form onSubmit={handleSourceSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Language
                </label>
                <input
                  type="text"
                  value={sourceFormData.language}
                  onChange={(e) => setSourceFormData({ ...sourceFormData, language: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="en"
                  required
                />
              </div>

              {/* Input Mode Selection */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Input Method
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSourceFormData({ ...sourceFormData, mode: 'paste' })}
                    className={`p-3 border rounded-md text-sm ${
                      sourceFormData.mode === 'paste' 
                        ? 'border-green-500 bg-green-50 text-green-700' 
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    📝 Paste Text
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceFormData({ ...sourceFormData, mode: 'txt' })}
                    className={`p-3 border rounded-md text-sm ${
                      sourceFormData.mode === 'txt' 
                        ? 'border-green-500 bg-green-50 text-green-700' 
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    📄 TXT File
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceFormData({ ...sourceFormData, mode: 'docx' })}
                    className={`p-3 border rounded-md text-sm ${
                      sourceFormData.mode === 'docx' 
                        ? 'border-green-500 bg-green-50 text-green-700' 
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    📋 DOCX File
                  </button>
                </div>
              </div>

              {/* Paste Text Input */}
              {sourceFormData.mode === 'paste' && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Text Content
                  </label>
                  <textarea
                    value={sourceFormData.text || ''}
                    onChange={(e) => setSourceFormData({ ...sourceFormData, text: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Paste your text here..."
                    rows={8}
                    required
                  />
                </div>
              )}

              {/* File Upload Input */}
              {(sourceFormData.mode === 'txt' || sourceFormData.mode === 'docx') && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Upload {sourceFormData.mode === 'txt' ? 'TXT' : 'DOCX'} File
                  </label>
                  <input
                    type="file"
                    accept={sourceFormData.mode === 'txt' ? '.txt' : '.docx'}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setSourceFormData({ 
                          ...sourceFormData, 
                          originalFileName: file.name,
                          file: file 
                        });
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    required
                  />
                  {sourceFormData.originalFileName && (
                    <p className="text-sm text-gray-600 mt-1">
                      Selected: {sourceFormData.originalFileName}
                    </p>
                  )}
                </div>
              )}

              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowSourceForm(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createSourceMutation.isPending}
                  className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50"
                >
                  {createSourceMutation.isPending ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

        {/* Tasks Form */}
      {showTasksForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-96">
            <h2 className="text-xl font-semibold mb-4">Add Tasks</h2>
            <form onSubmit={handleTasksSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Languages
                </label>
                <div className="flex space-x-2 mb-2">
                  <input
                    type="text"
                    value={newLanguage}
                    onChange={(e) => setNewLanguage(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="es"
                  />
                  <button
                    type="button"
                    onClick={addLanguage}
                    className="bg-gray-600 text-white px-3 py-2 rounded-md hover:bg-gray-700"
                  >
                    Add
                  </button>
                </div>
                <div className="space-y-1">
                  {tasksFormData.languages.map((lang) => (
                    <div key={lang} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <span>{lang}</span>
                      <button
                        type="button"
                        onClick={() => removeLanguage(lang)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowTasksForm(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createTasksMutation.isPending || tasksFormData.languages.length === 0}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {createTasksMutation.isPending ? 'Creating...' : 'Create Tasks'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </div>
      )}

      {activeTab === 'activities' && (
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Activity Timeline</h2>
          {activitiesLoading ? (
            <div className="text-center py-8">
              <p className="text-gray-500">Loading activities...</p>
            </div>
          ) : (
            <ActivityTimeline activities={activitiesData?.activities || []} />
          )}
        </div>
      )}

      {activeTab === 'glossary' && (
        <div className="bg-white p-6 rounded-lg shadow">
          <GlossaryManager projectId={id!} />
        </div>
      )}
    </div>
  );
}
