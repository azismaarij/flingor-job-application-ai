# flingor apply ai

**flingor apply ai** is a Chrome Extension designed to streamline your job application process. It helps you autofill application forms, track your applied jobs, and generate tailored cover letters using AI.

## Features

### Phase 1: Core Functionality
*   **Profile Management**: Store your details (Name, Email, LinkedIn, etc.) securely in your browser.
*   **Autofill**: Automatically fill common job application fields with one click.
*   **Job Scraping**: Extract job titles, companies, and descriptions from job boards.
*   **Application Tracker**: Keep a log of all jobs you've applied to, with status updates.
*   **Local Cover Letter Generator**: Generate a basic template cover letter without any API keys.

### Phase 2: AI Integration
*   **OpenAI Integration**: Connect your OpenAI API Key to generate highly tailored, professional cover letters based on your profile and the specific job description.

### Phase 3: CV Tailoring
*   **AI CV Tailoring**: Automatically rewrite your CV/Resume to highlight the skills and experience most relevant to the job description using GPT-4o.

## Installation

1.  **Clone or Download** this repository.
2.  Open Chrome and navigate to `chrome://extensions`.
3.  Enable **Developer Mode** in the top right corner.
4.  Click **Load unpacked**.
5.  Select the folder containing this project.

## Usage

### Setting Up Your Profile
1.  Click the extension icon to open the popup.
2.  Go to the **Profile & AI** tab.
3.  Fill in your details.
4.  **Paste your full resume** into the "Raw CV / Experience" box.
5.  (Optional) Enter your **OpenAI API Key** for AI-powered features.
6.  Click **Save Profile**.

### Applying for Jobs
1.  Navigate to a job posting.
2.  Open the extension.
3.  **Scrape Data**: Click "Scrape Job Description" to pull text from the page.
4.  **Generate Cover Letter**: Click "Generate Cover Letter".
    *   If you have an API key, it uses GPT-4o.
    *   If not, it uses a local template.
5.  **Tailor CV**: Click "Tailor CV to Job" to get a rewritten version of your CV that matches the job requirements (Requires API Key).
6.  **Autofill**: Click "Autofill This Page" to fill form fields on the page.

### Tracking Applications
1.  Go to the **Applied Jobs** tab.
2.  Click **Pre-fill from Page** to get the Title and Company.
3.  Add notes or status.
4.  Click **Add Job**.

## Troubleshooting

*   **"Could not connect to the page"**: If you just installed or reloaded the extension, you must **refresh the web page** you are on for the extension to work.
*   **Autofill not working**: Some sites use complex forms (shadow DOM, iframes) that might not be detected. The extension uses heuristics that work on most standard forms.

## Privacy

*   All data (profile, API key, job history) is stored locally in your browser (`chrome.storage.sync`).
*   Your OpenAI API key is sent directly to OpenAI's API and nowhere else.
