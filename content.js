// Content script for Job Application Autofill Extension

console.log("flingor apply ai Content Script Loaded");

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === "SCRAPE_JOB_METADATA") {
        const metadata = scrapeJobMetadata();
        sendResponse({ success: true, metadata });
    } else if (request.type === "SCRAPE_JOB_DESCRIPTION") {
        const description = scrapeJobDescription();
        sendResponse({ success: true, description });
    } else if (request.type === "AUTOFILL_FORM") {
        const result = autofillForm(request.profile);
        sendResponse({ success: true, result });
    }
});

function scrapeJobMetadata() {
    // Basic heuristics for title and company
    let title = document.title;
    let company = "";
    let url = window.location.href;

    // Try to find h1 for title
    const h1 = document.querySelector('h1');
    if (h1) {
        title = h1.innerText.trim();
    }

    // Try to find company name (often in meta tags or specific classes)
    const metaCompany = document.querySelector('meta[property="og:site_name"]');
    if (metaCompany) {
        company = metaCompany.content;
    } else {
        // Fallback: try to guess from domain or title
        company = window.location.hostname.replace('www.', '').split('.')[0];
    }

    return { title, company, url };
}

function scrapeJobDescription() {
    // Try to find the main content area
    // Common selectors for job boards
    const selectors = [
        '#job-description',
        '.job-description',
        '[class*="description"]',
        '[id*="description"]',
        'main',
        'article'
    ];

    for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element && element.innerText.length > 100) {
            return element.innerText.trim();
        }
    }

    // Fallback: just return body text (truncated)
    return document.body.innerText.substring(0, 5000);
}

function autofillForm(profile) {
    if (!profile) return { filled: 0 };

    let filledCount = 0;
    const inputs = document.querySelectorAll('input, textarea, select');

    inputs.forEach(input => {
        if (input.type === 'hidden' || input.disabled) return;

        const label = findLabelForInput(input);
        const context = (label + " " + (input.name || "") + " " + (input.id || "") + " " + (input.placeholder || "")).toLowerCase();

        let valueToFill = null;

        if (context.includes('name') && !context.includes('file') && !context.includes('company')) {
            if (context.includes('first')) {
                valueToFill = profile.fullName.split(' ')[0];
            } else if (context.includes('last')) {
                valueToFill = profile.fullName.split(' ').slice(1).join(' ');
            } else {
                valueToFill = profile.fullName;
            }
        } else if (context.includes('email')) {
            valueToFill = profile.email;
        } else if (context.includes('phone') || context.includes('mobile')) {
            valueToFill = profile.phone;
        } else if (context.includes('linkedin')) {
            valueToFill = profile.linkedin;
        } else if (context.includes('portfolio') || context.includes('website')) {
            valueToFill = profile.portfolio;
        } else if (context.includes('location') || context.includes('city') || context.includes('address')) {
            valueToFill = profile.location;
        } else if (context.includes('headline')) {
            valueToFill = profile.headline;
        } else if (context.includes('summary') || context.includes('about')) {
            valueToFill = profile.summary;
        } else if (context.includes('cover') && context.includes('letter')) {
            valueToFill = profile.coverLetter;
        }

        if (valueToFill) {
            input.value = valueToFill;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            filledCount++;
        }
    });

    return { filled: filledCount };
}

function findLabelForInput(input) {
    // 1. Check for label tag with 'for' attribute
    if (input.id) {
        const label = document.querySelector(`label[for="${input.id}"]`);
        if (label) return label.innerText;
    }

    // 2. Check for parent label
    const parentLabel = input.closest('label');
    if (parentLabel) return parentLabel.innerText;

    // 3. Check for aria-label
    if (input.getAttribute('aria-label')) return input.getAttribute('aria-label');

    return "";
}
