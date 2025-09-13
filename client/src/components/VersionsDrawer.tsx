import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { segmentsApi, versionsApi } from '../api/client';
import { Version, DiffOperation } from '../types';

interface VersionsDrawerProps {
  taskId: string;
  isOpen: boolean;
  onClose: () => void;
}

interface DiffViewProps {
  version: Version;
  onClose: () => void;
}

function DiffView({ version, onClose }: DiffViewProps) {
  const {
    data: diffData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['version-diff', version.id],
    queryFn: () => versionsApi.getDiff(version.id),
    enabled: !!version.id,
  });

  if (isLoading) {
    return (
      <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
        <div className='bg-white rounded-lg p-6 max-w-4xl w-full mx-4'>
          <div className='text-center'>Loading diff...</div>
        </div>
      </div>
    );
  }

  if (error || !diffData) {
    return (
      <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
        <div className='bg-white rounded-lg p-6 max-w-4xl w-full mx-4'>
          <div className='text-center text-red-600'>Error loading diff</div>
          <button
            onClick={onClose}
            className='mt-4 px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700'
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const { diff, previousVersion } = diffData;

  const renderDiffText = (operations: DiffOperation[]) => {
    return operations.map((op, index) => {
      const className =
        op.type === 'insert'
          ? 'bg-green-100 text-green-800'
          : op.type === 'delete'
            ? 'bg-red-100 text-red-800 line-through'
            : 'text-gray-900';

      return (
        <span key={index} className={className}>
          {op.text}
        </span>
      );
    });
  };

  return (
    <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
      <div className='bg-white rounded-lg p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto'>
        <div className='flex justify-between items-center mb-6'>
          <h2 className='text-xl font-bold'>Version {version.number} Diff</h2>
          <button
            onClick={onClose}
            className='text-gray-500 hover:text-gray-700 text-2xl'
          >
            ×
          </button>
        </div>

        <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
          {/* Previous Version */}
          <div className='border rounded-lg p-4'>
            <h3 className='font-semibold mb-3 text-gray-700'>
              {previousVersion
                ? `Version ${previousVersion.number}`
                : 'No Previous Version'}
            </h3>
            <div className='bg-gray-50 p-3 rounded min-h-[200px] whitespace-pre-wrap'>
              {previousVersion?.document.documentText?.text ||
                'No previous version available'}
            </div>
          </div>

          {/* Current Version */}
          <div className='border rounded-lg p-4'>
            <h3 className='font-semibold mb-3 text-gray-700'>
              Version {version.number}
            </h3>
            <div className='bg-gray-50 p-3 rounded min-h-[200px] whitespace-pre-wrap'>
              {renderDiffText(diff)}
            </div>
          </div>
        </div>

        <div className='mt-6 flex justify-end'>
          <button
            onClick={onClose}
            className='px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700'
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function VersionsDrawer({
  taskId,
  isOpen,
  onClose,
}: VersionsDrawerProps) {
  const [selectedVersion, setSelectedVersion] = useState<Version | null>(null);

  const {
    data: versionsData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['versions', taskId],
    queryFn: () => segmentsApi.getVersions(taskId),
    enabled: isOpen && !!taskId,
  });

  const handleVersionClick = (version: Version) => {
    setSelectedVersion(version);
  };

  const handleCloseDiff = () => {
    setSelectedVersion(null);
  };

  if (!isOpen) return null;

  if (selectedVersion) {
    return <DiffView version={selectedVersion} onClose={handleCloseDiff} />;
  }

  return (
    <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
      <div className='bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto'>
        <div className='flex justify-between items-center mb-6'>
          <h2 className='text-xl font-bold'>Versions</h2>
          <button
            onClick={onClose}
            className='text-gray-500 hover:text-gray-700 text-2xl'
          >
            ×
          </button>
        </div>

        {isLoading && (
          <div className='text-center py-8'>Loading versions...</div>
        )}

        {error && (
          <div className='text-center py-8 text-red-600'>
            Error loading versions
          </div>
        )}

        {versionsData && (
          <div className='space-y-3'>
            {versionsData.versions.length === 0 ? (
              <div className='text-center py-8 text-gray-500'>
                No versions found. Save your work to create the first version.
              </div>
            ) : (
              versionsData.versions.map(version => (
                <div
                  key={version.id}
                  className='border rounded-lg p-4 hover:bg-gray-50 cursor-pointer'
                  onClick={() => handleVersionClick(version)}
                >
                  <div className='flex justify-between items-start'>
                    <div>
                      <h3 className='font-semibold'>
                        Version {version.number}
                      </h3>
                      <p className='text-sm text-gray-600 mt-1'>
                        {version.summary || 'No summary available'}
                      </p>
                      <p className='text-xs text-gray-500 mt-2'>
                        Created by {version.createdBy} •{' '}
                        {new Date(version.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className='text-right'>
                      <span className='text-sm text-blue-600'>View Diff</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        <div className='mt-6 flex justify-end'>
          <button
            onClick={onClose}
            className='px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700'
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
