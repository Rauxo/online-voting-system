document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    const activeElectionId = sessionStorage.getItem('activeElectionId');
    if (!activeElectionId) {
        alert('No active election session found. Redirecting to Dashboard.');
        window.location.href = 'user-dashboard.html';
        return;
    }

    fetchUserProfile();
    loadElectionDetails(token, activeElectionId);
});

async function fetchUserProfile() {
    const res = await fetch('/api/users/profile', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    const data = await res.json();
    if(res.ok) {
        document.getElementById('voter-name').innerText = `Voter: ${data.name}`;
    }
}

async function loadElectionDetails(token, electionId) {
    try {
        const res = await fetch(`/api/elections/${electionId}/candidates`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        
        if (res.ok) {
            document.getElementById('election-title').innerText = data.title;
            renderCandidates(data.groupedCandidates, electionId, token);
            fetchTopLeadingParty(electionId, token);
        } else {
            alert(data.message);
        }
    } catch(err) {
        console.error(err);
    }
}

function renderCandidates(groupedCandidates, electionId, token) {
    const container = document.getElementById('candidates-container');
    container.innerHTML = '';

    for (const [position, candidates] of Object.entries(groupedCandidates)) {
        let sectionHtml = `
            <div style="margin-bottom: 40px;">
                <h3 style="color:var(--highlight-saffron); font-size:22px; border-bottom: 2px solid var(--border-color); padding-bottom:10px; margin-bottom:20px;">
                    Position: ${position}
                </h3>
                <div class="candidates-grid">
        `;

        candidates.forEach(cand => {
            const imgSrc = cand.image ? cand.image : 'https://via.placeholder.com/150';
            sectionHtml += `
                <div class="candidate-card">
                    <img src="${imgSrc}" alt="${cand.name}">
                    <h4>${cand.name}</h4>
                    <p style="font-weight:600; color:var(--text-dark)">Party: ${cand.party}</p>
                    <button class="btn btn-accent" onclick="castVote('${electionId}', '${cand._id}', '${position}')" style="width:100%; border-radius: 20px;">
                        Vote
                    </button>
                </div>
            `;
        });

        sectionHtml += `</div></div>`;
        container.innerHTML += sectionHtml;
    }
}

async function castVote(electionId, candidateId, position) {
    if(!confirm(`Are you sure you want to cast your vote for this candidate for ${position}? This cannot be undone.`)) {
        return;
    }

    const token = localStorage.getItem('token');
    try {
        const res = await fetch('/api/votes/cast', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ electionId, candidateId, position })
        });
        const data = await res.json();

        alert(data.message);
        // Wait visually
        if(res.ok) {
            // Disable voting buttons for that position to mock visual feedback immediately
            // But they can also just back-navigation block
        }
    } catch(err) {
        console.error(err);
    }
}

async function fetchTopLeadingParty(electionId, token) {
    try {
        const res = await fetch(`/api/elections/${electionId}/results`, {
             headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok && data.results) {
             const partyLeadCounts = {};
             for (const pos in data.results) {
                 const candidates = data.results[pos];
                 candidates.forEach(cand => {
                      if (cand.isLeading) {
                          partyLeadCounts[cand.party] = (partyLeadCounts[cand.party] || 0) + 1;
                      }
                 });
             }
             let topParty = null;
             let maxLeads = 0;
             for (const [party, leads] of Object.entries(partyLeadCounts)) {
                 if (leads > maxLeads) {
                      maxLeads = leads;
                      topParty = party;
                 }
             }

             if (topParty) {
                 const noticeDiv = document.querySelector('.vote-notice');
                 // Only append if it doesn't already exist
                 if (!document.getElementById('leading-party-display')) {
                     const leadElem = document.createElement('h3');
                     leadElem.id = 'leading-party-display';
                     leadElem.style.color = "var(--accent-green)";
                     leadElem.style.marginTop = "10px";
                     leadElem.innerText = `🏆 Current Overall Leading Party: ${topParty}`;
                     noticeDiv.appendChild(leadElem);
                 }
             }
        }
    } catch(err) {
        console.error("Could not fetch leading party", err);
    }
}
