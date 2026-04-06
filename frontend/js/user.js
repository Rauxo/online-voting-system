document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }
    
    // Authorization check
    if(localStorage.getItem('userRole') === 'admin') {
         window.location.href = 'admin-dashboard.html';
         return;
    }

    loadUserProfile();

    // Password form
    document.getElementById('change-password-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const oldPassword = document.getElementById('old-password').value;
        const newPassword = document.getElementById('new-password').value;

        try {
            const res = await fetch('/api/users/change-password', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ oldPassword, newPassword })
            });
            const data = await res.json();
            alert(data.message);
            if(res.ok) document.getElementById('change-password-form').reset();
        } catch(err) {
            console.error(err);
        }
    });

    // Enter Voting Booth form
    document.getElementById('enter-election-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const electionCode = document.getElementById('election-code').value;

        try {
            const res = await fetch('/api/elections/verify-code', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ electionCode })
            });
            const data = await res.json();
            
            if (res.ok) {
                // Store active election id to session storage and redirect
                sessionStorage.setItem('activeElectionId', data._id);
                window.location.href = 'vote.html';
            } else {
                alert(data.message);
            }
        } catch(err) {
            console.error(err);
        }
    });
});

function showSection(sectionId, element) {
    document.querySelectorAll('.content-section').forEach(sec => sec.style.display = 'none');
    document.getElementById(sectionId).style.display = 'block';

    document.querySelectorAll('.sidebar a').forEach(a => a.classList.remove('active'));
    element.classList.add('active');

    if (sectionId === 'results-section') {
        fetchCompletedElections();
    }
}

async function loadUserProfile() {
    try {
        const res = await fetch('/api/users/profile', {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await res.json();
        if(res.ok) {
            document.getElementById('user-name').innerText = data.name;
            document.getElementById('user-email').innerText = data.email;
            document.getElementById('user-phone').innerText = data.phone;
        }
    } catch(err) {
         console.error(err);
    }
}

async function fetchCompletedElections() {
    // We can fetch from API or we just let it be. But to get "list" we haven't made a generic public list endpoint.
    // For simplicity, we could fetch /api/admin/elections but user is not admin.
    // WAIT: I should add a user-facing active/completed endpoint.
    // Since we didn't, let's just make the user enter the election code if they want to check the result,
    // OR we will create a simple fetch to a new endpoint if I update routes later.
    // Left empty for now, as we don't fetch a list.
}

async function loadResults() {
    const code = document.getElementById('res-election-code').value;
    if(!code) return alert('Enter a code');

    try {
        const token = localStorage.getItem('token');
        // 1. Get election id
        const resCode = await fetch('/api/elections/verify-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ electionCode: code, isResultCheck: true })
        });
        const eleData = await resCode.json();

        if(!resCode.ok) return alert(eleData.message);

        // 2. Fetch results
        const resResult = await fetch(`/api/elections/${eleData._id}/results`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const resultData = await resResult.json();

        if(resResult.ok) {
            document.getElementById('results-display').style.display = 'block';
            document.getElementById('res-election-title').innerText = resultData.title + " - Results";

            const container = document.getElementById('res-tables-container');
            container.innerHTML = '';

            for (const [position, candidates] of Object.entries(resultData.results)) {
                let tableHtml = `
                    <h4 style="margin-top:20px; color:var(--highlight-saffron)">Position: ${position}</h4>
                    <table style="width:100%; border-collapse:collapse; margin-top:10px;">
                        <thead>
                            <tr>
                                <th style="border: 1px solid #ddd; padding: 8px;">Candidate</th>
                                <th style="border: 1px solid #ddd; padding: 8px;">Party</th>
                                <th style="border: 1px solid #ddd; padding: 8px;">Votes</th>
                                <th style="border: 1px solid #ddd; padding: 8px;">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                `;
                candidates.forEach(cand => {
                    const statusText = cand.isLeading ? '<strong style="color:var(--accent-green)">Winner / Leading</strong>' : '';
                    tableHtml += `
                        <tr>
                            <td style="border: 1px solid #ddd; padding: 8px; display:flex; align-items:center; gap:10px;">
                                <img src="${cand.image || 'https://via.placeholder.com/40'}" width="40" height="40" style="border-radius:50%"> 
                                ${cand.name}
                            </td>
                            <td style="border: 1px solid #ddd; padding: 8px;">${cand.party}</td>
                            <td style="border: 1px solid #ddd; padding: 8px;">${cand.votes}</td>
                            <td style="border: 1px solid #ddd; padding: 8px;">${statusText}</td>
                        </tr>
                    `;
                });
                tableHtml += `</tbody></table>`;
                container.innerHTML += tableHtml;
            }
        }
    } catch(err) { console.error(err); }
}

function logoutUser() {
    localStorage.clear();
    window.location.href = 'index.html';
}
