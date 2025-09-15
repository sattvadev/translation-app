import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, FolderOpen, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { projectsApi } from '../api/client';
import { CreateProjectRequest } from '../types';

import { ListPage } from '@/components/templates/list-page';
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

export default function ProjectsPage() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [formData, setFormData] = useState<CreateProjectRequest>({
    name: '',
    title: '',
  });
  const queryClient = useQueryClient();
  const navigate = useNavigate();


  const {
    data: projectsData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['projects'],
    queryFn: projectsApi.getAll,
  });

  const createProjectMutation = useMutation({
    mutationFn: projectsApi.create,
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setShowCreateForm(false);
      resetForm();
      
      // Navigate to the project dashboard
      navigate(`/projects/${response.project.id}`);
    },
    onError: (error) => {
      console.error('Error creating project:', error);
    },
  });

  const resetForm = () => {
    setFormData({ name: '', title: '' });
  };

  const deleteProjectMutation = useMutation({
    mutationFn: projectsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setShowDeleteDialog(false);
      setProjectToDelete(null);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.title) {
      createProjectMutation.mutate(formData);
    }
  };

  const handleDeleteClick = (projectId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setProjectToDelete(projectId);
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = () => {
    if (projectToDelete) {
      deleteProjectMutation.mutate(projectToDelete);
    }
  };

  const renderProjectCard = (project: any) => (
    <div key={project.id} className='relative group'>
      <Link to={`/projects/${project.id}`} className='block'>
        <div className='h-full p-6 bg-white border-2 border-blue-200 rounded-xl shadow-lg hover:shadow-xl hover:shadow-blue-500/20 transition-all duration-300 group-hover:border-blue-400'>
          <div className='flex items-start justify-between mb-4'>
            <div className='space-y-2'>
              <div className='flex items-center gap-3'>
                <div className='h-12 w-12 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg'>
                  <FolderOpen className='h-6 w-6 text-white' />
                </div>
                <div>
                  <h3 className='text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors'>{project.title}</h3>
                  <p className='text-sm text-gray-600'>{project.name}</p>
                </div>
              </div>
            </div>
            <div className='flex items-center gap-2'>
              <span className='px-4 py-2 bg-blue-100 text-blue-700 text-sm font-bold rounded-full border border-blue-200'>
                {project.taskCount} tasks
              </span>
              <button
                onClick={(e) => handleDeleteClick(project.id, e)}
                className='p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100'
                title='Delete project'
              >
                <Trash2 className='h-4 w-4' />
              </button>
            </div>
          </div>
          <div className='flex items-center gap-2 text-sm text-gray-500'>
            <Calendar className='h-4 w-4' />
            Created {new Date(project.createdAt).toLocaleDateString()}
          </div>
        </div>
      </Link>
    </div>
  );

  return (
    <>
      <ListPage
      title='Projects'
      description='Manage your translation projects'
      primaryAction={
        <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
          <DialogTrigger asChild>
            <button className='inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold text-lg rounded-xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105'>
              <Plus className='h-5 w-5' />
              Create Project
            </button>
          </DialogTrigger>
          <DialogContent className='max-w-md'>
            <DialogHeader>
              <DialogTitle>Create New Project</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className='space-y-6'>
              {/* Project Basic Info */}
              <div className='space-y-4'>
                <div className='space-y-2'>
                  <Label htmlFor='name'>Project Name</Label>
                  <Input
                    id='name'
                    value={formData.name}
                    onChange={e =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder='project-name'
                    required
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='title'>Project Title</Label>
                  <Input
                    id='title'
                    value={formData.title}
                    onChange={e =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    placeholder='Project Title'
                    required
                  />
                </div>
              </div>

              <div className='flex justify-end space-x-3 pt-4'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => {
                    setShowCreateForm(false);
                    resetForm();
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type='submit'
                  disabled={createProjectMutation.isPending || !formData.name || !formData.title}
                >
                  {createProjectMutation.isPending ? 'Creating...' : 'Create Project'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      }
      data={projectsData?.projects || []}
      isLoading={isLoading}
      error={error}
      renderItem={renderProjectCard}
      emptyState={{
        title: 'No projects yet',
        description: 'Get started by creating your first translation project',
        action: (
          <button 
            onClick={() => setShowCreateForm(true)}
            className='inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold text-lg rounded-xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105'
          >
            <Plus className='h-5 w-5' />
            Create your first project
          </button>
        ),
      }}
      gridLayout
    />

    {/* Delete Confirmation Dialog */}
    <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Project</DialogTitle>
        </DialogHeader>
        <div className='space-y-4'>
          <p className='text-gray-600'>
            Are you sure you want to delete this project? This action cannot be undone and will permanently remove all project data, including documents, tasks, and translations.
          </p>
          <div className='flex justify-end space-x-2'>
            <Button
              variant='outline'
              onClick={() => setShowDeleteDialog(false)}
              disabled={deleteProjectMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant='destructive'
              onClick={handleDeleteConfirm}
              disabled={deleteProjectMutation.isPending}
            >
              {deleteProjectMutation.isPending ? 'Deleting...' : 'Delete Project'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}
