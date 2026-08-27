# 📖 The Whispering Star - Interactive Story Book

An elegant, interactive, responsive digital book application designed to display a story across **4 parts (4 pages)**. Built with pure HTML, CSS, and vanilla JavaScript—100% ready for hosting on **GitHub Pages**.

---

## ✨ Features

- **📖 Realistic 3D Book Layout**: Hardcover presentation, spine depth, page shadows, drop caps, and smooth page transitions.
- **📜 3 Reading Themes**: Switch between **Parchment (Warm Sepia)**, **Classic Ivory (Light)**, and **Midnight (Dark)** modes.
- **🔊 Web Audio Page Flip**: Realistic paper rustle sound synthesized using Web Audio API (no external mp3 files required).
- **🎧 Built-in Audio Narrator**: Text-to-Speech narration via SpeechSynthesis API.
- **🔍 Font Resizing**: Easily increase or decrease font size; preferences auto-saved in `localStorage`.
- **🔖 Automatic Bookmarking**: Remembers where the reader left off.
- **📱 Responsive & Swipe Enabled**: Supports mobile touch gestures and desktop left/right arrow keys.

---

## 🛠️ How to Customize Your Story

Everything about your story is contained in [`story.js`](file:///Users/jaswanthnarharisetty/Applications/Moon/book/story.js). 

Open `story.js` and edit:
1. **Metadata**: Change the `title`, `subtitle`, and `author`.
2. **Parts (1 to 4)**: Replace the content paragraphs inside `parts` array with your 4 parts:
```javascript
window.STORY_DATA = {
  metadata: {
    title: "Your Book Title",
    author: "Your Name",
    coverImage: "images/cover.jpg"
  },
  parts: [
    {
      partNumber: 1,
      title: "Part I: Your First Part Title",
      content: [
        "First paragraph of Part 1...",
        "Second paragraph of Part 1..."
      ]
    },
    // Part 2, Part 3, Part 4...
  ]
};
```

---

## 🚀 How to Host on GitHub Pages (Step-by-Step)

1. **Create a GitHub Repository**:
   - Go to [GitHub.com](https://github.com) and click **New Repository**.
   - Name your repository (e.g. `my-book` or `whispering-star`).
   - Keep it Public.

2. **Upload Your Files**:
   - Upload the files in this folder (`index.html`, `styles.css`, `app.js`, `story.js`, `images/cover.jpg`).

3. **Enable GitHub Pages**:
   - In your GitHub repo, go to **Settings** ➔ **Pages**.
   - Under **Build and deployment** > **Source**, choose **Deploy from a branch**.
   - Select **main** (or `master`) branch and folder `/ (root)`.
   - Click **Save**.

4. **Share Your Link!** 🎉
   - In 1-2 minutes, GitHub will publish your book live at:
     `https://<your-username>.github.io/<your-repo-name>/`
