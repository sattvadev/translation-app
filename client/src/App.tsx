import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

import ProjectDetail from './pages/ProjectDetail';
import ProjectsPage from './pages/ProjectsPage';
import TaskDetail from './pages/TaskDetail';

import { Toaster } from '@/components/ui/sonner';
import { AppShell } from '@/layouts/app-shell';
import { ThemeProvider } from '@/providers/theme-provider';

const queryClient = new QueryClient();

function App() {
  return (
    <ThemeProvider defaultTheme='system' storageKey='translation-hub-theme'>
      <QueryClientProvider client={queryClient}>
        <Router>
          <AppShell>
            <Routes>
              <Route path='/' element={<ProjectsPage />} />
              <Route path='/projects/:id' element={<ProjectDetail />} />
              <Route
                path='/projects/:projectId/tasks/:taskId'
                element={<TaskDetail />}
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
