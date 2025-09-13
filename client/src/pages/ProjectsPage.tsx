import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, FolderOpen, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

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
  const [formData, setFormData] = useState<CreateProjectRequest>({
    name: '',
    title: '',
  });
  const queryClient = useQueryClient();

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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setShowCreateForm(false);
      setFormData({ name: '', title: '' });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.title) {
      createProjectMutation.mutate(formData);
    }
  };

  const renderProjectCard = (project: any) => (
    <Link key={project.id} to={`/projects/${project.id}`} className='block'>
      <Card className='h-full hover:shadow-md transition-shadow'>
        <CardHeader>
          <div className='flex items-start justify-between'>
            <div className='space-y-1'>
              <CardTitle className='text-lg'>{project.title}</CardTitle>
              <CardDescription className='flex items-center gap-2'>
                <FolderOpen className='h-4 w-4' />
                {project.name}
              </CardDescription>
            </div>
            <Badge variant='secondary'>{project.taskCount} tasks</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className='flex items-center gap-2 text-sm text-muted-foreground'>
            <Calendar className='h-4 w-4' />
            {new Date(project.createdAt).toLocaleDateString()}
          </div>
        </CardContent>
      </Card>
    </Link>
  );

  return (
    <ListPage
      title='Projects'
      description='Manage your translation projects'
      primaryAction={
        <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
          <DialogTrigger asChild>
            <Button>
              <Plus className='h-4 w-4 mr-2' />
              Create Project
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Project</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className='space-y-4'>
              <div className='space-y-2'>
                <Label htmlFor='name'>Name</Label>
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
                <Label htmlFor='title'>Title</Label>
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
              <div className='flex justify-end space-x-2'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setShowCreateForm(false)}
                >
                  Cancel
                </Button>
                <Button
                  type='submit'
                  disabled={createProjectMutation.isPending}
                >
                  {createProjectMutation.isPending ? 'Creating...' : 'Create'}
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
          <Button onClick={() => setShowCreateForm(true)}>
            <Plus className='h-4 w-4 mr-2' />
            Create your first project
          </Button>
        ),
      }}
      gridLayout
    />
  );
}
