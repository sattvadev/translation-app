import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ContentEditor from '../components/ContentEditor';
import { contentService, ContentDocument, ContentTranslation } from '../services/contentService';
import './ContentEditorPage.css';

interface ContentEditorPageProps {
  projectId?: string;
}

// Comprehensive language list
const LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'es', name: 'Spanish', flag: '🇪🇸' },
  { code: 'fr', name: 'French', flag: '🇫🇷' },
  { code: 'de', name: 'German', flag: '🇩🇪' },
  { code: 'it', name: 'Italian', flag: '🇮🇹' },
  { code: 'pt', name: 'Portuguese', flag: '🇵🇹' },
  { code: 'nl', name: 'Dutch', flag: '🇳🇱' },
  { code: 'ru', name: 'Russian', flag: '🇷🇺' },
  { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
  { code: 'ko', name: 'Korean', flag: '🇰🇷' },
  { code: 'zh', name: 'Chinese', flag: '🇨🇳' },
  { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
  { code: 'hi', name: 'Hindi', flag: '🇮🇳' },
  { code: 'th', name: 'Thai', flag: '🇹🇭' },
  { code: 'vi', name: 'Vietnamese', flag: '🇻🇳' },
  { code: 'pl', name: 'Polish', flag: '🇵🇱' },
  { code: 'tr', name: 'Turkish', flag: '🇹🇷' },
  { code: 'sv', name: 'Swedish', flag: '🇸🇪' },
  { code: 'da', name: 'Danish', flag: '🇩🇰' },
  { code: 'no', name: 'Norwegian', flag: '🇳🇴' },
  { code: 'fi', name: 'Finnish', flag: '🇫🇮' },
  { code: 'cs', name: 'Czech', flag: '🇨🇿' },
  { code: 'hu', name: 'Hungarian', flag: '🇭🇺' },
  { code: 'ro', name: 'Romanian', flag: '🇷🇴' },
  { code: 'bg', name: 'Bulgarian', flag: '🇧🇬' },
  { code: 'hr', name: 'Croatian', flag: '🇭🇷' },
  { code: 'sk', name: 'Slovak', flag: '🇸🇰' },
  { code: 'sl', name: 'Slovenian', flag: '🇸🇮' },
  { code: 'et', name: 'Estonian', flag: '🇪🇪' },
  { code: 'lv', name: 'Latvian', flag: '🇱🇻' },
  { code: 'lt', name: 'Lithuanian', flag: '🇱🇹' },
  { code: 'el', name: 'Greek', flag: '🇬🇷' },
  { code: 'he', name: 'Hebrew', flag: '🇮🇱' },
  { code: 'uk', name: 'Ukrainian', flag: '🇺🇦' },
  { code: 'be', name: 'Belarusian', flag: '🇧🇾' },
  { code: 'mk', name: 'Macedonian', flag: '🇲🇰' },
  { code: 'sq', name: 'Albanian', flag: '🇦🇱' },
  { code: 'sr', name: 'Serbian', flag: '🇷🇸' },
  { code: 'bs', name: 'Bosnian', flag: '🇧🇦' },
  { code: 'mt', name: 'Maltese', flag: '🇲🇹' },
  { code: 'is', name: 'Icelandic', flag: '🇮🇸' },
  { code: 'ga', name: 'Irish', flag: '🇮🇪' },
  { code: 'cy', name: 'Welsh', flag: '🇬🇧' },
  { code: 'eu', name: 'Basque', flag: '🇪🇸' },
  { code: 'ca', name: 'Catalan', flag: '🇪🇸' },
  { code: 'gl', name: 'Galician', flag: '🇪🇸' },
];

const ContentEditorPage: React.FC<ContentEditorPageProps> = ({ projectId: propProjectId }) => {
  const { projectId: paramProjectId, contentId } = useParams<{ projectId: string; contentId?: string }>();
  const navigate = useNavigate();
  
  const projectId = propProjectId || paramProjectId;
  
  const [document, setDocument] = useState<ContentDocument | null>(null);
  const [translations, setTranslations] = useState<ContentTranslation[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTranslations, setShowTranslations] = useState(false);
  // const [targetLanguage, setTargetLanguage] = useState('es'); // Default to Spanish - replaced with selectedLanguages
  const [sourceLanguage, setSourceLanguage] = useState('en'); // Default to English
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(['es', 'de']); // Multiple target languages
  const [realtimeTranslations, setRealtimeTranslations] = useState<Record<string, string>>({});
  const [isRealtimeEnabled, setIsRealtimeEnabled] = useState(true);
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);


  useEffect(() => {
    if (contentId) {
      loadDocument();
    } else {
      setLoading(false);
    }
  }, [contentId]);

  // Remove source language from selected target languages when source language changes
  useEffect(() => {
    setSelectedLanguages(prev => prev.filter(lang => lang !== sourceLanguage));
  }, [sourceLanguage]);

  const loadDocument = async () => {
    if (!contentId) return;
    
    try {
      setLoading(true);
      const response = await contentService.getContentDocument(contentId);
      setDocument(response.document);
      setTranslations(response.document.translations || []);
      setSourceLanguage(response.document.language);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load document');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (content: string) => {
    if (!document) return;
    
    try {
      setSaving(true);
      await contentService.updateContentDocument(document.id, { content });
      setDocument(prev => prev ? { ...prev, content, updatedAt: new Date().toISOString() } : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save document');
    } finally {
      setSaving(false);
    }
  };

  const handleTranslate = async (text: string, position: { start: number; end: number }) => {
    console.log('ContentEditorPage handleTranslate called with:', { text, position, document: !!document });
    if (!document) {
      console.log('No document found, returning');
      return;
    }
    
    try {
      console.log('Starting translation...');
      setTranslating(true);
      const translation = await contentService.translateSelectedText(
        text,
        sourceLanguage,
        selectedLanguages[0] || 'es', // Use first selected language
        document.id,
        position
      );
      
      console.log('Translation result:', translation);
      setTranslations(prev => [...prev, translation]);
    } catch (err) {
      console.error('Translation error:', err);
      setError(err instanceof Error ? err.message : 'Failed to translate text');
    } finally {
      setTranslating(false);
    }
  };

  const handleRemoveTranslation = async (translationId: string) => {
    try {
      console.log('🗑️ Removing translation:', translationId);
      
      // Call the API to delete from database
      await contentService.deleteContentTranslation(translationId);
      
      // Remove from local state
      setTranslations(prev => prev.filter(t => t.id !== translationId));
      
      console.log('✅ Translation removed successfully');
    } catch (error) {
      console.error('❌ Failed to remove translation:', error);
      setError(error instanceof Error ? error.message : 'Failed to remove translation');
    }
  };

  // Export individual translation
  const handleExportTranslation = async (languageCode: string, translatedContent: string, format: 'html' | 'docx') => {
    try {
      const lang = LANGUAGES.find(l => l.code === languageCode);
      const baseFileName = `${document?.title || 'content'}_${languageCode}`;
      
      if (format === 'html') {
        const fileName = `${baseFileName}.html`;
        
        // Create HTML content with proper structure
        const htmlContent = `
<!DOCTYPE html>
<html lang="${languageCode}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${document?.title || 'Content'} - ${lang?.name}</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            color: #333;
        }
        h1, h2, h3 { color: #2c3e50; }
        .meta { color: #7f8c8d; font-size: 0.9em; margin-bottom: 20px; }
    </style>
</head>
<body>
    <div class="meta">
        <strong>Language:</strong> ${lang?.name} (${languageCode.toUpperCase()})<br>
        <strong>Exported:</strong> ${new Date().toLocaleString()}
    </div>
    <div class="content">
        ${translatedContent}
    </div>
</body>
</html>`;

        // Create and download the file
        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = window.document.createElement('a');
        a.href = url;
        a.download = fileName;
        window.document.body.appendChild(a);
        a.click();
        window.document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        console.log(`✅ Exported ${lang?.name} translation as ${fileName}`);
      } else if (format === 'docx') {
        const fileName = baseFileName;
        console.log(`🔄 Requesting DOCX export for ${languageCode}`);

        const response = await fetch('/api/export/docx-from-html', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({ 
            htmlContent: translatedContent, 
            fileName: fileName 
          }),
        });

        if (!response.ok) {
          throw new Error(`Failed to export DOCX: ${response.statusText}`);
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = window.document.createElement('a');
        a.href = url;
        a.download = `${fileName}.docx`;
        window.document.body.appendChild(a);
        a.click();
        window.document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        console.log(`✅ Exported ${lang?.name} translation as ${fileName}.docx`);
      }
    } catch (error) {
      console.error('❌ Failed to export translation:', error);
      setError(error instanceof Error ? error.message : 'Failed to export translation');
    }
  };

  // Handle multiple language selection
  const handleLanguageToggle = (languageCode: string) => {
    setSelectedLanguages(prev => {
      if (prev.includes(languageCode)) {
        return prev.filter(lang => lang !== languageCode);
      } else {
        return [...prev, languageCode];
      }
    });
  };

  // Real-time translation function
  const handleRealtimeTranslation = async (text: string) => {
    console.log('🔄 handleRealtimeTranslation called with:', { text, isRealtimeEnabled, selectedLanguages });
    
    if (!isRealtimeEnabled || !text.trim()) {
      console.log('❌ Real-time translation skipped:', { isRealtimeEnabled, textLength: text.trim().length });
      setRealtimeTranslations({}); // Clear translations if real-time is off or text is empty
      return;
    }

    // Check if text has meaningful content (at least 3 characters)
    if (text.trim().length < 3) {
      console.log('❌ Text too short for translation:', text);
      return;
    }

    console.log('🔄 Real-time translation for full text:', text);

    // Translate the entire text to all selected languages
    const translationPromises = selectedLanguages.map(async (lang) => {
      try {
        const response = await fetch('/api/translate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text: text, // Translate the entire text, not just the last sentence
            sourceLanguage,
            targetLanguage: lang,
          }),
        });

        if (response.ok) {
          const result = await response.json();
          // Preserve HTML structure by maintaining line breaks and formatting
          const formattedTranslation = result.translatedText
            .replace(/\n/g, '<br>') // Convert line breaks to HTML
            .replace(/\s{2,}/g, '&nbsp;&nbsp;'); // Preserve multiple spaces
          return { language: lang, translation: formattedTranslation };
        }
      } catch (error) {
        console.error(`Translation error for ${lang}:`, error);
      }
      return null;
    });

    const results = await Promise.all(translationPromises);
    
    // Update real-time translations with the full translated text
    setRealtimeTranslations(prev => {
      const updated = { ...prev };
      results.forEach(result => {
        if (result) {
          updated[result.language] = result.translation;
        }
      });
      return updated;
    });
  };

  const handleExportHTML = async () => {
    if (!document) return;
    
    try {
      const blob = await contentService.exportContentAsHTML(document.id, selectedLanguages[0] || 'es');
      contentService.downloadBlob(blob, `${document.title}_${selectedLanguages[0] || 'es'}.html`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export document');
    }
  };

  const handleExportPDF = async () => {
    if (!document) return;
    
    try {
      const blob = await contentService.exportContentAsPDF(document.id, selectedLanguages[0] || 'es');
      contentService.downloadBlob(blob, `${document.title}_${selectedLanguages[0] || 'es'}.pdf.html`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export PDF');
    }
  };

  const handleExportWord = async () => {
    if (!document) return;
    
    try {
      const blob = await contentService.exportContentAsWord(document.id, selectedLanguages[0] || 'es');
      contentService.downloadBlob(blob, `${document.title}_${selectedLanguages[0] || 'es'}.doc`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export Word document');
    }
  };

  const handleCreateNew = async () => {
    if (!projectId) return;
    
    try {
      const response = await contentService.createContentDocument(projectId, {
        title: 'New Document',
        content: 'Start writing your content here...',
        language: sourceLanguage
      });
      
      navigate(`/projects/${projectId}/content/${response.document.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create document');
    }
  };

  if (loading) {
    return (
      <div className="content-editor-page">
        <div className="loading">Loading document...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="content-editor-page">
        <div className="error">
          <h3>Error</h3>
          <p>{error}</p>
          <button onClick={() => setError(null)}>Dismiss</button>
        </div>
      </div>
    );
  }

  return (
    <div className="content-editor-page">
      <div className="content-editor-header">
        {/* Navigation & Title Section */}
        <div className="header-nav">
          <button
            onClick={() => navigate(`/projects/${projectId}`)}
            className="back-btn"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
            Back to Project
          </button>
          
          <div className="document-title-section">
            {document ? (
              <h1 className="document-title">{document.title}</h1>
            ) : (
              <h1 className="document-title">New Document</h1>
            )}
          </div>

          <div className="document-meta-section">
            {document ? (
              <div className="document-meta">
                <div className="meta-item">
                  <span className="meta-label">Language</span>
                  <span className="meta-value">{document.language.toUpperCase()}</span>
                </div>
                <div className="meta-item">
                  <span className="meta-label">Translations</span>
                  <span className="meta-value">{translations.length}</span>
                </div>
                <div className="meta-item">
                  <span className="meta-label">Last updated</span>
                  <span className="meta-value">{new Date(document.updatedAt).toLocaleDateString()}</span>
                </div>
              </div>
            ) : (
              <div className="document-meta">
                <div className="meta-item">
                  <span className="meta-label">Language</span>
                  <span className="meta-value">{sourceLanguage.toUpperCase()}</span>
                </div>
                <div className="meta-item">
                  <span className="meta-label">Translations</span>
                  <span className="meta-value">{translations.length}</span>
                </div>
                <div className="meta-item">
                  <span className="meta-label">Last updated</span>
                  <span className="meta-value">{new Date().toLocaleDateString()}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Language Controls Section */}
        <div className="language-controls-section">
          <div className="language-controls">
            <div className="source-language-control">
              <label className="control-label">SOURCE</label>
              <div className="language-select-wrapper">
                <select 
                  value={sourceLanguage} 
                  onChange={(e) => setSourceLanguage(e.target.value)}
                  className="language-select"
                >
                  {LANGUAGES.map(lang => (
                    <option key={lang.code} value={lang.code}>
                      {lang.flag} {lang.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="target-languages-control">
              <label className="control-label">TARGET LANGUAGES</label>
              <div className="language-tags-container">
                <div className="language-tags">
                  {selectedLanguages.map(langCode => {
                    const lang = LANGUAGES.find(l => l.code === langCode);
                    return (
                      <span key={langCode} className="language-tag">
                        {lang?.flag} {lang?.name}
                        <button 
                          onClick={() => handleLanguageToggle(langCode)}
                          className="remove-lang"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                          </svg>
                        </button>
                      </span>
                    );
                  })}
                  <button 
                    className="add-language-btn"
                    onClick={() => {
                      console.log('Add language button clicked, current state:', showLanguageSelector);
                      setShowLanguageSelector(!showLanguageSelector);
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="12" y1="5" x2="12" y2="19"></line>
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                    </svg>
                    Add
                  </button>
                </div>
                {showLanguageSelector && (
                  <div className="language-selector">
                    <div className="language-selector-header">
                      <span>Select Languages</span>
                      <button 
                        className="close-selector-btn"
                        onClick={() => setShowLanguageSelector(false)}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <line x1="18" y1="6" x2="6" y2="18"></line>
                          <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                      </button>
                    </div>
                    <div className="language-grid">
                      {LANGUAGES.filter(lang => lang.code !== sourceLanguage).map(lang => (
                        <button
                          key={lang.code}
                          className={`language-option ${selectedLanguages.includes(lang.code) ? 'selected' : ''}`}
                          onClick={() => {
                            console.log('Language selected:', lang.name, lang.code);
                            handleLanguageToggle(lang.code);
                          }}
                        >
                          {lang.flag} {lang.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="realtime-toggle-control">
              <label className="toggle-label">
                <input 
                  type="checkbox" 
                  checked={isRealtimeEnabled} 
                  onChange={(e) => setIsRealtimeEnabled(e.target.checked)} 
                  className="toggle-input"
                />
                <span className="toggle-slider"></span>
                <span className="toggle-text">Real-time</span>
              </label>
            </div>
          </div>
        </div>

        {/* Action Buttons Section */}
        <div className="header-actions">
          {!document && (
            <button onClick={handleCreateNew} className="action-btn primary-btn">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14,2 14,8 20,8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
                <polyline points="10,9 9,9 8,9"></polyline>
              </svg>
              Create New Document
            </button>
          )}
          
          {document && (
            <>
              <button 
                className="action-btn secondary-btn"
                onClick={() => setShowTranslations(!showTranslations)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                </svg>
                Translations ({translations.length})
              </button>
              
              <div className="export-dropdown">
                <button className="action-btn secondary-btn export-btn">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14,2 14,8 20,8"></polyline>
                    <line x1="16" y1="13" x2="8" y2="13"></line>
                    <line x1="16" y1="17" x2="8" y2="17"></line>
                    <polyline points="10,9 9,9 8,9"></polyline>
                  </svg>
                  Export
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="6,9 12,15 18,9"></polyline>
                  </svg>
                </button>
                <div className="export-options">
                  <button onClick={handleExportHTML} className="export-option">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="16,18 22,12 16,6"></polyline>
                      <polyline points="8,6 2,12 8,18"></polyline>
                    </svg>
                    Export as HTML
                  </button>
                  <button onClick={handleExportPDF} className="export-option">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                      <polyline points="14,2 14,8 20,8"></polyline>
                    </svg>
                    Export as PDF
                  </button>
                  <button onClick={handleExportWord} className="export-option">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                      <polyline points="14,2 14,8 20,8"></polyline>
                    </svg>
                    Export as Word
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="content-editor-main">
        <div className="editor-section">
          {document ? (
            <ContentEditor
              initialContent={document.content}
              onSave={handleSave}
              onTranslate={handleTranslate}
              onRealtimeTranslation={handleRealtimeTranslation}
              readOnly={false}
            />
          ) : (
            <div className="welcome-section">
              <h2>Welcome to the Content Editor</h2>
              <p>Create rich content with built-in translation capabilities.</p>
              <div className="features">
                <div className="feature">
                  <h3>✏️ Rich Text Editing</h3>
                  <p>Format your content with headers, lists, bold, italic, and more.</p>
                </div>
                <div className="feature">
                  <h3>🌐 Highlight & Translate</h3>
                  <p>Select any text and translate it instantly with AI.</p>
                </div>
                <div className="feature">
                  <h3>📄 Export Options</h3>
                  <p>Export your content as HTML, PDF, or Word documents.</p>
                </div>
              </div>
              <button onClick={handleCreateNew} className="create-btn large">
                📝 Create Your First Document
              </button>
            </div>
          )}
        </div>

        {showTranslations && translations.length > 0 && (
          <div className="translations-panel">
            <h3>Saved Translations</h3>
            <div className="translations-list">
              {translations
                .filter(t => selectedLanguages.includes(t.targetLanguage))
                .map(translation => (
                  <div key={translation.id} className="translation-item">
                    <button 
                      className="translation-close-btn"
                      onClick={() => handleRemoveTranslation(translation.id)}
                      title="Remove translation"
                    >
                      ✕
                    </button>
                    <div className="translation-source">
                      <strong>Source:</strong> {translation.sourceText}
                    </div>
                    <div className="translation-target">
                      <strong>Target:</strong> {translation.targetText}
                    </div>
                    <div className="translation-meta">
                      {translation.isApproved ? '✅ Approved' : '⏳ Pending'}
                      <span>• {new Date(translation.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

      </div>

      {/* Real-time Translation Tabs - Below Editor */}
      {isRealtimeEnabled && selectedLanguages.length > 0 && (
        <div className="realtime-translations">
          <div className="translation-tabs">
            {selectedLanguages.map(langCode => {
              const lang = LANGUAGES.find(l => l.code === langCode);
              return (
                <div key={langCode} className="translation-tab">
                  <div className="tab-header">
                    <div className="tab-title">
                      {lang?.flag} {lang?.name}
                    </div>
                    <div className="tab-actions">
                      {realtimeTranslations[langCode] && (
                        <div className="export-translation-dropdown">
                          <button 
                            className="export-translation-btn"
                            title={`Export ${lang?.name} translation`}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                              <polyline points="14,2 14,8 20,8"></polyline>
                              <line x1="16" y1="13" x2="8" y2="13"></line>
                              <line x1="16" y1="17" x2="8" y2="17"></line>
                              <polyline points="10,9 9,9 8,9"></polyline>
                            </svg>
                            Export
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <polyline points="6,9 12,15 18,9"></polyline>
                            </svg>
                          </button>
                          <div className="export-translation-options">
                            <button
                              onClick={() => handleExportTranslation(langCode, realtimeTranslations[langCode], 'html')}
                              className="export-option"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="16,18 22,12 16,6"></polyline>
                                <polyline points="8,6 2,12 8,18"></polyline>
                              </svg>
                              Export as HTML
                            </button>
                            <button
                              onClick={() => handleExportTranslation(langCode, realtimeTranslations[langCode], 'docx')}
                              className="export-option"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                <polyline points="14,2 14,8 20,8"></polyline>
                              </svg>
                              Export as Word
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="tab-content">
                    {realtimeTranslations[langCode] ? (
                      <div 
                        className="realtime-translation"
                        dangerouslySetInnerHTML={{ __html: realtimeTranslations[langCode] }}
                      />
                    ) : (
                      <div className="no-translation">
                        Start typing to see real-time translation...
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {(saving || translating) && (
        <div className="status-overlay">
          <div className="status-message">
            {saving && '💾 Saving...'}
            {translating && '🌐 Translating...'}
          </div>
        </div>
      )}
    </div>
  );
};

export default ContentEditorPage;
