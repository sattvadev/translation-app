import React from 'react';

import { Activity, ActivityType } from '../types';

interface ActivityTimelineProps {
  activities: Activity[];
}

const getActivityIcon = (type: ActivityType): string => {
  switch (type) {
    case 'INVITED':
      return '👥';
    case 'COMMENTED':
      return '💬';
    case 'STATUS_CHANGED':
      return '🔄';
    case 'VERSION_CREATED':
      return '📝';
    default:
      return '📋';
  }
};

const getActivityDescription = (activity: Activity): string => {
  const data = JSON.parse(activity.data);

  switch (activity.type) {
    case 'INVITED':
      return `Invited to work on ${data.language} translation task`;
    case 'COMMENTED':
      const commentText = data.commentText?.substring(0, 100);
      const truncatedText =
        commentText && commentText.length === 100
          ? commentText + '...'
          : commentText;
      return `Commented: "${truncatedText}"`;
    case 'STATUS_CHANGED':
      return `Status changed from ${data.previousStatus} to ${data.newStatus}`;
    case 'VERSION_CREATED':
      return `Created version ${data.versionNumber} (${data.segmentsUpdated} segments updated)`;
    default:
      return 'Activity occurred';
  }
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

const formatTime = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const groupActivitiesByDate = (
  activities: Activity[]
): Record<string, Activity[]> => {
  return activities.reduce(
    (groups, activity) => {
      const date = formatDate(activity.createdAt);
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(activity);
      return groups;
    },
    {} as Record<string, Activity[]>
  );
};

export default function ActivityTimeline({
  activities,
}: ActivityTimelineProps) {
  const groupedActivities = groupActivitiesByDate(activities);
  const sortedDates = Object.keys(groupedActivities).sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime()
  );

  if (activities.length === 0) {
    return (
      <div className='text-center py-8 text-gray-500'>
        <p>No activities yet</p>
        <p className='text-sm'>
          Activities will appear here as team members work on the project
        </p>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      {sortedDates.map(date => (
        <div
          key={date}
          className='border-b border-gray-200 pb-6 last:border-b-0'
        >
          <h3 className='text-lg font-semibold text-gray-900 mb-4'>{date}</h3>
          <div className='space-y-4'>
            {groupedActivities[date]
              .sort(
                (a, b) =>
                  new Date(b.createdAt).getTime() -
                  new Date(a.createdAt).getTime()
              )
              .map(activity => (
                <div key={activity.id} className='flex items-start space-x-3'>
                  <div className='flex-shrink-0 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-sm'>
                    {getActivityIcon(activity.type)}
                  </div>
                  <div className='flex-1 min-w-0'>
                    <div className='flex items-center space-x-2'>
                      <p className='text-sm font-medium text-gray-900'>
                        {activity.actor}
                      </p>
                      <span className='text-xs text-gray-500'>
                        {formatTime(activity.createdAt)}
                      </span>
                    </div>
                    <p className='text-sm text-gray-600 mt-1'>
                      {getActivityDescription(activity)}
                    </p>
                    {activity.taskId && (
                      <p className='text-xs text-gray-400 mt-1'>
                        Task ID: {activity.taskId.substring(0, 8)}...
                      </p>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}
