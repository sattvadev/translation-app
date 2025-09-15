import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Save, Eye, EyeOff, Key, Brain, AlertCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

// API for settings
const settingsApi = {
  get: async () => {
    const response = await fetch('/api/settings');
    if (!response.ok) {
      throw new Error('Failed to fetch settings');
    }
    return response.json();
  },
  update: async (data: { openaiApiKey?: string; evaluationEnabled?: boolean }) => {
    const response = await fetch('/api/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error('Failed to update settings');
    }
    return response.json();
  },
  testApiKey: async (apiKey: string) => {
    const response = await fetch('/api/settings/test-api-key', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ apiKey }),
    });
    if (!response.ok) {
      throw new Error('Failed to test API key');
    }
    return response.json();
  },
};

export default function SettingsPage() {
  const [showApiKey, setShowApiKey] = useState(false);
  const [isTestingKey, setIsTestingKey] = useState(false);
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: settingsApi.get,
  });

  const updateSettingsMutation = useMutation({
    mutationFn: settingsApi.update,
    onSuccess: () => {
      toast.success('Settings saved successfully');
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: (error: any) => {
      const errorMessage = error?.response?.data?.details || error?.message || 'Unknown error';
      toast.error(`Failed to save settings: ${errorMessage}`);
      console.error('Settings error:', error);
    },
  });

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const openaiApiKey = formData.get('openaiApiKey') as string;
    const evaluationEnabled = formData.get('evaluationEnabled') === 'on';

    console.log('Saving settings:', { openaiApiKey, evaluationEnabled });
    
    updateSettingsMutation.mutate({
      openaiApiKey,
      evaluationEnabled,
    });
  };

  const handleTestApiKey = async () => {
    if (!settings?.openaiApiKey) {
      toast.error('Please enter an API key first');
      return;
    }

    setIsTestingKey(true);
    try {
      const result = await settingsApi.testApiKey(settings.openaiApiKey);
      if ((result as any).valid) {
        toast.success('API key is valid!');
      } else {
        toast.error('API key appears to be invalid');
      }
    } catch (error) {
      toast.error('Failed to test API key');
    } finally {
      setIsTestingKey(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 max-w-4xl">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">
            Configure your application settings and API keys
          </p>
        </div>

        <Separator />

        {/* AI Evaluation Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5" />
              AI Evaluation Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div className="space-y-2">
                <p className="text-sm font-medium text-blue-900">
                  AI-Powered Quality Evaluation
                </p>
                <p className="text-sm text-blue-700">
                  Enable AI evaluation to get detailed quality scores, flags, and suggested fixes for your translations. 
                  This feature uses OpenAI's GPT models to analyze translation quality across multiple criteria.
                </p>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="evaluationEnabled" className="text-base font-medium">
                      Enable AI Evaluation
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Allow the system to evaluate translation quality using AI
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    id="evaluationEnabled"
                    name="evaluationEnabled"
                    defaultChecked={settings?.evaluationEnabled}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="openaiApiKey" className="text-base font-medium">
                    OpenAI API Key
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Your OpenAI API key for AI evaluation. Get one from{' '}
                    <a
                      href="https://platform.openai.com/api-keys"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      OpenAI Platform
                    </a>
                    .
                    <br />
                    <strong>Note:</strong> For persistent storage, add your API key to the server's .env file as OPENAI_API_KEY.
                  </p>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        id="openaiApiKey"
                        name="openaiApiKey"
                        type={showApiKey ? 'text' : 'password'}
                        placeholder="sk-..."
                        defaultValue={settings?.openaiApiKey}
                        className="pr-10"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3"
                        onClick={() => setShowApiKey(!showApiKey)}
                      >
                        {showApiKey ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleTestApiKey}
                      disabled={isTestingKey || !settings?.openaiApiKey}
                    >
                      {isTestingKey ? 'Testing...' : 'Test Key'}
                    </Button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 pt-4">
                <Button
                  type="submit"
                  disabled={updateSettingsMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {updateSettingsMutation.isPending ? 'Saving...' : 'Save Settings'}
                </Button>
                {settings?.openaiApiKey && (
                  <Badge variant="secondary" className="bg-green-100 text-green-800">
                    <Key className="h-3 w-3 mr-1" />
                    API Key Configured
                  </Badge>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Evaluation Features Info */}
        <Card>
          <CardHeader>
            <CardTitle>AI Evaluation Features</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <h4 className="font-medium">Quality Criteria</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Adequacy (35%) - Meaning conveyance</li>
                  <li>• Fluency (20%) - Natural language flow</li>
                  <li>• Faithfulness (20%) - No hallucinations</li>
                  <li>• Terminology (15%) - Consistent terms</li>
                  <li>• Accuracy (10%) - Numbers & entities</li>
                </ul>
              </div>
              <div className="space-y-3">
                <h4 className="font-medium">Smart Features</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Automatic flag detection</li>
                  <li>• Suggested fixes</li>
                  <li>• Batch processing</li>
                  <li>• Heuristic validation</li>
                  <li>• Real-time evaluation</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
