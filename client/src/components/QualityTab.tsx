import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import {
  Play,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  BarChart3,
  Target,
  Flag,
  Lightbulb,
  Eye,
  Wrench,
  ExternalLink,
  TrendingUp,
  TrendingDown,
  Minus,
  Globe,
  Check,
  X,
  Edit,
} from 'lucide-react';

import { evaluationsApi, applyFixApi, segmentsApi, tasksApi } from '../api/client';
import { EvaluationRunWithScores, EvaluationRubric } from '../types';
import LanguageFlag from './LanguageFlag';
import ErrorSpanHighlighter from './ErrorSpanHighlighter';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';

interface QualityTabProps {
  taskId: string;
  versionId: string;
  onApplyFix?: (segmentId: string, suggestedFix: string) => void;
}

const DEFAULT_RUBRIC: EvaluationRubric = {
  criteria: [
    { name: 'Adequacy', weight: 35, description: 'Does the target convey all meaning of the source without omission or addition' },
    { name: 'Fluency', weight: 20, description: 'Is the target natural and grammatically correct in the target language' },
    { name: 'Faithfulness', weight: 20, description: 'No hallucinations or distortions' },
    { name: 'Terminology', weight: 15, description: 'Preferred glossary terms used when present' },
    { name: 'Accuracy', weight: 10, description: 'Numbers, entities, and links match' },
  ],
};


export default function QualityTab({ taskId, versionId, onApplyFix }: QualityTabProps) {
  const [selectedSegment, setSelectedSegment] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [fixApplied, setFixApplied] = useState(false);
  const [isReEvaluating, setIsReEvaluating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState('');
  const [originalErrorSpans, setOriginalErrorSpans] = useState<any>(null);
  const queryClient = useQueryClient();


  // Fetch evaluations for this task
  const { data: evaluationsData, isLoading: evaluationsLoading, refetch: refetchEvaluations } = useQuery({
    queryKey: ['evaluations', taskId],
    queryFn: () => {
      // Extract actual taskId from the combined taskId
      const parts = taskId.split('/');
      const actualTaskId = parts[1] || parts[0]; // Use second part if available, otherwise first part
      return evaluationsApi.getByTask(actualTaskId);
    },
    refetchInterval: (data) => {
      // Poll if there are running evaluations
      const hasRunning = data?.evaluationRuns?.some(run =>
        run.status === 'QUEUED' || run.status === 'RUNNING'
      );
      return hasRunning ? 2000 : false;
    },
  });

  // Fetch segments for the task to get actual source/target text
  const { data: segmentsData } = useQuery({
    queryKey: ['segments', taskId],
    queryFn: () => {
      // Extract actual taskId from the combined taskId
      const parts = taskId.split('/');
      const actualTaskId = parts[1] || parts[0]; // Use second part if available, otherwise first part
      return segmentsApi.getByTask(actualTaskId, true);
    },
    enabled: !!taskId,
  });


  // Check if there are any running evaluations
  const isRunning = evaluationsData?.evaluationRuns?.some(run => 
    run.status === 'QUEUED' || run.status === 'RUNNING'
  ) || false;

  // Fetch task details to get source and target languages
  const { data: taskData } = useQuery({
    queryKey: ['task', taskId],
    queryFn: async () => {
      // Extract project ID from taskId if it's in format "projectId/taskId"
      const parts = taskId.split('/');
      if (parts.length === 2) {
        const [projectId, actualTaskId] = parts;
        return tasksApi.getById(projectId, actualTaskId);
      } else {
        // For direct taskId, we need to find the project ID first
        // This is a fallback - ideally taskId should always include projectId
        console.warn('TaskId does not include projectId, this may cause issues');
        return null;
      }
    },
    enabled: !!taskId,
  });

  // Create evaluation mutation
  const createEvaluationMutation = useMutation({
    mutationFn: (data: CreateEvaluationRequest) => {
      // Extract actual taskId from the combined taskId
      const parts = taskId.split('/');
      const actualTaskId = parts[1] || parts[0]; // Use second part if available, otherwise first part
      return evaluationsApi.create(actualTaskId, versionId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['evaluations', taskId] });
      toast.success('Evaluation started successfully');
      // Trigger immediate refresh to start polling
      setTimeout(() => {
        refetchEvaluations();
      }, 500);
    },
    onError: (error: any) => {
      console.error('Evaluation error:', error);
      toast.error(`Failed to start evaluation: ${error.message || 'Unknown error'}`);
    },
  });

  const handleRunEvaluation = () => {
    // Remove versionId requirement - evaluation can run even without translation
    createEvaluationMutation.mutate({
      rubric: DEFAULT_RUBRIC,
      model: 'gpt-4o',
    });
  };

  // Helper function to get actual segment data by index
  const getSegmentData = (segmentIndex: number) => {
    if (!segmentsData?.segments) return null;
    // Find segment by index (segmentIndex from evaluation is 0-based, segments array is also 0-based)
    return segmentsData.segments.find((_, index) => index === segmentIndex);
  };

  // Convert 0-based segment numbers to 1-based in text
  const convertSegmentNumbers = (text: string) => {
    if (!text) return text;
    // Replace "segment X" with "segment X+1" where X is a number
    return text.replace(/segment (\d+)/gi, (match, num) => {
      const segmentNum = parseInt(num, 10);
      return `segment ${segmentNum + 1}`;
    });
  };

  const handleViewEvidence = (segment: any) => {
    const actualSegment = getSegmentData(segment.segmentIndex);
    const segmentData = {
      ...segment,
      sourceText: actualSegment?.sourceText || 'Source text not available',
      targetText: actualSegment?.targetText || 'Target text not available',
      segmentId: actualSegment?.id,
    };
    
    // Check if a fix has already been applied by comparing targetText with suggestedFix
    // The fix is applied when the targetText contains the suggestedFix
    const hasSuggestedFix = !!segment.suggestedFix;
    const isFixAlreadyApplied = segment.suggestedFix && 
      actualSegment?.targetText && 
      actualSegment.targetText.includes(segment.suggestedFix);
    
    console.log('Checking if fix is applied:', {
      suggestedFix: segment.suggestedFix,
      targetText: actualSegment?.targetText,
      hasSuggestedFix,
      isFixAlreadyApplied,
      segmentScore: segment.score
    });
    
    setSelectedSegment(segmentData);
    setFixApplied(isFixAlreadyApplied); // Set based on whether fix is already applied
    setOriginalErrorSpans(segment.evidence?.error_spans || null); // Store original error spans
    setEditedText(segmentData.targetText); // Initialize edited text
    setIsEditing(false); // Reset editing mode
    setIsModalOpen(true);
  };

  const handleStartEditing = () => {
    setIsEditing(true);
    setEditedText(selectedSegment.targetText);
  };

  const handleCancelEditing = () => {
    setIsEditing(false);
    setEditedText(selectedSegment.targetText);
  };

  const handleSaveEdit = async () => {
    if (!selectedSegment.segmentId) return;
    
    try {
      // Update the segment in the database
      const [projectId, actualTaskId] = taskId.split('/');
      await segmentsApi.update(actualTaskId, selectedSegment.segmentId, {
        targetText: editedText
      });
      
      // Update the local state
      setSelectedSegment(prev => ({
        ...prev,
        targetText: editedText
      }));
      
      // Update the segments cache
      queryClient.setQueryData(['segments', taskId], (oldData: any) => {
        if (!oldData?.segments) return oldData;
        
        return {
          ...oldData,
          segments: oldData.segments.map((seg: any) => 
            seg.id === selectedSegment.segmentId 
              ? { ...seg, targetText: editedText }
              : seg
          )
        };
      });
      
      setIsEditing(false);
      toast.success('Text updated successfully');
    } catch (error: any) {
      console.error('Failed to update segment:', error);
      toast.error(`Failed to update text: ${error.message || 'Unknown error'}`);
    }
  };

  // Apply fix mutation
  const applyFixMutation = useMutation({
    mutationFn: ({ segmentId, suggestedFix }: { segmentId: string; suggestedFix: string }) => {
      // Extract actual taskId from the combined taskId
      const parts = taskId.split('/');
      const actualTaskId = parts[1] || parts[0]; // Use second part if available, otherwise first part
      return applyFixApi.applyFix(actualTaskId, segmentId, suggestedFix);
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['segments', taskId] });
      setFixApplied(true);
      toast.success('Fix applied successfully');
      
      // Trigger re-evaluation of the segment
      setIsReEvaluating(true);
      try {
        // Extract projectId and actual taskId from the combined taskId
        const parts = taskId.split('/');
        const [projectId, actualTaskId] = parts;
        
        // Add a small delay to ensure the fix has been applied to the database
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const reEvalResult = await applyFixApi.reEvaluateSegment(
          actualTaskId,
          selectedSegment.segmentId,
          {
            rubric: DEFAULT_RUBRIC,
            model: 'gpt-4',
          }
        );
        
        console.log('Re-evaluation result:', reEvalResult);
        console.log('Criteria scores from backend:', reEvalResult.criteriaScores);
        console.log('Overall score from backend:', reEvalResult.overallScore);
        console.log('Full response structure:', JSON.stringify(reEvalResult, null, 2));
        
        // Update the selected segment with new score and apply the fix to targetText
        // Update the selected segment with the new score and fix
        const originalText = selectedSegment.targetText;
        const errorSpan = originalErrorSpans?.target;
        const suggestedFix = reEvalResult.segmentScore.suggestedFix;
        
        let updatedText = originalText;
        // Use the error span target as the fix (it's in the target language)
        // The suggestedFix from LLM might be in English, so we prefer errorSpan.target
        const correctedText = errorSpan || suggestedFix;
        
        // Find the problematic text by looking for the source text in the target
        // The source text is "Data & Analytics" and should be replaced with the corrected text
        const sourceText = originalErrorSpans?.source;
        if (sourceText && originalText.includes(sourceText)) {
          updatedText = originalText.replace(sourceText, correctedText);
        } else if (errorSpan && originalText.includes(errorSpan)) {
          // If the error span is already in the text, it means the fix was already applied
          updatedText = originalText;
        } else {
          // Fallback: try to find and replace the problematic text
          // Look for common problematic patterns
          const problematicPatterns = [
            "Data och analys", // Swedish problematic text
            "Data & Analytics", // English source text
          ];
          
          for (const pattern of problematicPatterns) {
            if (originalText.includes(pattern)) {
              updatedText = originalText.replace(pattern, correctedText);
              break;
            }
          }
        }
        
        setSelectedSegment(prev => ({
          ...prev,
          targetText: updatedText,
          score: reEvalResult.segmentScore.score,
          flags: reEvalResult.segmentScore.flags,
          evidence: reEvalResult.segmentScore.evidence,
          suggestedFix: reEvalResult.segmentScore.suggestedFix,
        }));

        // Update the overall evaluation data with the new criteria scores from backend
        console.log('Checking conditions:', {
          hasLatestEvaluation: !!latestEvaluation,
          hasCriteriaScores: !!reEvalResult.criteriaScores,
          criteriaScoresLength: reEvalResult.criteriaScores?.length,
          currentOverallScore: latestEvaluation?.overallScore,
          newOverallScore: reEvalResult.overallScore,
          currentCriteriaScores: latestEvaluation?.criteriaScores,
          newCriteriaScores: reEvalResult.criteriaScores
        });
        
        if (latestEvaluation && reEvalResult.criteriaScores) {
          // Update the evaluation data in the query cache with backend data
          console.log('Updating cache with new scores:', {
            oldOverallScore: latestEvaluation.overallScore,
            newOverallScore: reEvalResult.overallScore,
            oldCriteriaScores: latestEvaluation.criteriaScores,
            newCriteriaScores: reEvalResult.criteriaScores
          });
          
          queryClient.setQueryData(['evaluations', taskId], (oldData: any) => {
            if (!oldData || !oldData.evaluationRuns || oldData.evaluationRuns.length === 0) return oldData;
            
            // Update the first evaluation run (latest evaluation)
            const updatedEvaluationRuns = oldData.evaluationRuns.map((run: any, index: number) => {
              if (index === 0) { // Update the latest evaluation run
                return {
                  ...run,
                  overallScore: reEvalResult.overallScore || run.overallScore,
                  criteriaScores: reEvalResult.criteriaScores || run.criteriaScores,
                  segmentScores: run.segmentScores.map((seg: any) => 
                    seg.segmentIndex === reEvalResult.segmentScore.segmentIndex 
                      ? { ...seg, score: reEvalResult.segmentScore.score }
                      : seg
                  )
                };
              }
              return run;
            });
            
            const updatedData = {
              ...oldData,
              evaluationRuns: updatedEvaluationRuns
            };
            
            console.log('Cache updated with:', {
              newOverallScore: updatedData.evaluationRuns[0].overallScore,
              newCriteriaScores: updatedData.evaluationRuns[0].criteriaScores
            });
            
            return updatedData;
          });
        } else if (latestEvaluation) {
          // Fallback: Update only the segment score if criteria scores not available
          const updatedSegmentScores = latestEvaluation.segmentScores.map(seg => 
            seg.segmentIndex === reEvalResult.segmentScore.segmentIndex 
              ? { ...seg, score: reEvalResult.segmentScore.score }
              : seg
          );
          
          // Calculate new overall score
          const newOverallScore = Math.round(
            updatedSegmentScores.reduce((sum, seg) => sum + seg.score, 0) / updatedSegmentScores.length
          );

          // Update the evaluation data in the query cache
          queryClient.setQueryData(['evaluations', taskId], (oldData: any) => {
            if (!oldData || !oldData.evaluationRuns || oldData.evaluationRuns.length === 0) return oldData;
            
            // Update the first evaluation run (latest evaluation)
            const updatedEvaluationRuns = oldData.evaluationRuns.map((run: any, index: number) => {
              if (index === 0) { // Update the latest evaluation run
                return {
                  ...run,
                  overallScore: newOverallScore,
                  segmentScores: updatedSegmentScores
                };
              }
              return run;
            });
            
            return {
              ...oldData,
              evaluationRuns: updatedEvaluationRuns
            };
          });
        }
        
        // Update the segment text in the database with the corrected text
        if (selectedSegment.segmentId && (errorSpan || reEvalResult.segmentScore.suggestedFix)) {
          try {
            // Use the same logic as above to get the corrected text
            const originalText = selectedSegment.targetText;
            const errorSpan = originalErrorSpans?.target;
            const suggestedFix = reEvalResult.segmentScore.suggestedFix;
            
            let updatedText = originalText;
            // Use the error span target as the fix (it's in the target language)
            const correctedText = errorSpan || suggestedFix;
            
            // Find the problematic text by looking for the source text in the target
            const sourceText = originalErrorSpans?.source;
            if (sourceText && originalText.includes(sourceText)) {
              updatedText = originalText.replace(sourceText, correctedText);
            } else if (errorSpan && originalText.includes(errorSpan)) {
              updatedText = originalText;
            } else {
              // Fallback: try to find and replace the problematic text
              const problematicPatterns = [
                "Data och analys", // Swedish problematic text
                "Data & Analytics", // English source text
              ];
              
              for (const pattern of problematicPatterns) {
                if (originalText.includes(pattern)) {
                  updatedText = originalText.replace(pattern, correctedText);
                  break;
                }
              }
            }
            
            await segmentsApi.update(actualTaskId, selectedSegment.segmentId, {
              targetText: updatedText
            });
            console.log('Segment text updated in database with fix:', {
              originalText,
              errorSpan,
              suggestedFix,
              updatedText
            });
          } catch (error) {
            console.error('Failed to update segment text in database:', error);
          }
        }

        // Update the segments cache to reflect the applied fix
        queryClient.setQueryData(['segments', taskId], (oldData: any) => {
          if (!oldData?.segments) return oldData;
          
          return {
            ...oldData,
            segments: oldData.segments.map((seg: any, index: number) => {
              if (index === reEvalResult.segmentScore.segmentIndex) {
                // Use the same logic as the database update
                const originalText = seg.targetText;
                const errorSpan = originalErrorSpans?.target;
                const suggestedFix = reEvalResult.segmentScore.suggestedFix;
                
                let updatedText = originalText;
                // Use the error span target as the fix (it's in the target language)
                const correctedText = errorSpan || suggestedFix;
                
                // Find the problematic text by looking for the source text in the target
                const sourceText = originalErrorSpans?.source;
                if (sourceText && originalText.includes(sourceText)) {
                  updatedText = originalText.replace(sourceText, correctedText);
                } else if (errorSpan && originalText.includes(errorSpan)) {
                  updatedText = originalText;
                } else {
                  // Fallback: try to find and replace the problematic text
                  const problematicPatterns = [
                    "Data och analys", // Swedish problematic text
                    "Data & Analytics", // English source text
                  ];
                  
                  for (const pattern of problematicPatterns) {
                    if (originalText.includes(pattern)) {
                      updatedText = originalText.replace(pattern, correctedText);
                      break;
                    }
                  }
                }
                
                return { ...seg, targetText: updatedText };
              }
              return seg;
            })
          };
        });
        
        // Invalidate evaluations to refresh the main list
        queryClient.invalidateQueries({ queryKey: ['evaluations', taskId] });
        
        toast.success(`Segment re-evaluated with new score: ${reEvalResult.segmentScore.score}`);
      } catch (error: any) {
        console.error('Re-evaluation failed:', error);
        toast.error(`Fix applied but re-evaluation failed: ${error.message || 'Unknown error'}`);
      } finally {
        setIsReEvaluating(false);
      }
    },
    onError: (error: any) => {
      toast.error(`Failed to apply fix: ${error.message || 'Unknown error'}`);
    },
  });

  // Auto-refresh when evaluation completes
  useEffect(() => {
    const latestEvaluation = evaluationsData?.evaluationRuns?.[0];
    if (latestEvaluation && latestEvaluation.status === 'SUCCEEDED') {
      // Force a refresh to ensure UI shows the latest results
      setTimeout(() => {
        refetchEvaluations();
      }, 500); // Small delay to ensure backend has processed the completion
    }
  }, [evaluationsData?.evaluationRuns?.[0]?.status, refetchEvaluations]);

  // Auto-refresh when re-evaluation mutation completes
  useEffect(() => {
    if (createEvaluationMutation.isSuccess && !createEvaluationMutation.isPending) {
      // Wait a moment for the evaluation to start, then begin polling
      setTimeout(() => {
        refetchEvaluations();
      }, 1000);
    }
  }, [createEvaluationMutation.isSuccess, createEvaluationMutation.isPending, refetchEvaluations]);

  // Auto-refresh every 15 seconds when evaluation is running
  useEffect(() => {
    const latestEvaluation = evaluationsData?.evaluationRuns?.[0];
    const isEvaluationRunning = latestEvaluation && 
      (latestEvaluation.status === 'QUEUED' || latestEvaluation.status === 'RUNNING');

    if (isEvaluationRunning) {
      const interval = setInterval(() => {
        refetchEvaluations();
      }, 15000); // 15 seconds

      return () => clearInterval(interval);
    }
  }, [evaluationsData?.evaluationRuns?.[0]?.status, refetchEvaluations]);

  const handleApplyFix = (segment: any) => {
    if (segment.suggestedFix) {
      applyFixMutation.mutate({
        segmentId: segment.segmentId,
        suggestedFix: segment.suggestedFix,
      });
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreIcon = (score: number) => {
    if (score >= 80) return <TrendingUp className="h-4 w-4 text-green-600" />;
    if (score >= 60) return <Minus className="h-4 w-4 text-yellow-600" />;
    return <TrendingDown className="h-4 w-4 text-red-600" />;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'SUCCEEDED':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'FAILED':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'RUNNING':
        return <RefreshCw className="h-4 w-4 text-blue-600 animate-spin" />;
      case 'QUEUED':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-600" />;
    }
  };


  const latestEvaluation = evaluationsData?.evaluationRuns?.[0];
  const hasRunning = evaluationsData?.evaluationRuns?.some(run =>
    run.status === 'QUEUED' || run.status === 'RUNNING'
  );

  if (evaluationsLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        <span>Loading evaluations...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Quality Assessment Header */}
      {latestEvaluation && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BarChart3 className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Quality Assessment</h2>
                <p className="text-sm text-gray-600">AI-powered translation quality analysis</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {getStatusIcon(latestEvaluation.status)}
              <Badge 
                variant={latestEvaluation.status === 'SUCCEEDED' ? 'default' : 'secondary'}
                className="px-3 py-1"
              >
                {latestEvaluation.status}
              </Badge>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Overall Score */}
            <div className="text-center p-4 bg-white rounded-lg border border-gray-100 shadow-sm">
              <div className="flex items-center justify-center mb-2">
                {getScoreIcon(latestEvaluation.overallScore || 0)}
              </div>
              <div className={`text-4xl font-bold mb-1 ${getScoreColor(latestEvaluation.overallScore || 0)}`}>
                {latestEvaluation.overallScore || 0}
              </div>
              <div className="text-sm font-medium text-gray-600">Overall Score</div>
            </div>

            {/* Model */}
            <div className="text-center p-4 bg-white rounded-lg border border-gray-100 shadow-sm">
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg mx-auto mb-3 flex items-center justify-center">
                <span className="text-white text-sm font-bold">AI</span>
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {latestEvaluation.llmModel?.toUpperCase() || 'GPT-4'}
              </div>
              <div className="text-sm font-medium text-gray-600">Model</div>
            </div>

            {/* Segments Evaluated */}
            <div className="text-center p-4 bg-white rounded-lg border border-gray-100 shadow-sm">
              <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg mx-auto mb-3 flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-white" />
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {latestEvaluation.segmentScores?.length || 0}
              </div>
              <div className="text-sm font-medium text-gray-600">Segments</div>
            </div>
          </div>
        </div>
      )}

      {/* Re-evaluate and Refresh Buttons */}
      {latestEvaluation && (
        <div className="flex justify-end gap-2 mb-4">
          <Button
            onClick={() => refetchEvaluations()}
            variant="ghost"
            size="sm"
            className="flex items-center gap-2"
            disabled={isRunning || createEvaluationMutation.isPending}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button
            onClick={() => {
              if (createEvaluationMutation) {
                createEvaluationMutation.mutate({ rubric: DEFAULT_RUBRIC });
              }
            }}
            disabled={!createEvaluationMutation || createEvaluationMutation.isPending || isRunning}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${createEvaluationMutation?.isPending ? 'animate-spin' : ''}`} />
            {createEvaluationMutation.isPending ? 'Re-evaluating...' : 'Re-evaluate'}
          </Button>
        </div>
      )}

      {/* Re-evaluation Progress */}
      {(createEvaluationMutation.isPending || isRunning) && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-3">
            <RefreshCw className="h-5 w-5 text-blue-600 animate-spin" />
            <div className="flex-1">
              <h4 className="text-sm font-medium text-blue-900">Re-evaluation in Progress</h4>
              <p className="text-xs text-blue-700 mt-1">
                {createEvaluationMutation.isPending 
                  ? 'Starting new evaluation...' 
                  : 'Processing evaluation results...'
                }
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
              <div className="w-2 h-2 bg-blue-300 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
            </div>
          </div>
        </div>
      )}

      {/* Run Evaluation Section */}
      {!latestEvaluation && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Play className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Run Quality Evaluation</h3>
                <p className="text-sm text-gray-600 mt-1">
                  Analyze translation quality using AI-powered evaluation
                </p>
              </div>
            </div>
            <Button
              onClick={handleRunEvaluation}
              disabled={createEvaluationMutation.isPending || hasRunning}
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
            >
              {createEvaluationMutation.isPending || hasRunning ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              {hasRunning ? 'Evaluation Running...' : 'Run Evaluation'}
            </Button>
          </div>
        </div>
      )}

      {/* No Evaluations State */}
      {!evaluationsData?.evaluationRuns || evaluationsData.evaluationRuns.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BarChart3 className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No evaluations yet</h3>
            <p className="text-sm text-gray-500 text-center mb-4">
              Run your first quality evaluation to see detailed analysis and suggested improvements.
            </p>
            <Button onClick={handleRunEvaluation} disabled={createEvaluationMutation.isPending}>
              <Play className="h-4 w-4 mr-2" />
              Run First Evaluation
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Criteria Breakdown */}
          {latestEvaluation?.status === 'SUCCEEDED' && latestEvaluation.criteriaScores?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm relative">
              {/* Loading Overlay */}
              {(createEvaluationMutation.isPending || isRunning) && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-sm rounded-xl z-10 flex items-center justify-center">
                  <div className="text-center">
                    <RefreshCw className="h-8 w-8 text-blue-600 animate-spin mx-auto mb-3" />
                    <p className="text-sm font-medium text-gray-700">Re-evaluating criteria...</p>
                    <p className="text-xs text-gray-500 mt-1">Analyzing quality metrics</p>
                  </div>
                </div>
              )}
              
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <Target className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Criteria Breakdown</h3>
                  <p className="text-sm text-gray-600">Detailed quality assessment by criteria</p>
                </div>
              </div>
              
              <div className="space-y-6">
                {latestEvaluation.criteriaScores.map((criteria, index) => (
                  <div key={index} className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-gray-900">{criteria.name}</span>
                        <Badge variant="outline" className="text-xs px-2 py-1 bg-white">
                          {criteria.weight}%
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xl font-bold ${getScoreColor(criteria.score)}`}>
                          {criteria.score}
                        </span>
                        {getScoreIcon(criteria.score)}
                      </div>
                    </div>
                    <Progress value={criteria.score} className="h-3 mb-2" />
                    {criteria.notes && (
                      <p className="text-sm text-gray-600 mt-2">{convertSegmentNumbers(criteria.notes)}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Segments Table */}
          {latestEvaluation?.status === 'SUCCEEDED' && latestEvaluation.segmentScores?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm relative">
              {/* Loading Overlay */}
              {(createEvaluationMutation.isPending || isRunning) && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-sm rounded-xl z-10 flex items-center justify-center">
                  <div className="text-center">
                    <RefreshCw className="h-8 w-8 text-blue-600 animate-spin mx-auto mb-3" />
                    <p className="text-sm font-medium text-gray-700">Re-evaluating segments...</p>
                    <p className="text-xs text-gray-500 mt-1">This may take a few moments</p>
                  </div>
                </div>
              )}
              
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Flag className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Segment Analysis</h3>
                    <p className="text-sm text-gray-600">Individual segment quality scores and issues</p>
                  </div>
                </div>
              </div>
              
              <div className="p-6">
                <div className="space-y-3">
                  {latestEvaluation.segmentScores
                    .sort((a, b) => a.segmentIndex - b.segmentIndex)
                    .map((segment, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-100 hover:bg-gray-100 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                          <span className="text-sm font-semibold text-blue-600">{segment.segmentIndex + 1}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-lg font-bold ${getScoreColor(segment.score)}`}>
                            {segment.score}
                          </span>
                          {getScoreIcon(segment.score)}
                        </div>
                        <div className="flex items-center gap-2">
                          {segment.flags?.length > 0 ? (
                            <div className="flex gap-1">
                              {segment.flags.map((flag) => (
                                <Badge key={flag} variant="destructive" className="text-xs px-2 py-1">
                                  <Flag className="h-3 w-3 mr-1" />
                                  {flag}
                                </Badge>
                              ))}
                            </div>
                          ) : (
                            <span className="text-sm text-gray-500">No issues</span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewEvidence(segment)}
                          className="flex items-center gap-1 px-3 py-1 text-xs"
                        >
                          <Eye className="h-3 w-3" />
                          View
                        </Button>
                        {segment.suggestedFix && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleApplyFix(segment)}
                            disabled={applyFixMutation.isPending}
                            className="flex items-center gap-1 px-3 py-1 text-xs"
                          >
                            {applyFixMutation.isPending ? (
                              <RefreshCw className="h-3 w-3 animate-spin" />
                            ) : (
                              <Wrench className="h-3 w-3" />
                            )}
                            {fixApplied ? "See Your Fix" : "Apply Fix"}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Evidence Modal */}
          <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogContent className="max-w-5xl max-h-[95vh] overflow-hidden flex flex-col">
              <DialogHeader className="flex-shrink-0">
                <DialogTitle className="flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Segment Evidence - #{selectedSegment?.segmentIndex !== undefined ? selectedSegment.segmentIndex + 1 : selectedSegment?.index}
                </DialogTitle>
              </DialogHeader>
              <div className="flex-1 overflow-y-auto space-y-6 p-1">
                {selectedSegment && (
                  <div className="space-y-6">
                    {/* Score and Flags */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm">Score</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-center gap-2">
                            <span className={`text-2xl font-bold ${getScoreColor(selectedSegment.score)}`}>
                              {selectedSegment.score}
                            </span>
                            {getScoreIcon(selectedSegment.score)}
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm">Issues Found</CardTitle>
                        </CardHeader>
                        <CardContent>
                          {selectedSegment.flags?.length > 0 ? (
                            <div className="flex gap-1 flex-wrap">
                              {selectedSegment.flags.map((flag: string) => {
                                // If fix is applied, show "fixed" status
                                const displayFlag = fixApplied ? `fixed ${flag}` : flag;
                                const badgeVariant = fixApplied ? "default" : "destructive";
                                const badgeClass = fixApplied ? "text-xs bg-green-100 text-green-800 border-green-200" : "text-xs";
                                
                                return (
                                  <Badge key={flag} variant={badgeVariant} className={badgeClass}>
                                    <Flag className="h-3 w-3 mr-1" />
                                    {displayFlag}
                                  </Badge>
                                );
                              })}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">No issues found</span>
                          )}
                        </CardContent>
                      </Card>
                    </div>

                    {/* Source and Target Text - Flexible Height Container */}
                    <Card className="flex flex-col max-h-96">
                      <CardHeader className="pb-3 flex-shrink-0">
                        <CardTitle className="text-sm">Source & Target Text Comparison</CardTitle>
                        {/* Debug info */}
                        {taskData && (
                          <div className="text-xs text-gray-500 mt-1">
                            Debug: Task language = {taskData.task?.language}
                          </div>
                        )}
                      </CardHeader>
                      <CardContent className="flex-1 overflow-hidden">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
                          <div className="flex flex-col h-full">
                            <div className="flex items-center gap-3 mb-2">
                              <LanguageFlag language="en" size="md" showName={true} />
                            </div>
                            <div className="bg-gray-50 p-3 rounded-md font-mono text-sm flex-1 overflow-y-auto border">
                              <ErrorSpanHighlighter
                                text={selectedSegment.sourceText || 'Source text not available'}
                                errorSpan={originalErrorSpans?.source}
                                isFixed={fixApplied}
                              />
                            </div>
                          </div>
                          <div className="flex flex-col h-full">
                            <div className="flex items-center gap-3 mb-2">
                              <LanguageFlag 
                                language={taskData?.task?.language || 'en'} 
                                size="md" 
                                showName={true} 
                              />
                            </div>
                            <div className="bg-gray-50 p-3 rounded-md font-mono text-sm flex-1 overflow-y-auto border">
                              {isEditing ? (
                                <div className="space-y-2">
                                  <textarea
                                    value={editedText}
                                    onChange={(e) => setEditedText(e.target.value)}
                                    className="w-full h-32 p-2 border rounded-md font-mono text-sm resize-none"
                                    placeholder="Enter target text..."
                                  />
                                  <div className="flex gap-2">
                                    <Button
                                      size="sm"
                                      onClick={handleSaveEdit}
                                      className="bg-green-600 hover:bg-green-700"
                                    >
                                      <Check className="h-3 w-3 mr-1" />
                                      Save
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={handleCancelEditing}
                                    >
                                      <X className="h-3 w-3 mr-1" />
                                      Cancel
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  <ErrorSpanHighlighter
                                    text={selectedSegment.targetText || 'Target text not available'}
                                    errorSpan={originalErrorSpans?.target}
                                    isFixed={fixApplied}
                                    suggestedFix={selectedSegment.suggestedFix}
                                  />
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={handleStartEditing}
                                    className="mt-2"
                                  >
                                    <Edit className="h-3 w-3 mr-1" />
                                    Edit Text
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Suggested Fix / Fix Applied Status */}
                    {selectedSegment.suggestedFix && (
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm flex items-center gap-2">
                            {fixApplied ? (
                              <>
                                <CheckCircle className="h-4 w-4 text-green-600" />
                                Fix Applied
                              </>
                            ) : (
                              <>
                                <Lightbulb className="h-4 w-4" />
                                Suggested Fix
                              </>
                            )}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {fixApplied ? (
                            <div className="space-y-3">
                              <div className="bg-green-50 p-3 rounded-md border border-green-200">
                                <div className="flex items-center gap-2 mb-2">
                                  <CheckCircle className="h-4 w-4 text-green-600" />
                                  <p className="text-sm font-medium text-green-800">
                                    Fix Applied Successfully
                                  </p>
                                </div>
                                <p className="text-sm text-green-700">
                                  The problematic text has been replaced with the suggested fix. The segment has been re-evaluated with a new score.
                                </p>
        {selectedSegment.suggestedFix && (
          <div className="mt-2 p-2 bg-green-100 rounded border border-green-300">
            <p className="text-xs text-green-600 font-medium">Applied fix:</p>
            <p className="text-sm text-green-800">
              {originalErrorSpans?.target && selectedSegment.suggestedFix ? (
                <>
                  <span className="line-through text-red-600">{originalErrorSpans.target}</span>
                  <span className="mx-2">→</span>
                  <span className="font-semibold">{selectedSegment.suggestedFix}</span>
                </>
              ) : (
                selectedSegment.suggestedFix
              )}
            </p>
          </div>
        )}
                              </div>
                              {isReEvaluating && (
                                <div className="flex items-center gap-2 text-sm text-blue-600">
                                  <RefreshCw className="h-4 w-4 animate-spin" />
                                  Re-evaluating segment...
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <div className="bg-blue-50 p-3 rounded-md">
                                <p className="text-sm">{selectedSegment.suggestedFix}</p>
                              </div>
                              <div className="mt-3">
                                <Button
                                  onClick={() => {
                                    handleApplyFix(selectedSegment);
                                  }}
                                  disabled={applyFixMutation.isPending || isReEvaluating}
                                  className="flex items-center gap-2"
                                >
                                  {applyFixMutation.isPending ? (
                                    <RefreshCw className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Wrench className="h-4 w-4" />
                                  )}
                                  Apply This Fix
                                </Button>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )}

                    {/* Evidence Details - Marketer Friendly UI */}
                    {selectedSegment.evidence && (
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm flex items-center gap-2">
                            <BarChart3 className="h-4 w-4" />
                            Quality Analysis
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {/* Error Spans */}
                            {selectedSegment.evidence.error_spans && (
                              <div className="space-y-3">
                                <h4 className="font-medium text-sm text-gray-900">Issues Identified</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {selectedSegment.evidence.error_spans.source && (
                                    <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                      <div className="flex items-center gap-2 mb-2">
                                        <AlertTriangle className="h-4 w-4 text-red-600" />
                                        <span className="text-sm font-medium text-red-900">Source Text Issue</span>
                                      </div>
                                      <p className="text-sm text-red-800">{selectedSegment.evidence.error_spans.source}</p>
                                    </div>
                                  )}
                                  {selectedSegment.evidence.error_spans.target && (
                                    <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                      <div className="flex items-center gap-2 mb-2">
                                        <AlertTriangle className="h-4 w-4 text-red-600" />
                                        <span className="text-sm font-medium text-red-900">Translation Issue</span>
                                      </div>
                                      <p className="text-sm text-red-800">{selectedSegment.evidence.error_spans.target}</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Heuristics */}
                            {selectedSegment.evidence.heuristics && Object.keys(selectedSegment.evidence.heuristics).length > 0 && (
                              <div className="space-y-3">
                                <h4 className="font-medium text-sm text-gray-900">Quality Checks</h4>
                                <div className="space-y-2">
                                  {Object.entries(selectedSegment.evidence.heuristics).map(([key, value]) => (
                                    <div key={key} className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                                      <div className="flex items-center gap-2 mb-1">
                                        <Flag className="h-4 w-4 text-yellow-600" />
                                        <span className="text-sm font-medium text-yellow-900 capitalize">
                                          {key.replace(/_/g, ' ')}
                                        </span>
                                      </div>
                                      <p className="text-sm text-yellow-800">{String(value)}</p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* No Issues Found */}
                            {(!selectedSegment.evidence.error_spans || 
                              (!selectedSegment.evidence.error_spans.source && !selectedSegment.evidence.error_spans.target)) &&
                             (!selectedSegment.evidence.heuristics || Object.keys(selectedSegment.evidence.heuristics).length === 0) && (
                              <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                                <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                                <h4 className="font-medium text-green-900 mb-1">No Issues Found</h4>
                                <p className="text-sm text-green-800">
                                  This segment passed all quality checks and shows excellent translation quality.
                                </p>
                              </div>
                            )}

                            {/* Additional Insights */}
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                              <div className="flex items-center gap-2 mb-2">
                                <Lightbulb className="h-4 w-4 text-blue-600" />
                                <span className="text-sm font-medium text-blue-900">AI Analysis</span>
                              </div>
                              <p className="text-sm text-blue-800">
                                This analysis is powered by GPT-4 and includes automated quality checks for accuracy, 
                                fluency, and consistency. The AI evaluates translation quality across multiple criteria 
                                to ensure your content meets professional standards.
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}