# Birthday-surprise# Atika Birthday Website

A romantic birthday surprise website for Atika, made by Jimmat with HTML, CSS and JavaScript.

## Project structure

```text
Birthday-surprise/
├── index.html
├── style.css
├── script.js
├── README.md
└── assets/
    ├── rapunzel-couple.webp
    ├── rapunzel-tiny.webp
    ├── photos/
    ├── stickers/
    └── audio/
        └── song.mp3
```

## Run locally (Windows 10 + VS Code)

1. Extract this ZIP file.
2. Open the extracted `Birthday-surprise` folder in Visual Studio Code.
3. Install the **Live Server** extension if it is not already installed.
4. Right-click `index.html` and choose **Open with Live Server**.

## Upload to GitHub

1. Open your GitHub repository: `lifeline2ojimmat-hue/Birthday-surprise`.
2. Choose **Add file → Upload files**.
3. Open the extracted `Birthday-surprise` folder on your computer.
4. Select the contents inside that folder (`index.html`, `style.css`, `script.js`, `README.md`, and `assets`).
5. Drag them into the GitHub upload area. Make sure `index.html` is at the repository root, not inside an extra nested folder.
6. Enter a commit message such as `Add Atika birthday website assets`.
7. Click **Commit changes**.

## Deploy / update on Vercel

1. Sign in to Vercel and open the project connected to this GitHub repository.
2. In **Settings → General**, keep the Framework Preset as **Other**.
3. Set the Root Directory to `./` (the repository root).
4. Leave Build Command and Output Directory empty for this plain HTML/CSS/JS site.
5. Push/commit the updated files to the connected GitHub branch. Vercel should start a new deployment automatically.
6. Open the latest deployment and test the website.

## Important notes

- Keep filenames and folder names exactly as they are. Paths are case-sensitive on Vercel.
- This project uses `.webp` images. The HTML, CSS and JavaScript paths have been updated to match.
- The audio file must remain at `assets/audio/song.mp3`.
- The birthday countdown is currently set in the website code to 13 December 2026.
- The four-digit lock is a fun surprise gate, not strong security. The password-checking logic runs in the browser.
- Background music may require a user tap because browsers restrict autoplay.

## Requested gallery captions

- `Kisses for you 💋` changed to `Infinite 💋`.
- `Hold on tight 🙈` changed to `always loved 🙈`.
