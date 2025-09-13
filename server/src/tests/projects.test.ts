import request from 'supertest';
import app from '../index';

describe('Projects API', () => {
  describe('POST /api/projects', () => {
    it('should create a new project', async () => {
      const projectData = {
        name: 'test-project',
        title: 'Test Project'
      };

      const response = await request(app)
        .post('/api/projects')
        .send(projectData)
        .expect(201);

      expect(response.body).toHaveProperty('project');
      expect(response.body.project).toHaveProperty('id');
      expect(response.body.project.name).toBe(projectData.name);
      expect(response.body.project.title).toBe(projectData.title);
      expect(response.body.project).toHaveProperty('createdAt');
      expect(response.body.project).toHaveProperty('updatedAt');
    });

    it('should return 400 if name is missing', async () => {
      const projectData = {
        title: 'Test Project'
      };

      await request(app)
        .post('/api/projects')
        .send(projectData)
        .expect(400);
    });

    it('should return 400 if title is missing', async () => {
      const projectData = {
        name: 'test-project'
      };

      await request(app)
        .post('/api/projects')
        .send(projectData)
        .expect(400);
    });
  });

  describe('GET /api/projects', () => {
    it('should return list of projects', async () => {
      const response = await request(app)
        .get('/api/projects')
        .expect(200);

      expect(response.body).toHaveProperty('projects');
      expect(Array.isArray(response.body.projects)).toBe(true);
    });
  });
});
