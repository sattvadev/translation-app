// Simple test script for Google Translation API
// Run with: node test-translation.js

const { Translate } = require('@google-cloud/translate').v2;
require('dotenv').config();

async function testTranslation() {
  try {
    console.log('Testing Google Translation API...');
    console.log('Project ID:', process.env.GOOGLE_CLOUD_PROJECT_ID);
    console.log('Key File:', process.env.GOOGLE_CLOUD_KEY_FILE);
    
    if (!process.env.GOOGLE_CLOUD_PROJECT_ID || !process.env.GOOGLE_CLOUD_KEY_FILE) {
      console.error('❌ Missing environment variables!');
      console.log('Please set GOOGLE_CLOUD_PROJECT_ID and GOOGLE_CLOUD_KEY_FILE in your .env file');
      return;
    }

    const translate = new Translate({
      projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
      keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE,
    });

    // Test translation
    const text = 'Hello, world!';
    const targetLanguage = 'es';
    
    console.log(`\nTranslating: "${text}" to ${targetLanguage}`);
    
    const [translation] = await translate.translate(text, {
      to: targetLanguage,
    });
    
    console.log(`✅ Translation: "${translation}"`);
    
    // Test auto-detect
    console.log(`\nTesting auto-detect for: "${text}"`);
    const [autoTranslation, metadata] = await translate.translate(text, {
      to: 'fr',
    });
    
    console.log(`✅ Auto-detected language: ${metadata.data.translations[0].detectedSourceLanguage}`);
    console.log(`✅ Translation: "${autoTranslation}"`);
    
    console.log('\n🎉 Google Translation API is working correctly!');
    
  } catch (error) {
    console.error('❌ Translation test failed:', error.message);
    
    if (error.message.includes('credentials')) {
      console.log('\n💡 Make sure your service account JSON file is correct and has Translation API permissions');
    } else if (error.message.includes('API not enabled')) {
      console.log('\n💡 Make sure the Cloud Translation API is enabled in your Google Cloud project');
    } else if (error.message.includes('project')) {
      console.log('\n💡 Make sure your project ID is correct');
    }
  }
}

testTranslation();
