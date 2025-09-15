# Translation App

A modern, real-time translation content editor with multi-language support, built with React, Node.js, and Google Translate API.

## 🚀 Features

### Real-time Translation
- **Multi-language Support**: Translate to multiple languages simultaneously
- **Live Translation**: Real-time translation as you type
- **Source Language Selection**: Choose any source language, not just English
- **HTML Structure Preservation**: Maintains formatting and structure during translation

### Content Editor
- **Rich Text Editing**: Built with Draft.js for professional content creation
- **Modern SaaS UI**: Clean, minimalist design with responsive layout
- **Content Management**: Save, load, and manage multiple content documents
- **Translation Persistence**: Translations are saved and can be managed

### Export Capabilities
- **HTML Export**: Export translations as formatted HTML files
- **Word Export**: Export translations as Microsoft Word documents (.docx)
- **Individual Language Export**: Export each language separately
- **Metadata Inclusion**: Export includes timestamps and language information

### User Experience
- **Language Tags**: Visual language selection with flag icons
- **Translation Tabs**: Organized display of all target languages
- **Responsive Design**: Works seamlessly on desktop and mobile
- **Modern UI Components**: Professional SaaS-style interface

## 🛠️ Tech Stack

### Frontend
- **React 18** with TypeScript
- **Draft.js** for rich text editing
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **React Router** for navigation

### Backend
- **Node.js** with Express.js
- **TypeScript** for type safety
- **Prisma** with SQLite for database
- **Google Translate API** for translations
- **DOCX** library for Word document generation

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Google Cloud Platform account with Translation API enabled

### Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/sattvadev/translation-app.git
   cd translation-app
   ```

2. **Install dependencies**
   ```bash
   # Install root dependencies
   npm install
   
   # Install client dependencies
   cd client && npm install
   
   # Install server dependencies
   cd ../server && npm install
   ```

3. **Set up Google Translate API**
   - Create a Google Cloud Project
   - Enable the Translation API
   - Download the service account key JSON file
   - Place it in the `server/` directory as `translator-471917-ce6d6c91630f.json`
   - Update the file path in `server/src/services/translationService.ts` if needed

4. **Set up environment variables**
```bash
   # In server/.env
   DATABASE_URL="file:./dev.db"
   GOOGLE_APPLICATION_CREDENTIALS="./translator-471917-ce6d6c91630f.json"
```

5. **Initialize the database**
```bash
cd server
   npx prisma migrate dev
   npx prisma generate
```

6. **Start the development servers**
```bash
   # From the root directory
npm run dev
```

This will start:
   - Frontend: http://localhost:5182
   - Backend: http://localhost:3001

## 🎯 Usage

### Creating Content
1. Navigate to a project and click "Content Editor"
2. Start typing in the rich text editor
3. Select target languages from the language selector
4. Watch real-time translations appear in the tabs below

### Managing Translations
- **Add Languages**: Click the language selector to add more target languages
- **Remove Languages**: Click the X on language tags to remove them
- **Export Translations**: Use the export dropdown on each translation tab
- **Save Content**: Click "Save" to persist your content and translations

### Exporting Content
- **HTML Export**: Downloads formatted HTML files
- **Word Export**: Downloads Microsoft Word documents
- **Individual Languages**: Export each language separately
- **Batch Export**: Export all languages at once

## 🌍 Supported Languages

The app supports 50+ languages including:
- English, Spanish, French, German, Italian, Portuguese
- Chinese (Simplified & Traditional), Japanese, Korean
- Arabic, Hindi, Russian, Dutch, Swedish, Norwegian
- And many more...

## 📁 Project Structure

```
translation-app/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   └── hooks/         # Custom React hooks
├── server/                # Node.js backend
│   ├── src/
│   │   ├── routes/        # API routes
│   │   ├── services/      # Business logic
│   │   ├── lib/          # Utility libraries
│   │   └── types/        # TypeScript types
│   └── prisma/           # Database schema and migrations
└── README.md
```

## 🔧 API Endpoints

### Content Management
- `GET /api/content` - Get all content documents
- `POST /api/content` - Create new content document
- `PUT /api/content/:id` - Update content document
- `DELETE /api/content/:id` - Delete content document

### Translation
- `POST /api/translate` - Translate text
- `POST /api/content/:id/translations` - Add translation to content
- `GET /api/content/:id/translations` - Get all translations for content

### Export
- `POST /api/export/html` - Export content as HTML
- `POST /api/export/docx-from-html` - Export content as Word document

## 🚀 Deployment

### Environment Setup
1. Set up a production database (PostgreSQL recommended)
2. Configure Google Cloud credentials
3. Set environment variables for production
4. Build the application

### Build Commands
```bash
# Build client
cd client && npm run build

# Build server
cd server && npm run build
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Google Translate API for translation services
- Draft.js for rich text editing
- React and Node.js communities
- All contributors and users

## 📞 Support

For support, email support@translation-app.com or create an issue on GitHub.

---

**Made with ❤️ for seamless multilingual content creation**