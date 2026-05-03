console.log("Email writer Extension - Content script loaded");


function createAIButton() {
    const button = document.createElement('div');
    button.className = 'dC T-J J-J5-Ji aoO v7 T-I-atl L3'
    button.style.marginRight = '8px';
    button.innerHTML = 'AI Reply';
    button.setAttribute('role', 'button');
    button.setAttribute('data-tooltip', 'Generate AI Reply');
    return button;

}

function findComposeToolbar() {
    const selectors = [
        '.btC',
        '.aDh',
        '[role="toolbar"]',
        '.gU.Up'
    ];

    for (const selector of selectors) {
        const toolbar = document.querySelector(selector);
        if (toolbar)
            return toolbar;

        return null;
    }


}

function getEmailContent() {
    const selectors = [
        '.h7',
        '.a3s.aiL',
        '[role="presentation"]',
        '.gmail_quote'
    ];

    for (const selector of selectors) {
        const content = document.querySelector(selector);
        if (content)
            return content.innerText.trim();

        return '';
    }
}


function injectButton() {

    const existingButton = document.querySelector('.ai-reply-button');
    if (existingButton) existingButton.remove();

    const toolbar = findComposeToolbar();
    if (!toolbar) {
        console.log("Toolbar Not Found");
        return;
    }
    console.log("Toolbar found, Creating AI Button ");
    const button = createAIButton();
    button.classList.add('.ai-reply-button')

    button.addEventListener('click', async () => {
        const localUrl = 'http://localhost:8080/api/email/generate';
        const remoteUrl = 'https://email-writer-backend-production-58fa.up.railway.app/api/email/generate';

        try {
            button.innerHTML = 'Generating...';
            button.style.pointerEvents = 'none';

            const emailContent = getEmailContent();
            let response;

            try {
                // 1. Attempt Localhost first
                console.log("Attempting Localhost...");
                response = await fetch(localUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ emailContent, tone: "professional" })
                });
            } catch (localError) {
                // 2. Localhost failed (server not running), so try Remote
                console.log("Localhost unavailable, switching to Remote Railway...");
                response = await fetch(remoteUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ emailContent, tone: "professional" })
                });
            }

            if (!response || !response.ok) throw new Error('Both API links failed');

            const generatedReply = await response.text();
            const composeBox = document.querySelector('[role="textbox"][g_editable="true"]');

            if (composeBox) {
                composeBox.focus();
                document.execCommand('insertText', false, generatedReply);
            }
        } catch (error) {
            console.error("Connection Error:", error);
            alert('Could not connect to AI servers. Please check your internet or local server.');
        } finally {
            button.innerHTML = 'AI Reply';
            button.style.pointerEvents = 'auto';
        }
    });


    toolbar.insertBefore(button, toolbar.firstChild);
}



// The MutationObserver interface provides the ability to watch for changes being made to the DOM tree.
const observer = new MutationObserver((mutatons) => {
    for (const mutation of mutatons) {
        // we are checking if there are any changes in the DOM if (exp we open reply , or compose button then dialog box opens so just checking with selectors ) 
        // and storing changes in an array we will compare changes
        const addedNotes = Array.from(mutation.addedNodes);

        // checking any inline compose or pop ups. The some property function is used to check
        // some is used to check if at least one elem in array matches condition
        // (.aDh, .btC, [role="dialog"])  these are classes in the gmail inspect 
        const hasComposeElements = addedNotes.some(node =>
            node.nodeType === Node.ELEMENT_NODE &&
            (node.matches('.aDh, .btC, [role="dialog"]') || node.querySelector('.aDh, .btC, [role="dialog"]'))

        );

        if (hasComposeElements) {
            console.log("Compose window detected");
            setTimeout(injectButton, 500);

        }
    }
});

// observing document body and also passing options 
observer.observe(document.body, {
    childList: true,
    subtree: true
})