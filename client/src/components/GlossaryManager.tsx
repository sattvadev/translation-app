import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';

import { glossaryApi } from '../api/client';
import { GlossaryTerm, CreateGlossaryTermRequest } from '../types';

interface GlossaryManagerProps {
  projectId: string;
  language?: string;
}

export default function GlossaryManager({
  projectId,
  language,
}: GlossaryManagerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTerm, setEditingTerm] = useState<GlossaryTerm | null>(null);
  const [formData, setFormData] = useState<CreateGlossaryTermRequest>({
    sourceTerm: '',
    targetTerm: '',
    language: language || '',
  });

  const queryClient = useQueryClient();

  const { data: glossaryData, isLoading } = useQuery({
    queryKey: ['glossary', projectId, language],
    queryFn: () => glossaryApi.getByProject(projectId, language),
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateGlossaryTermRequest) =>
      glossaryApi.create(projectId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['glossary', projectId, language],
      });
      setShowAddForm(false);
      setFormData({ sourceTerm: '', targetTerm: '', language: language || '' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      glossaryApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['glossary', projectId, language],
      });
      setEditingTerm(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => glossaryApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['glossary', projectId, language],
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTerm) {
      updateMutation.mutate({
        id: editingTerm.id,
        data: {
          sourceTerm: formData.sourceTerm,
          targetTerm: formData.targetTerm,
        },
      });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (term: GlossaryTerm) => {
    setEditingTerm(term);
    setFormData({
      sourceTerm: term.sourceTerm,
      targetTerm: term.targetTerm,
      language: term.language,
    });
    setShowAddForm(true);
  };

  const handleCancel = () => {
    setShowAddForm(false);
    setEditingTerm(null);
    setFormData({ sourceTerm: '', targetTerm: '', language: language || '' });
  };

  if (isLoading) {
    return <div className='text-center py-8'>Loading glossary...</div>;
  }

  const terms = glossaryData?.terms || [];

  return (
    <div className='space-y-6'>
      <div className='flex justify-between items-center'>
        <h2 className='text-xl font-semibold'>Glossary Terms</h2>
        <button
          onClick={() => setShowAddForm(true)}
          className='bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700'
        >
          Add Term
        </button>
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <div className='bg-gray-50 p-4 rounded-lg'>
          <h3 className='text-lg font-medium mb-4'>
            {editingTerm ? 'Edit Term' : 'Add New Term'}
          </h3>
          <form onSubmit={handleSubmit} className='space-y-4'>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>
                Source Term
              </label>
              <input
                type='text'
                value={formData.sourceTerm}
                onChange={e =>
                  setFormData({ ...formData, sourceTerm: e.target.value })
                }
                className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                required
              />
            </div>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>
                Target Term
              </label>
              <input
                type='text'
                value={formData.targetTerm}
                onChange={e =>
                  setFormData({ ...formData, targetTerm: e.target.value })
                }
                className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                required
              />
            </div>
            {!language && (
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Language
                </label>
                <input
                  type='text'
                  value={formData.language}
                  onChange={e =>
                    setFormData({ ...formData, language: e.target.value })
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                  required
                />
              </div>
            )}
            <div className='flex space-x-2'>
              <button
                type='submit'
                disabled={createMutation.isPending || updateMutation.isPending}
                className='bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50'
              >
                {editingTerm ? 'Update' : 'Add'} Term
              </button>
              <button
                type='button'
                onClick={handleCancel}
                className='bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700'
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Terms List */}
      {terms.length === 0 ? (
        <div className='text-center py-8 text-gray-500'>
          <p>No glossary terms yet</p>
          <p className='text-sm'>
            Add terms to help with consistent translations
          </p>
        </div>
      ) : (
        <div className='space-y-2'>
          {terms.map(term => (
            <div
              key={term.id}
              className='flex items-center justify-between p-3 bg-white border rounded-lg'
            >
              <div className='flex-1'>
                <div className='flex items-center space-x-4'>
                  <span className='font-medium text-gray-900'>
                    {term.sourceTerm}
                  </span>
                  <span className='text-gray-400'>→</span>
                  <span className='text-gray-700'>{term.targetTerm}</span>
                  {term.language && (
                    <span className='text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded'>
                      {term.language}
                    </span>
                  )}
                </div>
                <div className='text-xs text-gray-500 mt-1'>
                  Created: {new Date(term.createdAt).toLocaleDateString()}
                </div>
              </div>
              <div className='flex space-x-2'>
                <button
                  onClick={() => handleEdit(term)}
                  className='text-blue-600 hover:text-blue-800 text-sm'
                >
                  Edit
                </button>
                <button
                  onClick={() => deleteMutation.mutate(term.id)}
                  disabled={deleteMutation.isPending}
                  className='text-red-600 hover:text-red-800 text-sm disabled:opacity-50'
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
