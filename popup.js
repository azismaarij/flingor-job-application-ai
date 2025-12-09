document.addEventListener('DOMContentLoaded', () => {
    // --- Tab Switching ---
    const tabs = document.querySelectorAll('.tab-btn');
    const contents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            contents.forEach(c => c.classList.remove('active'));

            tab.classList.add('active');
            document.getElementById(tab.dataset.tab).classList.add('active');
        });
    });

    // --- Profile Management ---
    const profileFields = [
        'fullName', 'email', 'phone', 'location',
        'linkedin', 'portfolio', 'headline', 'summary',
        'rawCv', 'openaiApiKey'
    ];

    // Load Profile
    chrome.storage.sync.get(profileFields, (data) => {
        profileFields.forEach(field => {
            if (data[field]) {
                document.getElementById(field).value = data[field];
            }
        });
    });

    // Save Profile
    document.getElementById('btn-save-profile').addEventListener('click', () => {
        const data = {};
        profileFields.forEach(field => {
            data[field] = document.getElementById(field).value;
        });

        chrome.storage.sync.set(data, () => {
            const btn = document.getElementById('btn-save-profile');
            const originalText = btn.innerText;
            btn.innerText = 'Saved!';
            setTimeout(() => btn.innerText = originalText, 1500);
        });
    });

    // --- Job Context & Cover Letter ---

    // Scrape Job Description
    document.getElementById('btn-scrape-job').addEventListener('click', async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        if (!tab) {
            alert('No active tab found.');
            return;
        }

        // Check if we can communicate with the content script
        chrome.tabs.sendMessage(tab.id, { type: 'SCRAPE_JOB_DESCRIPTION' }, (response) => {
            if (chrome.runtime.lastError) {
                console.error(chrome.runtime.lastError);
                alert('Could not connect to the page. Please try refreshing the page and trying again.');
                return;
            }

            if (response && response.success) {
                document.getElementById('jobDescription').value = response.description;
            } else {
                alert('Failed to scrape job description.');
            }
        });
    });

    // Generate Cover Letter
    document.getElementById('btn-generate-cl').addEventListener('click', () => {
        const profile = {};
        profileFields.forEach(field => {
            profile[field] = document.getElementById(field).value;
        });

        const jobDescription = document.getElementById('jobDescription').value;
        const btn = document.getElementById('btn-generate-cl');

        if (!jobDescription) {
            alert('Please enter or scrape a job description first.');
            return;
        }

        // Auto-save profile (including API key) when generating
        chrome.storage.sync.set(profile);

        btn.innerText = 'Generating...';
        btn.disabled = true;

        chrome.runtime.sendMessage({
            type: 'GENERATE_COVER_LETTER',
            profile,
            jobDescription
        }, (response) => {
            btn.innerText = 'Generate Cover Letter';
            btn.disabled = false;

            if (response && response.success) {
                document.getElementById('coverLetter').value = response.coverLetter;
            } else {
                alert('Error generating cover letter: ' + (response ? response.error : 'Unknown error'));
            }
        });
    });

    // Tailor CV
    document.getElementById('btn-tailor-cv').addEventListener('click', () => {
        const profile = {};
        profileFields.forEach(field => {
            profile[field] = document.getElementById(field).value;
        });

        const jobDescription = document.getElementById('jobDescription').value;
        const btn = document.getElementById('btn-tailor-cv');

        if (!jobDescription) {
            alert('Please enter or scrape a job description first.');
            return;
        }

        if (!profile.rawCv) {
            alert('Please enter your Raw CV in the Profile tab first.');
            return;
        }

        // Auto-save profile
        chrome.storage.sync.set(profile);

        btn.innerText = 'Tailoring...';
        btn.disabled = true;

        // Listen for the result
        const messageListener = (message) => {
            if (message.type === 'CV_GENERATED_SUCCESS') {
                document.getElementById('tailoredCv').value = message.tailoredCv;
                document.getElementById('btn-download-cv').style.display = 'inline-block';
                btn.innerText = 'Tailor CV to Job';
                btn.disabled = false;
                chrome.runtime.onMessage.removeListener(messageListener);
            } else if (message.type === 'CV_GENERATED_ERROR') {
                alert('Error tailoring CV: ' + message.error);
                btn.innerText = 'Tailor CV to Job';
                btn.disabled = false;
                chrome.runtime.onMessage.removeListener(messageListener);
            }
        };
        chrome.runtime.onMessage.addListener(messageListener);

        chrome.runtime.sendMessage({
            type: 'GENERATE_TAILORED_CV',
            profile,
            jobDescription
        }, (response) => {
            if (chrome.runtime.lastError) {
                console.error("Runtime Error:", chrome.runtime.lastError);
                // If immediate failure
                alert('Error: ' + chrome.runtime.lastError.message);
                btn.innerText = 'Tailor CV to Job';
                btn.disabled = false;
                chrome.runtime.onMessage.removeListener(messageListener);
                return;
            }
            // Response will be { success: true, status: 'processing' }
            console.log("Request sent, waiting for async result...", response);
        });
    });

    // Download CV
    document.getElementById('btn-download-cv').addEventListener('click', () => {
        const cvContent = document.getElementById('tailoredCv').value;
        if (!cvContent) {
            alert('No CV content to download.');
            return;
        }

        const blob = new Blob([cvContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tailored_cv.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    // Autofill
    document.getElementById('btn-autofill').addEventListener('click', async () => {
        const profile = {};
        profileFields.forEach(field => {
            profile[field] = document.getElementById(field).value;
        });
        // Also include cover letter
        profile.coverLetter = document.getElementById('coverLetter').value;

        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        chrome.tabs.sendMessage(tab.id, { type: 'AUTOFILL_FORM', profile }, (response) => {
            if (response && response.success) {
                const btn = document.getElementById('btn-autofill');
                const originalText = btn.innerText;
                btn.innerText = `Filled ${response.result.filled} fields`;
                setTimeout(() => btn.innerText = originalText, 2000);
            }
        });
    });

    // --- Job Tracker ---

    // Pre-fill Job Form
    document.getElementById('btn-prefill-job').addEventListener('click', async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        if (!tab) {
            alert('No active tab found.');
            return;
        }

        chrome.tabs.sendMessage(tab.id, { type: 'SCRAPE_JOB_METADATA' }, (response) => {
            if (chrome.runtime.lastError) {
                console.error(chrome.runtime.lastError);
                alert('Could not connect to the page. Please try refreshing the page and trying again.');
                return;
            }

            if (response && response.success) {
                document.getElementById('jobTitle').value = response.metadata.title || '';
                document.getElementById('jobCompany').value = response.metadata.company || '';
                document.getElementById('jobUrl').value = response.metadata.url || '';
            } else {
                alert('Failed to scrape job metadata.');
            }
        });
    });

    // Add Job
    document.getElementById('btn-add-job').addEventListener('click', () => {
        const job = {
            id: Date.now().toString(),
            title: document.getElementById('jobTitle').value,
            company: document.getElementById('jobCompany').value,
            url: document.getElementById('jobUrl').value,
            status: document.getElementById('jobStatus').value,
            notes: document.getElementById('jobNotes').value,
            dateApplied: new Date().toLocaleDateString()
        };

        if (!job.title || !job.company) {
            alert('Title and Company are required.');
            return;
        }

        chrome.storage.sync.get(['jobApplications'], (data) => {
            const jobs = data.jobApplications || [];
            jobs.unshift(job); // Add to top
            chrome.storage.sync.set({ jobApplications: jobs }, () => {
                renderJobs(jobs);
                // Clear form
                document.getElementById('jobTitle').value = '';
                document.getElementById('jobCompany').value = '';
                document.getElementById('jobUrl').value = '';
                document.getElementById('jobNotes').value = '';
            });
        });
    });

    // Load and Render Jobs
    chrome.storage.sync.get(['jobApplications'], (data) => {
        renderJobs(data.jobApplications || []);
    });

    function renderJobs(jobs) {
        const list = document.getElementById('job-list');
        list.innerHTML = '';

        if (jobs.length === 0) {
            list.innerHTML = '<div class="empty-state">No jobs tracked yet.</div>';
            return;
        }

        jobs.forEach(job => {
            const card = document.createElement('div');
            card.className = 'job-card';
            card.innerHTML = `
        <div class="job-header">
          <div>
            <h3 class="job-title">${escapeHtml(job.title)}</h3>
            <div class="job-company">${escapeHtml(job.company)}</div>
          </div>
          <button class="delete-btn" data-id="${job.id}">&times;</button>
        </div>
        <div class="job-meta">
          <span class="status-pill status-${job.status.toLowerCase()}">${job.status}</span>
          <span>${job.dateApplied}</span>
        </div>
        ${job.url ? `<div style="margin-top:5px; font-size:11px;"><a href="${job.url}" target="_blank">Open Job &rarr;</a></div>` : ''}
      `;
            list.appendChild(card);
        });

        // Add delete listeners
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.dataset.id;
                deleteJob(id);
            });
        });
    }

    function deleteJob(id) {
        chrome.storage.sync.get(['jobApplications'], (data) => {
            const jobs = data.jobApplications || [];
            const newJobs = jobs.filter(job => job.id !== id);
            chrome.storage.sync.set({ jobApplications: newJobs }, () => {
                renderJobs(newJobs);
            });
        });
    }

    function escapeHtml(text) {
        if (!text) return '';
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
});
