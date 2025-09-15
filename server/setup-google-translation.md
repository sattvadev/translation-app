# Google Translation API Setup Guide

## Prerequisites
1. Google Cloud Project with Translation API enabled
2. Service Account JSON file with Translation API permissions
3. Project ID from Google Cloud Console

## Setup Steps

### 1. Place Service Account File
Place your service account JSON file in the server directory:
```
/Users/pithia/Documents/Dev/easy/server/google-service-account.json
```

### 2. Create Environment File
Create a `.env` file in the server directory with:
```env
# Database
DATABASE_URL="file:./dev.db"

# Google Cloud Translation API
GOOGLE_CLOUD_PROJECT_ID="your-actual-project-id"
GOOGLE_CLOUD_KEY_FILE="./google-service-account.json"

# Server Configuration
PORT=3001
```

### 3. Required Google Cloud Permissions
Your service account needs these roles:
- Cloud Translation API User
- Or custom role with `cloudtranslate.translations.translate` permission

### 4. Enable Translation API
Make sure the Cloud Translation API is enabled in your Google Cloud project:
- Go to Google Cloud Console
- Navigate to APIs & Services > Library
- Search for "Cloud Translation API"
- Click "Enable"

## Testing
Once configured, the translation service will automatically use Google Translation API instead of mock translations.

## Language Codes
The service supports standard language codes:
- en: English
- es: Spanish  
- fr: French
- de: German
- it: Italian
- pt: Portuguese
- ru: Russian
- ja: Japanese
- ko: Korean
- zh: Chinese
- ar: Arabic
- auto: Auto-detect source language
