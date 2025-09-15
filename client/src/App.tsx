import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

import ProjectDetail from './pages/ProjectDetail';
import ProjectsPage from './pages/ProjectsPage';
import SettingsPage from './pages/SettingsPage';
import TaskDetail from './pages/TaskDetail';
import ContentEditorPage from './pages/ContentEditorPage';

import { Toaster } from '@/components/ui/sonner';
import { AppShell } from '@/layouts/app-shell';
import { ThemeProvider } from '@/providers/theme-provider';
import { ErrorBoundary } from './components/ErrorBoundary';

const queryClient = new QueryClient();

function App() {
  return (
    <ThemeProvider defaultTheme='system' storageKey='translation-hub-theme'>
      <QueryClientProvider client={queryClient}>
        <Router>
          <AppShell>
            <Routes>
              <Route path='/' element={<ProjectsPage />} />
              <Route 
                path='/projects/:id' 
                element={
                  <ErrorBoundary>
                    <ProjectDetail />
                  </ErrorBoundary>
                } 
              />
              <Route
                path='/projects/:projectId/tasks/:taskId'
                element={
                  <ErrorBoundary>
                    <TaskDetail />
                  </ErrorBoundary>
                }
              />
              <Route
                path='/settings'
                element={
                  <ErrorBoundary>
                    <SettingsPage />
                  </ErrorBoundary>
                }
              />
              <Route
                path='/projects/:projectId/content'
                element={
                  <ErrorBoundary>
                    <ContentEditorPage />
                  </ErrorBoundary>
                }
              />
              <Route
                path='/projects/:projectId/content/:contentId'
                element={
                  <ErrorBoundary>
                    <ContentEditorPage />
                  </ErrorBoundary>
                }
              />
            </Routes>
          </AppShell>
          <Toaster />
        </Router>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
