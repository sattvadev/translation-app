import React, { useState, useRef } from 'react';
import { Editor, EditorState, RichUtils, convertFromRaw, convertToRaw, ContentState } from 'draft-js';
import 'draft-js/dist/Draft.css';
import './ContentEditor.css';

interface ContentEditorProps {
  initialContent?: string;
  onSave: (content: string) => void;
  onTranslate?: (text: string, position: { start: number; end: number }) => void;
  onRealtimeTranslation?: (text: string) => void;
  readOnly?: boolean;
}

const ContentEditor: React.FC<ContentEditorProps> = ({
  initialContent = '',
  onSave,
  onTranslate,
  onRealtimeTranslation,
  readOnly = false
}) => {
  const [editorState, setEditorState] = useState(() => {
    if (initialContent) {
      try {
        const contentState = convertFromRaw(JSON.parse(initialContent));
        return EditorState.createWithContent(contentState);
      } catch {
        // Fallback to plain text
        const contentState = ContentState.createFromText(initialContent);
        return EditorState.createWithContent(contentState);
      }
    }
    return EditorState.createEmpty();
  });

  const [selectedText, setSelectedText] = useState('');
  const [selectionRange, setSelectionRange] = useState<{ start: number; end: number } | null>(null);
  const [showTranslateButton, setShowTranslateButton] = useState(false);
  const editorRef = useRef<Editor>(null);

  // Get selected text properly from Draft.js
  const getSelectedText = (editorState: EditorState): string => {
    const selection = editorState.getSelection();
    if (selection.isCollapsed()) return '';
    
    const contentState = editorState.getCurrentContent();
    const startKey = selection.getStartKey();
    const endKey = selection.getEndKey();
    
    if (startKey === endKey) {
      // Selection is within a single block
      const block = contentState.getBlockForKey(startKey);
      return block.getText().slice(
        selection.getStartOffset(),
        selection.getEndOffset()
      );
    } else {
      // Selection spans multiple blocks
      const startBlock = contentState.getBlockForKey(startKey);
      const endBlock = contentState.getBlockForKey(endKey);
      
      let selectedText = startBlock.getText().slice(selection.getStartOffset());
      
      // Add text from blocks in between
      const blockMap = contentState.getBlockMap();
      const startIndex = blockMap.keySeq().indexOf(startKey);
      const endIndex = blockMap.keySeq().indexOf(endKey);
      
      for (let i = startIndex + 1; i < endIndex; i++) {
        const block = blockMap.get(blockMap.keySeq().get(i));
        if (block) {
          selectedText += '\n' + block.getText();
        }
      }
      
      // Add text from end block
      selectedText += '\n' + endBlock.getText().slice(0, selection.getEndOffset());
      
      return selectedText;
    }
  };

  // Handle text selection
  const handleSelectionChange = () => {
    const selection = editorState.getSelection();
    if (!selection.isCollapsed()) {
      const selectedText = getSelectedText(editorState);
      
      if (selectedText.trim().length > 0) {
        console.log('Selection change - Text selected:', selectedText);
        setSelectedText(selectedText);
        setSelectionRange({
          start: selection.getStartOffset(),
          end: selection.getEndOffset()
        });
        setShowTranslateButton(true);
      }
    } else {
      setShowTranslateButton(false);
      setSelectedText('');
      setSelectionRange(null);
    }
  };

  // Handle editor state changes
  const handleEditorChange = (newEditorState: EditorState) => {
    setEditorState(newEditorState);
    
    // Check for selection changes
    const selection = newEditorState.getSelection();
    if (!selection.isCollapsed()) {
      const selectedText = getSelectedText(newEditorState);
      
      if (selectedText.trim().length > 0) {
        console.log('Editor change - Text selected:', selectedText);
        setSelectedText(selectedText);
        setSelectionRange({
          start: selection.getStartOffset(),
          end: selection.getEndOffset()
        });
        setShowTranslateButton(true);
      }
    } else {
      setShowTranslateButton(false);
      setSelectedText('');
      setSelectionRange(null);
    }

    // Real-time translation on content change
    if (onRealtimeTranslation) {
      const contentState = newEditorState.getCurrentContent();
      const plainText = contentState.getPlainText();
      onRealtimeTranslation(plainText);
    }
  };

  // Handle keyboard shortcuts
  const handleKeyCommand = (command: string) => {
    const newState = RichUtils.handleKeyCommand(editorState, command);
    if (newState) {
      setEditorState(newState);
      return 'handled';
    }
    return 'not-handled';
  };

  // Handle inline styles
  const handleInlineStyle = (style: string) => {
    setEditorState(RichUtils.toggleInlineStyle(editorState, style));
  };

  // Handle block styles
  const handleBlockStyle = (blockType: string) => {
    setEditorState(RichUtils.toggleBlockType(editorState, blockType));
  };

  // Handle translate button click
  const handleTranslate = () => {
    console.log('Translate button clicked:', { selectedText, selectionRange, onTranslate });
    console.log('onTranslate function:', typeof onTranslate);
    if (selectedText && selectionRange && onTranslate) {
      console.log('Calling onTranslate with:', { selectedText, selectionRange });
      onTranslate(selectedText, selectionRange);
      setShowTranslateButton(false);
    } else {
      console.log('Missing required data:', { 
        hasSelectedText: !!selectedText, 
        hasSelectionRange: !!selectionRange, 
        hasOnTranslate: !!onTranslate 
      });
    }
  };

  // Handle mouse up event to detect text selection
  const handleMouseUp = () => {
    setTimeout(() => {
      const selection = editorState.getSelection();
      if (!selection.isCollapsed()) {
        const selectedText = getSelectedText(editorState);
        
        if (selectedText.trim().length > 0) {
          console.log('Mouse up - Text selected:', selectedText);
          setSelectedText(selectedText);
          setSelectionRange({
            start: selection.getStartOffset(),
            end: selection.getEndOffset()
          });
          setShowTranslateButton(true);
        }
      } else {
        setShowTranslateButton(false);
        setSelectedText('');
        setSelectionRange(null);
      }
    }, 10); // Small delay to ensure selection is complete
  };

  // Save content
  const handleSave = () => {
    const contentState = editorState.getCurrentContent();
    const rawContent = convertToRaw(contentState);
    onSave(JSON.stringify(rawContent));
  };


  // Toolbar component
  const Toolbar = () => (
    <div className="content-editor-toolbar">
      <div className="toolbar-group">
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            handleInlineStyle('BOLD');
          }}
          className={`toolbar-btn ${editorState.getCurrentInlineStyle().has('BOLD') ? 'active' : ''}`}
        >
          <strong>B</strong>
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            handleInlineStyle('ITALIC');
          }}
          className={`toolbar-btn ${editorState.getCurrentInlineStyle().has('ITALIC') ? 'active' : ''}`}
        >
          <em>I</em>
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            handleInlineStyle('UNDERLINE');
          }}
          className={`toolbar-btn ${editorState.getCurrentInlineStyle().has('UNDERLINE') ? 'active' : ''}`}
        >
          <u>U</u>
        </button>
      </div>
      
      <div className="toolbar-group">
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            handleBlockStyle('header-one');
          }}
          className={`toolbar-btn ${editorState.getCurrentContent().getBlockForKey(editorState.getSelection().getStartKey()).getType() === 'header-one' ? 'active' : ''}`}
        >
          H1
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            handleBlockStyle('header-two');
          }}
          className={`toolbar-btn ${editorState.getCurrentContent().getBlockForKey(editorState.getSelection().getStartKey()).getType() === 'header-two' ? 'active' : ''}`}
        >
          H2
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            handleBlockStyle('unordered-list-item');
          }}
          className="toolbar-btn"
        >
          • List
        </button>
      </div>

      <div className="toolbar-group">
        <button
          type="button"
          onClick={handleSave}
          className="toolbar-btn save-btn"
        >
          💾 Save
        </button>
      </div>
    </div>
  );

  return (
    <div className="content-editor">
      {!readOnly && <Toolbar />}
      
      <div className="editor-container" onMouseUp={handleMouseUp}>
        <Editor
          ref={editorRef}
          editorState={editorState}
          onChange={handleEditorChange}
          handleKeyCommand={handleKeyCommand}
          readOnly={readOnly}
          placeholder="Start writing your content..."
          onSelectionChange={handleSelectionChange}
        />
        
        {showTranslateButton && !readOnly && (
          <div className="translate-overlay">
            <button
              type="button"
              onClick={handleTranslate}
              className="translate-btn"
            >
              🌐 Translate "{selectedText.substring(0, 30)}{selectedText.length > 30 ? '...' : ''}"
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ContentEditor;
