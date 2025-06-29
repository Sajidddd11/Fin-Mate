# Receipt Scanning Feature

This document explains how to use the receipt scanning feature in Finmate.

## Overview

The receipt scanning feature allows users to quickly add transactions by taking a photo of a receipt or uploading an image. The system uses OpenAI's GPT-4o model to extract transaction details from the receipt, which can then be reviewed and edited before being saved.

## Setup Requirements

1. **OpenAI API Key**: Add your OpenAI API key to the backend `.env` file:
   ```
   OPENAI_API_KEY=your_openai_api_key_here
   ```

2. **Install Dependencies**: Make sure to install the required packages:
   ```bash
   cd backend
   npm install
   ```

## How It Works

### Backend

1. The backend exposes a new endpoint `/api/transactions/scan` that accepts an image in base64 format.
2. The image is sent to OpenAI's GPT-4o API, which analyzes the receipt and extracts transaction data.
3. The API returns structured transaction data including:
   - Transaction type (expense, income, transfer)
   - Amount
   - Date
   - Description (merchant/store name)
   - Category
   - Suggested account(s)

### Frontend

1. Users can access the scan feature from the "Add Transaction" modal by clicking the "Scan Receipt" button.
2. They can either:
   - Take a photo using their device's camera
   - Upload an image from their device
3. After capturing or uploading an image, it's processed by the AI.
4. A confirmation dialog shows the extracted transaction details for review.
5. Users can edit any fields if needed before confirming the transaction.

## User Flow

1. Click "Add Transaction" to open the transaction modal
2. Click "Scan Receipt" 
3. Choose between camera or upload options
4. Capture or select a receipt image
5. Wait for AI processing
6. Review extracted transaction details
7. Edit if necessary
8. Click "Confirm Transaction" to save

## Technical Implementation

- The feature uses the device's camera API through `navigator.mediaDevices.getUserMedia()`
- Images are converted to base64 format before being sent to the backend
- The OpenAI GPT-4o model is used for image analysis and data extraction
- The frontend uses React Query for API state management

## Limitations

- The accuracy of data extraction depends on the quality of the receipt image
- Some complex receipts may not be parsed correctly
- The feature requires camera permissions when using the camera option
- Processing may take a few seconds depending on the image size and server load

## Troubleshooting

- If the camera doesn't work, check that camera permissions are granted in the browser
- If extraction results are poor, try:
  - Taking a clearer photo with good lighting
  - Ensuring the receipt is flat and fully visible
  - Manually cropping the image to focus on the receipt 