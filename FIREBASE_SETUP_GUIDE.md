# Firebase & Firestore Setup Guide
## Wixon & Cross LLC - Defect Tracker

This guide will walk you through setting up Firebase, Firestore, and deploying your defect tracking application.

---

## Part 1: Create Firebase Project

### Step 1: Go to Firebase Console
1. Open your web browser and go to: https://console.firebase.google.com/
2. Sign in with your Google account
3. Click **"Add project"** or **"Create a project"**

### Step 2: Configure Your Project
1. **Project name**: Enter `wixon-cross-defect-tracker` (or your preferred name)
2. Click **"Continue"**
3. **Google Analytics**: You can enable or disable this (optional for this app)
4. If enabled, select or create a Google Analytics account
5. Click **"Create project"**
6. Wait for Firebase to create your project (takes ~30 seconds)
7. Click **"Continue"** when ready

---

## Part 2: Register Your Web App

### Step 1: Add Web App to Firebase Project
1. In your Firebase project dashboard, click the **web icon** `</>`
   - It's located below "Get started by adding Firebase to your app"
2. **App nickname**: Enter `Defect Tracker Web App`
3. **Firebase Hosting**: Check the box ✅ "Also set up Firebase Hosting"
4. Click **"Register app"**

### Step 2: Copy Your Firebase Configuration
1. You'll see a code snippet with your Firebase configuration
2. **COPY THIS ENTIRE CONFIGURATION** - it looks like this:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456"
};
```

3. **SAVE THIS** - You'll need it in Step 3
4. Click **"Continue to console"**

---

## Part 3: Enable Firestore Database

### Step 1: Create Firestore Database
1. In the left sidebar, click **"Firestore Database"**
2. Click **"Create database"**

### Step 2: Security Rules
1. Select **"Start in test mode"** (recommended for initial setup)
   - This allows read/write access for 30 days
   - You can update security rules later for production
2. Click **"Next"**

### Step 3: Choose Location
1. Select a **Cloud Firestore location** closest to your users
   - For USA: `us-central` or `us-east1`
   - This cannot be changed later!
2. Click **"Enable"**
3. Wait for Firestore to initialize (~30 seconds)

### Step 4: Update Security Rules (Important!)
1. Click on the **"Rules"** tab at the top
2. Replace the existing rules with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /defects/{defectId} {
      // Allow anyone to read defects
      allow read: if true;
      
      // Allow anyone to create, update, or delete defects
      // For production, add authentication:
      // allow write: if request.auth != null;
      allow write: if true;
    }
  }
}
```

3. Click **"Publish"**

---

## Part 4: Enable Firebase Storage

### Step 1: Create Storage
1. In the left sidebar, click **"Storage"**
2. Click **"Get started"**

### Step 2: Security Rules
1. Select **"Start in test mode"**
2. Click **"Next"**

### Step 3: Choose Location
1. Use the **same location** as your Firestore database
2. Click **"Done"**
3. Wait for Storage to initialize

### Step 4: Update Storage Rules
1. Click on the **"Rules"** tab
2. Replace the existing rules with:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /defects/{defectId}/{fileName} {
      // Allow anyone to read images
      allow read: if true;
      
      // Allow anyone to upload images with size limit
      allow write: if request.resource.size < 5 * 1024 * 1024  // 5MB limit
                   && request.resource.contentType.matches('image/.*');
    }
  }
}
```

3. Click **"Publish"**

   

---

## Part 5: Configure Your Local Application

### Step 1: Extract the Application
1. Extract the `defect-tracker.zip` file you downloaded
2. Open the `defect-tracker` folder

### Step 2: Update Firebase Configuration
1. Open `src/firebase.js` in a text editor
2. Find this section:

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

3. **Replace it** with the configuration you copied in Part 2, Step 2
4. **Save the file**

### Step 3: Update Firebase Project ID
1. Open `.firebaserc` in a text editor
2. Find this line:

```json
{
  "projects": {
    "default": "YOUR_PROJECT_ID"
  }
}
```

3. Replace `"YOUR_PROJECT_ID"` with your actual project ID
   - You can find this in your Firebase console under Project Settings
4. **Save the file**

---

## Part 6: Install Dependencies & Test Locally

### Step 1: Open Terminal/Command Prompt
1. **Windows**: Press `Win + R`, type `cmd`, press Enter
2. **Mac**: Press `Cmd + Space`, type `terminal`, press Enter
3. **Linux**: Press `Ctrl + Alt + T`

### Step 2: Navigate to Project Folder
```bash
cd path/to/defect-tracker
```
Replace `path/to/defect-tracker` with the actual path. Example:
- Windows: `cd C:\Users\YourName\Downloads\defect-tracker`
- Mac/Linux: `cd ~/Downloads/defect-tracker`

### Step 3: Install Node.js (if not installed)
1. Check if Node.js is installed:
```bash
node --version
```

2. If you see a version number (like `v18.17.0`), you're good to go!
3. If not, download and install from: https://nodejs.org/
   - Download the **LTS version**
   - Run the installer
   - Restart your terminal after installation

### Step 4: Install Project Dependencies
```bash
npm install
```
This will take 2-5 minutes. Wait for it to complete.

### Step 5: Test Locally
```bash
npm start
```

This will:
- Start a local development server
- Automatically open http://localhost:3000 in your browser
- Show your defect tracker application

**Test the application:**
1. Click "New Defect"
2. Fill in the form
3. Upload some test images
4. Click "Create Defect"
5. Verify the defect appears in the list

If everything works, you're ready to deploy! Press `Ctrl + C` in the terminal to stop the local server.

---

## Part 7: Deploy to Firebase Hosting

### Step 1: Install Firebase CLI
```bash
npm install -g firebase-tools
```

Wait for installation to complete.

### Step 2: Login to Firebase
```bash
firebase login
```

This will:
1. Open your web browser
2. Ask you to sign in with your Google account
3. Request permissions for Firebase CLI

Click **"Allow"** to grant permissions.

### Step 3: Verify Project Connection
```bash
firebase projects:list
```

You should see your project listed. If not, run:
```bash
firebase use --add
```
Then select your project from the list.

### Step 4: Build the Application
```bash
npm run build
```

This creates an optimized production build in the `build` folder. Wait for it to complete (~1-2 minutes).

### Step 5: Deploy to Firebase
```bash
firebase deploy
```

This will:
1. Upload your application to Firebase Hosting
2. Take about 30-60 seconds
3. Display a **Hosting URL** when complete

### Step 6: Access Your Live Application
Look for this in the terminal output:
```
✔  Deploy complete!

Project Console: https://console.firebase.google.com/project/your-project/overview
Hosting URL: https://your-project.web.app
```

**Copy the Hosting URL** and open it in your browser - your defect tracker is now live! 🎉

---

## Part 8: Share Your Application

### Your Application URL
Your defect tracker is now accessible at:
```
https://your-project-id.web.app
```
or
```
https://your-project-id.firebaseapp.com
```

**Share this URL with:**
- Your team members
- QA testers
- Stakeholders
- Anyone who needs to track defects

**Note**: Since we're using test mode security rules, anyone with the link can access and modify defects. See Part 9 for securing your app.

---

## Part 9: Production Security (Optional but Recommended)

### Add Firebase Authentication

#### Step 1: Enable Authentication
1. In Firebase Console, click **"Authentication"**
2. Click **"Get started"**
3. Click **"Email/Password"** under Sign-in methods
4. **Enable** the toggle switch
5. Click **"Save"**

#### Step 2: Update Firestore Rules
1. Go to **Firestore Database** → **Rules**
2. Update to require authentication:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /defects/{defectId} {
      // Only authenticated users can access
      allow read, write: if request.auth != null;
    }
  }
}
```

3. Click **"Publish"**

#### Step 3: Update Storage Rules
1. Go to **Storage** → **Rules**
2. Update to require authentication:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /defects/{defectId}/{fileName} {
      allow read: if request.auth != null;
      allow write: if request.auth != null
                   && request.resource.size < 5 * 1024 * 1024
                   && request.resource.contentType.matches('image/.*');
    }
  }
}
```

3. Click **"Publish"**

**Note**: Implementing authentication requires code changes to add login/signup functionality. This is beyond the current scope but can be added later.

---

## Part 10: Making Updates

### When you make changes to your application:

1. **Test locally first:**
```bash
npm start
```

2. **Build the updated version:**
```bash
npm run build
```

3. **Deploy the updates:**
```bash
firebase deploy
```

Your changes will be live in about 30 seconds!

---

## Troubleshooting

### Error: "Firebase command not found"
**Solution**: Reinstall Firebase CLI
```bash
npm install -g firebase-tools
```

### Error: "Permission denied"
**Solution**: 
- Windows: Run terminal as Administrator
- Mac/Linux: Add `sudo` before the command
```bash
sudo npm install -g firebase-tools
```

### Error: "Build failed"
**Solution**: Make sure all dependencies are installed
```bash
npm install
npm run build
```

### Error: "Firebase not initialized"
**Solution**: Run from the correct directory
```bash
cd path/to/defect-tracker
firebase use --add
```

### Can't see defects in the app
**Solution**: 
1. Check browser console for errors (press F12)
2. Verify Firebase configuration in `src/firebase.js`
3. Verify Firestore rules allow read/write
4. Check that Firestore is enabled in Firebase Console

### Images won't upload
**Solution**:
1. Verify Storage is enabled in Firebase Console
2. Check Storage rules allow write
3. Verify image is under 5MB
4. Check browser console for errors

---

## Cost Information

### Firebase Free Tier Includes:
- **Firestore**: 1GB storage, 50,000 reads/day, 20,000 writes/day
- **Storage**: 5GB storage, 1GB/day downloads
- **Hosting**: 10GB storage, 360MB/day bandwidth

For a small team defect tracker, you should stay within the free tier easily.

**Monitor usage**: Firebase Console → Usage tab

---

## Quick Reference Commands

```bash
# Install dependencies
npm install

# Run locally
npm start

# Build for production
npm run build

# Login to Firebase
firebase login

# Deploy to Firebase
firebase deploy

# View Firebase projects
firebase projects:list

# Check Firebase CLI version
firebase --version
```

---

## Support

### Firebase Documentation
- Firestore: https://firebase.google.com/docs/firestore
- Storage: https://firebase.google.com/docs/storage
- Hosting: https://firebase.google.com/docs/hosting

### Need Help?
- Firebase Console: https://console.firebase.google.com/
- Firebase Support: https://firebase.google.com/support

---

## Summary Checklist

- [ ] Created Firebase project
- [ ] Registered web app
- [ ] Copied Firebase configuration
- [ ] Enabled Firestore Database
- [ ] Updated Firestore security rules
- [ ] Enabled Firebase Storage
- [ ] Updated Storage security rules
- [ ] Updated `src/firebase.js` with your config
- [ ] Updated `.firebaserc` with project ID
- [ ] Installed Node.js
- [ ] Ran `npm install`
- [ ] Tested locally with `npm start`
- [ ] Installed Firebase CLI
- [ ] Logged in with `firebase login`
- [ ] Built app with `npm run build`
- [ ] Deployed with `firebase deploy`
- [ ] Tested live application
- [ ] Shared URL with team

---

**Congratulations!** Your Wixon & Cross LLC Defect Tracker is now live on Firebase! 🎉

**Your Live URL**: `https://your-project-id.web.app`

