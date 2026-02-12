# Wixon & Cross LLC - Defect Tracking System

A comprehensive defect tracking application built with React and Firebase Firestore, designed for Wixon & Cross LLC.

## Features

- ✅ **Real-time updates** - Changes sync automatically across all users
- ✅ **CRUD Operations** - Create, Read, Update, and Delete defects
- ✅ **Image Attachments** - Attach screenshots to Expected and Actual Results
- ✅ **Filtering** - Filter by Status and Priority
- ✅ **Dashboard Statistics** - View summary of defects by status
- ✅ **Responsive Design** - Works on desktop, tablet, and mobile
- ✅ **Professional UI** - Clean and modern interface

## Defect Fields

1. **Defect ID** - Auto-generated unique identifier
2. **Application Name** - Name of the application being tested
3. **Title** - Brief description of the defect
4. **Test Step/Summary** - Steps to reproduce or summary
5. **Expected Result** - What should happen (with optional image)
6. **Actual Result** - What actually happened (with optional image)
7. **Priority** - Critical, High, Medium, Low
8. **Status** - Open, In Progress, Resolved, Closed, Reopen
9. **Comments** - Additional notes

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Firebase account
- Firebase CLI (for deployment)

## Setup Instructions

### 1. Firebase Project Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" and follow the setup wizard
3. Once created, click on "Web" (</>) to add a web app
4. Register your app with a nickname (e.g., "Defect Tracker")
5. Copy the Firebase configuration object

### 2. Enable Firestore Database

1. In Firebase Console, go to "Firestore Database"
2. Click "Create database"
3. Choose "Start in test mode" (or production mode with rules)
4. Select a location close to your users
5. Click "Enable"

### 3. Enable Firebase Storage

1. In Firebase Console, go to "Storage"
2. Click "Get started"
3. Choose "Start in test mode" (or production mode with rules)
4. Click "Next" and then "Done"

### 4. Configure Security Rules

### 4. Configure Security Rules

**Firestore Rules:**

Go to Firestore Database > Rules and update with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /defects/{defectId} {
      allow read, write: if true; // For development
      // For production, add authentication:
      // allow read, write: if request.auth != null;
    }
  }
}
```

**Storage Rules:**

Go to Storage > Rules and update with:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /defects/{defectId}/{fileName} {
      allow read: if true; // Anyone can read
      allow write: if true; // For development
      // For production, add authentication and size limits:
      // allow write: if request.auth != null 
      //   && request.resource.size < 5 * 1024 * 1024 // 5MB limit
      //   && request.resource.contentType.matches('image/.*');
    }
  }
}
```

### 5. Configure the Application

### 5. Configure the Application

1. Open `src/firebase.js`
2. Replace the placeholder configuration with your Firebase config:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

3. Open `.firebaserc` and update the project ID:

```json
{
  "projects": {
    "default": "YOUR_PROJECT_ID"
  }
}
```

### 6. Install Dependencies

```bash
npm install
```

### 7. Run Locally

```bash
npm start
```

The application will open at `http://localhost:3000`

## Firebase Deployment

### 1. Install Firebase CLI

```bash
npm install -g firebase-tools
```

### 2. Login to Firebase

```bash
firebase login
```

### 3. Build the Application

```bash
npm run build
```

### 4. Deploy to Firebase Hosting

```bash
firebase deploy
```

After deployment, Firebase will provide a hosting URL where your app is live.

## Project Structure

```
defect-tracker/
├── public/
│   └── index.html
├── src/
│   ├── App.js          # Main application component
│   ├── App.css         # Application styles
│   ├── firebase.js     # Firebase configuration
│   ├── index.js        # Entry point
│   └── index.css       # Base styles
├── .firebaserc         # Firebase project config
├── firebase.json       # Firebase hosting config
├── package.json        # Dependencies and scripts
└── README.md          # This file
```

## Usage Guide

### Creating a Defect

1. Click the "New Defect" button
2. Fill in all required fields (marked with *)
3. Click "Create Defect"

### Editing a Defect

1. Click the "Edit" button on any defect card
2. Modify the fields as needed
3. Click "Update Defect"

### Attaching Images

1. In the Expected Result or Actual Result field, click "📎 Attach Screenshot"
2. Select an image file (PNG, JPG, GIF, etc.)
3. Preview the image before submitting
4. Click the ✕ button to remove an image if needed
5. Images are limited to 5MB in size
6. Click on images in defect cards to view them in full size

### Deleting a Defect

1. Click the "Delete" button on any defect card
2. Confirm the deletion in the popup

### Filtering Defects

Use the dropdown filters in the toolbar to:
- Filter by Status (All, Open, In Progress, Resolved, Closed, Reopen)
- Filter by Priority (All, Critical, High, Medium, Low)

## Customization

### Changing Colors

Edit `src/App.css` to modify the color scheme. Key color variables are used throughout:
- Primary: `#2563eb` (Blue)
- Critical: `#dc2626` (Red)
- High: `#ea580c` (Orange)
- Medium: `#ca8a04` (Yellow)
- Low: `#16a34a` (Green)

### Adding Fields

To add new fields to defects:

1. Update the `formData` state in `src/App.js`
2. Add the corresponding form input in the modal
3. Update the defect card display if needed
4. The Firestore database will automatically accommodate new fields

Note: The application name field helps organize defects by the specific application or module being tested.

## Troubleshooting

### "Error loading defects"
- Check that your Firebase configuration is correct
- Verify that Firestore is enabled in Firebase Console
- Check Firestore security rules

### "Error saving defect"
- Check browser console for specific error messages
- Verify Firestore write permissions
- Ensure all required fields are filled

### "Image upload failed"
- Verify Firebase Storage is enabled
- Check Storage security rules allow writes
- Ensure image is under 5MB
- Verify file is a valid image format (PNG, JPG, GIF, etc.)

### Deployment Issues
- Make sure you've run `npm run build` before deploying
- Verify Firebase CLI is logged in with `firebase login`
- Check that the project ID in `.firebaserc` matches your Firebase project

## Future Enhancements

- User authentication and role-based access
- Multiple file attachments per defect
- Email notifications
- Export to CSV/PDF
- Advanced search and filtering
- Audit trail/history tracking
- Assignment to team members
- Due dates and reminders
- Drag-and-drop image uploads

## Support

For issues or questions about this application, please contact Wixon & Cross LLC.

## License

© 2026 Wixon & Cross LLC. All rights reserved.
