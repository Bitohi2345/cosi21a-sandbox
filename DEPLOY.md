# Deploy COSI 21A Sandbox to Vercel — Step by Step

## Option A: Deploy via GitHub (Recommended — auto-updates)

### Step 1: Create a GitHub Repository

1. Go to **github.com** → click the **+** button → **New repository**
2. Name it: `cosi21a-sandbox`
3. Set to **Public** (or Private, both work)
4. **Don't** check "Add a README" (we already have one)
5. Click **Create repository**

### Step 2: Push the Code to GitHub

Open Terminal on your Mac and run:

```bash
# Unzip the project (if you haven't already)
cd ~/Downloads
unzip cosi21a-sandbox.zip
cd cosi21a-sandbox

# Initialize git and push
git init
git add .
git commit -m "Initial commit - COSI 21A Sandbox"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/cosi21a-sandbox.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your actual GitHub username.

### Step 3: Deploy on Vercel

1. Go to **vercel.com** → Sign up with your **GitHub account**
2. Click **"Add New..."** → **"Project"**
3. Find `cosi21a-sandbox` in the list → Click **Import**
4. Settings will auto-detect (Framework: Vite). Just click **Deploy**
5. Wait ~30 seconds. Done!

Your site is now live at: `https://cosi21a-sandbox.vercel.app`
(or whatever URL Vercel assigns)

### Auto-Updates
Every time you `git push` a change, Vercel automatically rebuilds and deploys.

---

## Option B: Deploy via Vercel CLI (Quick one-time deploy)

### Step 1: Install Vercel CLI

```bash
npm install -g vercel
```

### Step 2: Deploy

```bash
cd ~/Downloads/cosi21a-sandbox
npm install
vercel
```

It will ask:
- **Set up and deploy?** → `Y`
- **Which scope?** → Select your account
- **Link to existing project?** → `N`
- **Project name?** → `cosi21a-sandbox` (or press Enter)
- **Directory?** → `./` (press Enter)
- **Override settings?** → `N`

Wait ~30 seconds. Vercel gives you a URL like:
```
https://cosi21a-sandbox-xxxx.vercel.app
```

### Step 3: Set Production Domain

```bash
vercel --prod
```

This deploys to your clean production URL.

---

## Sharing with Friends

Once deployed, just share the Vercel URL. Anyone with the link can use the full sandbox — no install needed.
