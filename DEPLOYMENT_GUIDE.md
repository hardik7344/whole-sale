# Vercel Deployment Guide

## ✅ Fixed Issues
- Updated `vercel.json` with proper Node.js server configuration
- Fixed static file serving for JavaScript and CSS resources
- Maintained API routing for n8n webhook proxying

## 🚀 Deployment Options

### Option 1: Vercel CLI (Recommended)
1. **Login to Vercel:**
   ```bash
   vercel login
   ```
   Follow the authentication process in your browser.

2. **Deploy to Production:**
   ```bash
   vercel --prod
   ```

3. **If you get team permission errors:**
   - Go to [Vercel Dashboard](https://vercel.com/dashboard)
   - Ensure you have access to the `dhruv-patel-qlik` team
   - Or create a new personal project instead

### Option 2: Vercel Dashboard
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click "New Project"
3. Import from Git repository or upload files
4. Configure settings:
   - Framework Preset: Other
   - Build Command: `echo 'Static site - no build needed'`
   - Output Directory: `.` (current directory)
   - Install Command: (leave empty)

### Option 3: Git Integration
1. Push your code to GitHub/GitLab/Bitbucket
2. Connect repository to Vercel in dashboard
3. Vercel will auto-deploy on commits

## 📋 Deployment Checklist

### Pre-deployment ✅
- [x] `vercel.json` configured with Node.js server
- [x] Static files (js/, css/) properly referenced
- [x] API routes configured for n8n webhooks
- [x] Local testing successful

### Post-deployment Verification
- [ ] Main page loads without 404 errors
- [ ] JavaScript files load (products.js, ui.js, etc.)
- [ ] CSS styles apply correctly
- [ ] API endpoints respond
- [ ] n8n webhook proxy works

## 🔧 Configuration Details

**Updated `vercel.json`:**
```json
{
  "version": 2,
  "builds": [
    {
      "src": "server.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "server.js"
    },
    {
      "src": "/(.*)",
      "dest": "server.js"
    }
  ]
}
```

**What this does:**
- Routes all requests through `server.js`
- Serves static files with proper MIME types
- Handles API routes for n8n webhooks
- Maintains CORS headers for development

## 🌐 Expected URLs After Deployment
- **Main App:** `https://your-app.vercel.app`
- **API Routes:** `https://your-app.vercel.app/api/*`
- **Static Files:** `https://your-app.vercel.app/js/*`, `https://your-app.vercel.app/styles.css`

## 🔍 Troubleshooting
If you still get 404 errors after deployment:
1. Check Vercel function logs in dashboard
2. Verify `server.js` is properly handling static files
3. Ensure all file paths match exactly (case-sensitive)
4. Check browser network tab for specific 404 resources

## 📞 Support
If deployment issues persist:
1. Check Vercel documentation: https://vercel.com/docs
2. Review deployment logs in Vercel dashboard
3. Test locally with `vercel dev` for debugging