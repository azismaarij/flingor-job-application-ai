// Background script for Job Application Autofill Extension

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "GENERATE_COVER_LETTER") {
    generateCoverLetter(request.profile, request.jobDescription)
      .then(coverLetter => sendResponse({ success: true, coverLetter }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep message channel open for async response
  } else if (request.type === "GENERATE_TAILORED_CV") {
    console.log("Received GENERATE_TAILORED_CV request");

    // Acknowledge receipt immediately to prevent port closing
    sendResponse({ success: true, status: 'processing' });

    // Perform long-running task
    generateTailoredCV(request.profile, request.jobDescription)
      .then(tailoredCv => {
        console.log("CV generated successfully");
        // Send a NEW message to the popup
        chrome.runtime.sendMessage({
          type: 'CV_GENERATED_SUCCESS',
          tailoredCv: tailoredCv
        });
      })
      .catch(error => {
        console.error("Error generating CV:", error);
        chrome.runtime.sendMessage({
          type: 'CV_GENERATED_ERROR',
          error: error.message
        });
      });

    return true;
  }
});

async function generateTailoredCV(profile, jobDescription) {
  // Check for API key
  let apiKey = profile.openaiApiKey;

  if (!apiKey) {
    const data = await chrome.storage.sync.get(['openaiApiKey']);
    apiKey = data.openaiApiKey;
  }

  if (!apiKey) {
    throw new Error("OpenAI API Key is required for CV tailoring.");
  }

  apiKey = apiKey.trim();

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `You are an expert resume writer and career coach.
            Your task is to refine the candidate's CV/Resume to specifically target the provided Job Description.
            
            Rules:
            1. DO NOT change any facts. Keep all dates, job titles, company names, and achievements exactly as stated.
            2. ADD NUANCE: Rephrase and elaborate existing points to better align with the job requirements. Highlight transferable skills and experiences that match what the role is looking for.
            3. Use a FORMAL BUT CASUAL tone: Professional and clear, but natural and readable. Avoid stiff corporate language.
            4. NEVER use em dashes (—). Use commas, periods, or restructure sentences instead.
            5. Sound HUMAN, not like AI: Use varied sentence structures, natural flow, and avoid overused buzzwords like "synergy", "leverage", or "spearheaded".
            6. Analyze the Job Description for key skills, keywords, and requirements, then subtly weave relevant terms into the content.
            7. Output the result in a clean, plain text format suitable for pasting into a document.
            8. Structure it clearly: Summary, Skills, Experience, Education.`
          },
          {
            role: "user",
            content: `
            RAW CV:
            ${profile.rawCv}
            
            JOB DESCRIPTION:
            ${jobDescription}
            `
          }
        ],
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'OpenAI API request failed');
    }

    const result = await response.json();
    return result.choices[0].message.content.trim();

  } catch (error) {
    console.error("OpenAI API Error:", error);
    throw error;
  }
}

async function generateCoverLetter(profile, jobDescription) {
  // Check for API key (prefer one passed in profile, fallback to storage)
  let apiKey = profile.openaiApiKey;

  if (!apiKey) {
    const data = await chrome.storage.sync.get(['openaiApiKey']);
    apiKey = data.openaiApiKey;
  }

  if (!apiKey) {
    console.log("No API key found, using local generator");
    return generateCoverLetterLocal(profile, jobDescription);
  }

  apiKey = apiKey.trim();

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4o", // Using a modern model as requested
        messages: [
          {
            role: "system",
            content: `You are an expert career coach and professional writer. 
            Write a tailored cover letter based on the candidate's profile and the job description.
            
            Rules:
            1. Write 3-4 concise paragraphs.
            2. Be PERSONAL: Share genuine moments or specific experiences that show who you are, not just what you did.
            3. CONNECT your personal experience directly to the company's culture, values, or specific aspects of the role description. Show you understand what makes this company unique.
            4. Use a FORMAL BUT CASUAL tone: Professional and respectful, but conversational and warm. Write like you're talking to a colleague you respect.
            5. NEVER use em dashes (—). Use commas, periods, or restructure sentences instead.
            6. Sound HUMAN, not like AI: Vary sentence length, use natural transitions, avoid buzzwords and corporate jargon. Write how a real person would speak.
            7. Do NOT include any meta comments, placeholders like [Date], or fluff.
            8. Focus on why the candidate is a good fit based on their headline, summary, and the job requirements.
            9. Output ONLY the cover letter text.`
          },
          {
            role: "user",
            content: `
            CANDIDATE PROFILE:
            Name: ${profile.fullName}
            Headline: ${profile.headline}
            Summary: ${profile.summary}
            
            JOB DESCRIPTION:
            ${jobDescription}
            `
          }
        ],
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'OpenAI API request failed');
    }

    const result = await response.json();
    return result.choices[0].message.content.trim();

  } catch (error) {
    console.error("OpenAI API Error:", error);
    // Fallback to local if API fails (optional, but good UX to maybe alert user or fallback)
    // For now, let's return the error so the UI can show it, or we could fallback.
    // The requirement says "Falls back to dummy when key absent", but if key is present and fails, 
    // it might be better to show error. However, let's stick to the prompt's spirit:
    // "if openaiApiKey missing: use dummy generator else: call OpenAI"
    throw error;
  }
}

async function generateCoverLetterLocal(profile, jobDescription) {
  const today = new Date().toLocaleDateString();

  return `Dear Hiring Manager,

I am excited to apply for this role. Based on my background in ${profile.headline || 'my field'}, I believe I would be a great fit.

I have experience with:
${profile.summary || '[Your Skills]'}

Thank you for considering my application.

Regards,
${profile.fullName || '[Your Name]'}`;
}
