import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { evaluationsApi, projectsApi } from '@/api/client';

interface QualityGateProps {
  taskId: string;
  projectId: string;
  onComplete?: () => void;
  disabled?: boolean;
}

export default function QualityGate({ taskId, projectId, onComplete, disabled = false }: QualityGateProps) {
  // Fetch project to get quality threshold
  const { data: projectData } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => projectsApi.getById(projectId),
  });

  // Fetch latest evaluation
  const { data: evaluationsData } = useQuery({
    queryKey: ['evaluations', taskId],
    queryFn: () => evaluationsApi.getByTask(taskId),
  });

  const project = projectData?.project;
  const qualityThreshold = project?.qualityThreshold || 80;
  const latestEvaluation = evaluationsData?.evaluationRuns?.[0];
  const overallScore = latestEvaluation?.overallScore || 0;
  const isQualityPassed = overallScore >= qualityThreshold;
  const hasEvaluation = latestEvaluation && latestEvaluation.status === 'SUCCEEDED';

  const getQualityStatus = () => {
    if (!hasEvaluation) {
      return {
        icon: <AlertTriangle className="h-4 w-4 text-yellow-600" />,
        color: 'text-yellow-600',
        badge: 'warning',
        message: 'No quality evaluation available',
        description: 'Run a quality evaluation to check translation quality before completing this task.',
      };
    }

    if (isQualityPassed) {
      return {
        icon: <CheckCircle className="h-4 w-4 text-green-600" />,
        color: 'text-green-600',
        badge: 'default',
        message: 'Quality requirements met',
        description: `Translation quality (${overallScore}) meets the threshold (${qualityThreshold}).`,
      };
    } else {
      return {
        icon: <XCircle className="h-4 w-4 text-red-600" />,
        color: 'text-red-600',
        badge: 'destructive',
        message: 'Quality requirements not met',
        description: `Translation quality (${overallScore}) is below the threshold (${qualityThreshold}). Please review and improve the translation.`,
      };
    }
  };

  const qualityStatus = getQualityStatus();
  const canComplete = hasEvaluation && isQualityPassed && !disabled;

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {qualityStatus.icon}
          <span className={`text-sm font-medium ${qualityStatus.color}`}>
            {qualityStatus.message}
          </span>
          <Badge variant={qualityStatus.badge as any} className="text-xs px-2 py-1">
            {hasEvaluation ? `${overallScore}/${qualityThreshold}` : 'No Evaluation'}
          </Badge>
        </div>
        
        {canComplete ? (
          <Button
            onClick={onComplete}
            size="sm"
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-1.5 text-sm font-medium"
          >
            <CheckCircle className="h-3 w-3 mr-1" />
            Complete
          </Button>
        ) : (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  disabled
                  variant="outline"
                  size="sm"
                  className="px-4 py-1.5 text-sm"
                >
                  <XCircle className="h-3 w-3 mr-1" />
                  Complete
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs text-xs">
                  {!hasEvaluation 
                    ? 'Run a quality evaluation first'
                    : `Quality score (${overallScore}) is below threshold (${qualityThreshold})`
                  }
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>

      <p className="text-xs text-gray-600 mb-3">
        {qualityStatus.description}
      </p>

      {/* Compact Quality Details */}
      {hasEvaluation && (
        <div className="grid grid-cols-4 gap-3 text-xs">
          <div className="text-center">
            <div className={`font-semibold ${qualityStatus.color}`}>
              {overallScore}
            </div>
            <div className="text-gray-500">Score</div>
          </div>
          <div className="text-center">
            <div className="font-semibold text-gray-900">
              {qualityThreshold}
            </div>
            <div className="text-gray-500">Threshold</div>
          </div>
          <div className="text-center">
            <div className="font-semibold text-gray-900">
              {latestEvaluation.segmentScores?.length || 0}
            </div>
            <div className="text-gray-500">Segments</div>
          </div>
          <div className="text-center">
            <div className="font-semibold text-gray-900">
              {latestEvaluation.segmentScores?.reduce((count, segment) => 
                count + (segment.flags?.length || 0), 0
              ) || 0}
            </div>
            <div className="text-gray-500">Issues</div>
          </div>
        </div>
      )}
    </div>
  );
}
