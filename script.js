// DOM Elements
const uploadBox = document.getElementById('uploadBox');
const imageInput = document.getElementById('imageInput');
const previewImage = document.getElementById('previewImage');
const selectedImage = document.getElementById('selectedImage');
const changeImageBtn = document.getElementById('changeImageBtn');
const apiKeyInput = document.getElementById('apiKey');
const generateBtn = document.getElementById('generateBtn');
const loadingSection = document.getElementById('loadingSection');
const resultSection = document.getElementById('resultSection');
const outputText = document.getElementById('outputText');
const copyBtn = document.getElementById('copyBtn');
const regenerateBtn = document.getElementById('regenerateBtn');
const errorSection = document.getElementById('errorSection');
const errorMessage = document.getElementById('errorMessage');

// Global variables
let currentImageFile = null;
let currentImageBase64 = null;

// DeepSeek API Configuration
const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';

// Event Listeners
document.addEventListener('DOMContentLoaded', initApp);

function initApp() {
    // Set up event listeners for file upload
    uploadBox.addEventListener('click', () => imageInput.click());
    uploadBox.addEventListener('dragover', handleDragOver);
    uploadBox.addEventListener('drop', handleFileDrop);
    imageInput.addEventListener('change', handleFileSelect);
    
    // Set up button event listeners
    changeImageBtn.addEventListener('click', resetImageSelection);
    generateBtn.addEventListener('click', generatePrompt);
    copyBtn.addEventListener('click', copyPromptToClipboard);
    regenerateBtn.addEventListener('click', generatePrompt);
    
    // Set up API key input listener
    apiKeyInput.addEventListener('input', validateForm);
    
    // Load saved API key from localStorage
    loadSavedApiKey();
}

// File Handling Functions
function handleDragOver(e) {
    e.preventDefault();
    uploadBox.style.borderColor = '#ff00ff';
    uploadBox.style.background = 'rgba(255, 0, 255, 0.1)';
}

function handleFileDrop(e) {
    e.preventDefault();
    uploadBox.style.borderColor = '#00ffff';
    uploadBox.style.background = 'rgba(0, 255, 255, 0.05)';
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        processImageFile(files[0]);
    }
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        processImageFile(file);
    }
}

function processImageFile(file) {
    // Validate file type
    if (!file.type.startsWith('image/')) {
        showError('Please select a valid image file (JPG, PNG, WebP, GIF)');
        return;
    }
    
    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
        showError('Image size must be less than 5MB');
        return;
    }
    
    currentImageFile = file;
    
    // Preview image
    const reader = new FileReader();
    reader.onload = function(e) {
        currentImageBase64 = e.target.result;
        previewImage.src = currentImageBase64;
        selectedImage.style.display = 'block';
        uploadBox.style.display = 'none';
        validateForm();
    };
    reader.readAsDataURL(file);
}

function resetImageSelection() {
    currentImageFile = null;
    currentImageBase64 = null;
    imageInput.value = '';
    selectedImage.style.display = 'none';
    uploadBox.style.display = 'block';
    validateForm();
    hideError();
}

// Form Validation
function validateForm() {
    const hasImage = currentImageFile !== null;
    const hasApiKey = apiKeyInput.value.trim().length > 0;
    
    generateBtn.disabled = !(hasImage && hasApiKey);
}

function loadSavedApiKey() {
    const savedApiKey = localStorage.getItem('deepseek_api_key');
    if (savedApiKey) {
        apiKeyInput.value = savedApiKey;
        validateForm();
    }
}

function saveApiKey() {
    const apiKey = apiKeyInput.value.trim();
    if (apiKey) {
        localStorage.setItem('deepseek_api_key', apiKey);
    }
}

// API Integration
async function generatePrompt() {
    if (!currentImageFile || !apiKeyInput.value.trim()) {
        showError('Please select an image and enter your API key');
        return;
    }
    
    // Save API key to localStorage
    saveApiKey();
    
    // Show loading state
    setLoadingState(true);
    hideError();
    hideResult();
    
    try {
        // Prepare the request for DeepSeek API
        const response = await fetch(DEEPSEEK_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKeyInput.value.trim()}`
            },
            body: JSON.stringify({
                model: "deepseek-vision",
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "text",
                                text: "Please describe this image in detail. Create a comprehensive text prompt that could be used to generate a similar image. Include details about the composition, colors, lighting, style, and any notable elements. Be descriptive and creative."
                            },
                            {
                                type: "image_url",
                                image_url: {
                                    url: currentImageBase64
                                }
                            }
                        ]
                    }
                ],
                max_tokens: 1000,
                temperature: 0.7
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `API request failed with status ${response.status}`);
        }
        
        const data = await response.json();
        
        // Extract the generated prompt from the response
        const prompt = data.choices[0]?.message?.content;
        
        if (!prompt) {
            throw new Error('No prompt generated. Please try again.');
        }
        
        // Display the result
        displayResult(prompt);
        
    } catch (error) {
        console.error('Error generating prompt:', error);
        showError(`Failed to generate prompt: ${error.message}`);
    } finally {
        setLoadingState(false);
    }
}

// UI State Management
function setLoadingState(isLoading) {
    if (isLoading) {
        loadingSection.style.display = 'block';
        generateBtn.disabled = true;
        generateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating...';
    } else {
        loadingSection.style.display = 'none';
        validateForm();
        generateBtn.innerHTML = '<i class="fas fa-magic"></i> Generate Prompt';
    }
}

function displayResult(prompt) {
    outputText.textContent = prompt;
    resultSection.style.display = 'block';
    
    // Scroll to result
    resultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideResult() {
    resultSection.style.display = 'none';
}

function showError(message) {
    errorMessage.textContent = message;
    errorSection.style.display = 'block';
    
    // Scroll to error
    errorSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideError() {
    errorSection.style.display = 'none';
}

// Utility Functions
async function copyPromptToClipboard() {
    try {
        await navigator.clipboard.writeText(outputText.textContent);
        
        // Visual feedback
        const originalText = copyBtn.innerHTML;
        copyBtn.innerHTML = '<i class="fas fa-check"></i> Copied!';
        copyBtn.classList.add('success');
        
        setTimeout(() => {
            copyBtn.innerHTML = originalText;
            copyBtn.classList.remove('success');
        }, 2000);
        
    } catch (err) {
        console.error('Failed to copy text: ', err);
        showError('Failed to copy prompt to clipboard');
    }
}

// Add some utility functions for better user experience
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Export functions for global access (if needed)
window.resetApp = function() {
    resetImageSelection();
    hideResult();
    hideError();
};
