import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';

import { commentsApi } from '../api/client';
import { Comment, CommentWithReplies, CreateCommentRequest } from '../types';

interface SegmentCommentsProps {
  taskId: string;
  segmentId: string;
  currentUser: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function SegmentComments({
  taskId,
  segmentId,
  currentUser,
  isOpen,
  onClose,
}: SegmentCommentsProps) {
  const [newCommentText, setNewCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [showResolved, setShowResolved] = useState(false);

  const queryClient = useQueryClient();

  // Fetch all comments for the task (we'll filter segment comments on the client)
  const { data: commentsData, isLoading } = useQuery({
    queryKey: ['comments', taskId],
    queryFn: () => commentsApi.getByTask(taskId),
  });

  // Filter comments for this specific segment
  const segmentComments =
    commentsData?.comments.filter(
      comment =>
        comment.segmentId === segmentId && (showResolved || !comment.resolved)
    ) || [];

  // Create comment mutation
  const createCommentMutation = useMutation({
    mutationFn: (data: CreateCommentRequest) =>
      commentsApi.createSegmentComment(taskId, segmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', taskId] });
      setNewCommentText('');
    },
  });

  // Create reply mutation
  const createReplyMutation = useMutation({
    mutationFn: (data: CreateCommentRequest) =>
      commentsApi.createSegmentComment(taskId, segmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', taskId] });
      setReplyingTo(null);
      setReplyText('');
    },
  });

  // Update comment mutation
  const updateCommentMutation = useMutation({
    mutationFn: ({ commentId, data }: { commentId: string; data: any }) =>
      commentsApi.update(commentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', taskId] });
    },
  });

  const handleCreateComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCommentText.trim()) {
      createCommentMutation.mutate({
        text: newCommentText.trim(),
        author: currentUser,
      });
    }
  };

  const handleCreateReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (replyText.trim() && replyingTo) {
      createReplyMutation.mutate({
        text: replyText.trim(),
        author: currentUser,
        parentId: replyingTo,
      });
    }
  };

  const handleResolveComment = (commentId: string, resolved: boolean) => {
    updateCommentMutation.mutate({
      commentId,
      data: { resolved },
    });
  };

  if (!isOpen) return null;

  if (isLoading) {
    return (
      <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
        <div className='bg-white p-6 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto'>
          <div className='text-center text-gray-500'>Loading comments...</div>
        </div>
      </div>
    );
  }

  return (
    <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
      <div className='bg-white p-6 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto'>
        <div className='flex justify-between items-center mb-4'>
          <h3 className='text-lg font-semibold'>Segment Comments</h3>
          <div className='flex items-center space-x-4'>
            <label className='flex items-center space-x-2'>
              <input
                type='checkbox'
                checked={showResolved}
                onChange={e => setShowResolved(e.target.checked)}
                className='rounded'
              />
              <span className='text-sm text-gray-600'>Show resolved</span>
            </label>
            <button
              onClick={onClose}
              className='text-gray-500 hover:text-gray-700'
            >
              ✕
            </button>
          </div>
        </div>

        <div className='space-y-4'>
          {/* New Comment Form */}
          <form onSubmit={handleCreateComment} className='space-y-2'>
            <textarea
              value={newCommentText}
              onChange={e => setNewCommentText(e.target.value)}
              placeholder='Add a comment about this segment... (use @name for mentions)'
              className='w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
              rows={3}
            />
            <div className='flex justify-end'>
              <button
                type='submit'
                disabled={
                  !newCommentText.trim() || createCommentMutation.isPending
                }
                className='bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50'
              >
                {createCommentMutation.isPending
                  ? 'Posting...'
                  : 'Post Comment'}
              </button>
            </div>
          </form>

          {/* Comments List */}
          <div className='space-y-4'>
            {segmentComments.length === 0 ? (
              <p className='text-gray-500 text-center py-4'>
                No comments for this segment yet
              </p>
            ) : (
              segmentComments.map(comment => (
                <CommentThread
                  key={comment.id}
                  comment={comment}
                  currentUser={currentUser}
                  onReply={parentId => {
                    setReplyingTo(parentId);
                    setReplyText('');
                  }}
                  onResolve={handleResolveComment}
                  showResolved={showResolved}
                />
              ))
            )}
          </div>

          {/* Reply Form */}
          {replyingTo && (
            <div className='bg-gray-50 p-4 rounded-md'>
              <form onSubmit={handleCreateReply} className='space-y-2'>
                <textarea
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  placeholder='Write a reply...'
                  className='w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                  rows={2}
                  autoFocus
                />
                <div className='flex justify-end space-x-2'>
                  <button
                    type='button'
                    onClick={() => {
                      setReplyingTo(null);
                      setReplyText('');
                    }}
                    className='px-4 py-2 text-gray-600 hover:text-gray-800'
                  >
                    Cancel
                  </button>
                  <button
                    type='submit'
                    disabled={
                      !replyText.trim() || createReplyMutation.isPending
                    }
                    className='bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50'
                  >
                    {createReplyMutation.isPending ? 'Posting...' : 'Reply'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface CommentThreadProps {
  comment: CommentWithReplies;
  currentUser: string;
  onReply: (parentId: string) => void;
  onResolve: (commentId: string, resolved: boolean) => void;
  showResolved: boolean;
}

function CommentThread({
  comment,
  currentUser,
  onReply,
  onResolve,
  showResolved,
}: CommentThreadProps) {
  const filteredReplies = comment.replies.filter(
    reply => showResolved || !reply.resolved
  );

  return (
    <div
      className={`border rounded-md p-4 ${comment.resolved ? 'bg-gray-50 opacity-75' : 'bg-white'}`}
    >
      <div className='flex justify-between items-start mb-2'>
        <div className='flex items-center space-x-2'>
          <span className='font-medium text-sm'>{comment.author}</span>
          <span className='text-xs text-gray-500'>
            {new Date(comment.createdAt).toLocaleString()}
          </span>
          {comment.resolved && (
            <span className='px-2 py-1 bg-green-100 text-green-800 text-xs rounded'>
              Resolved
            </span>
          )}
        </div>
        <div className='flex space-x-2'>
          <button
            onClick={() => onReply(comment.id)}
            className='text-blue-600 hover:text-blue-800 text-sm'
          >
            Reply
          </button>
          <button
            onClick={() => onResolve(comment.id, !comment.resolved)}
            className={`text-sm ${
              comment.resolved
                ? 'text-orange-600 hover:text-orange-800'
                : 'text-green-600 hover:text-green-800'
            }`}
          >
            {comment.resolved ? 'Reopen' : 'Resolve'}
          </button>
        </div>
      </div>

      <div className='text-gray-800 mb-3'>
        {comment.text.split(' ').map((word, index) => {
          if (word.startsWith('@')) {
            return (
              <span
                key={index}
                className='bg-blue-100 text-blue-800 px-1 rounded'
              >
                {word}
              </span>
            );
          }
          return word + ' ';
        })}
      </div>

      {/* Replies */}
      {filteredReplies.length > 0 && (
        <div className='ml-6 space-y-3 border-l-2 border-gray-200 pl-4'>
          {filteredReplies.map(reply => (
            <div
              key={reply.id}
              className={`p-3 rounded ${reply.resolved ? 'bg-gray-50 opacity-75' : 'bg-gray-50'}`}
            >
              <div className='flex justify-between items-start mb-2'>
                <div className='flex items-center space-x-2'>
                  <span className='font-medium text-sm'>{reply.author}</span>
                  <span className='text-xs text-gray-500'>
                    {new Date(reply.createdAt).toLocaleString()}
                  </span>
                  {reply.resolved && (
                    <span className='px-2 py-1 bg-green-100 text-green-800 text-xs rounded'>
                      Resolved
                    </span>
                  )}
                </div>
                <button
                  onClick={() => onResolve(reply.id, !reply.resolved)}
                  className={`text-sm ${
                    reply.resolved
                      ? 'text-orange-600 hover:text-orange-800'
                      : 'text-green-600 hover:text-green-800'
                  }`}
                >
                  {reply.resolved ? 'Reopen' : 'Resolve'}
                </button>
              </div>
              <div className='text-gray-800'>
                {reply.text.split(' ').map((word, index) => {
                  if (word.startsWith('@')) {
                    return (
                      <span
                        key={index}
                        className='bg-blue-100 text-blue-800 px-1 rounded'
                      >
                        {word}
                      </span>
                    );
                  }
                  return word + ' ';
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
