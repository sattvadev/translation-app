-- Content Editor Tables
-- This is completely separate from existing translation system

-- Content documents table
CREATE TABLE content_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL, -- Rich HTML content
    language VARCHAR(10) DEFAULT 'en',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id),
    project_id UUID REFERENCES projects(id),
    is_published BOOLEAN DEFAULT FALSE,
    metadata JSONB DEFAULT '{}'::jsonb
);

-- Content translations table (for highlight & translate feature)
CREATE TABLE content_translations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES content_documents(id) ON DELETE CASCADE,
    source_text TEXT NOT NULL,
    target_text TEXT NOT NULL,
    source_language VARCHAR(10) NOT NULL,
    target_language VARCHAR(10) NOT NULL,
    position_start INTEGER NOT NULL, -- Character position in document
    position_end INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id),
    is_approved BOOLEAN DEFAULT FALSE
);

-- Content versions table (for version control)
CREATE TABLE content_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES content_documents(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    content TEXT NOT NULL,
    change_summary TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id)
);

-- Indexes for performance
CREATE INDEX idx_content_documents_project_id ON content_documents(project_id);
CREATE INDEX idx_content_documents_created_by ON content_documents(created_by);
CREATE INDEX idx_content_translations_document_id ON content_translations(document_id);
CREATE INDEX idx_content_versions_document_id ON content_versions(document_id);

-- Add content editor permissions to existing roles
INSERT INTO role_permissions (role_id, permission) 
SELECT r.id, 'content:create' 
FROM roles r 
WHERE r.name IN ('admin', 'editor', 'translator')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission) 
SELECT r.id, 'content:read' 
FROM roles r 
WHERE r.name IN ('admin', 'editor', 'translator', 'viewer')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission) 
SELECT r.id, 'content:update' 
FROM roles r 
WHERE r.name IN ('admin', 'editor', 'translator')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission) 
SELECT r.id, 'content:delete' 
FROM roles r 
WHERE r.name IN ('admin', 'editor')
ON CONFLICT DO NOTHING;
