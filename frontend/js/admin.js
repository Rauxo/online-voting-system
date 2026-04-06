function checkAdminAuth() {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('userRole');
    
    if (!token || role !== 'admin') {
        window.location.href = 'admin-login.html';
        return false;
    }
    return true;
}

// Ensure elements exist before binding
const createElForm = document.getElementById('create-election-form');
if (createElForm) {
    createElForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('el-title').value;
        const startDate = document.getElementById('el-start-date').value;
        const endDate = document.getElementById('el-end-date').value;
        const parties = document.getElementById('el-parties').value;
        const positions = document.getElementById('el-positions').value;

        const res = await fetchWithAuth('/api/admin/elections', {
            method: 'POST',
            body: JSON.stringify({ title, startDate, endDate, parties, positions })
        });
        if(res.ok) {
            document.getElementById('create-eval-modal').style.display = 'none';
            loadElections();
        }
    });
}

const addCandForm = document.getElementById('add-candidate-form');
if (addCandForm) {
    addCandForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const eleId = document.getElementById('cand-election-id').value;
        
        const formData = new FormData();
        formData.append('name', document.getElementById('cand-name').value);
        formData.append('party', document.getElementById('cand-party').value);
        formData.append('position', document.getElementById('cand-position').value);
        
        const fileField = document.getElementById('cand-file');
        if(fileField.files[0]) {
            formData.append('image', fileField.files[0]);
        }

        const res = await fetchWithAuth(`/api/admin/elections/${eleId}/candidates`, {
            method: 'POST',
            body: formData
        });
        
        if(res.ok) {
            alert('Candidate Added!');
            document.getElementById('add-candidate-modal').style.display = 'none';
            document.getElementById('add-candidate-form').reset();
        }
    });
}

async function fetchWithAuth(url, options = {}) {
    if(!options.headers) options.headers = {};
    const token = localStorage.getItem('token');
    // Don't override Content-Type if it is FormData
    if (!(options.body instanceof FormData)) {
       options.headers['Content-Type'] = 'application/json';
    }
    options.headers['Authorization'] = `Bearer ${token}`;
    return fetch(url, options);
}

// Stats
let electionChartInstance = null;
async function loadDashboardStats() {
    try {
        const res = await fetchWithAuth('/api/admin/stats');
        const data = await res.json();
        if(res.ok) {
            document.getElementById('stat-users').innerText = data.totalUsers;
            document.getElementById('stat-active').innerText = data.elections.active;
            document.getElementById('stat-total').innerText = data.elections.total;
            
            // Build Chart
            if (data.chartData && document.getElementById('electionChart')) {
                const ctx = document.getElementById('electionChart').getContext('2d');
                if (electionChartInstance) electionChartInstance.destroy();
                
                const labels = data.chartData.map(d => d.title);
                const votes = data.chartData.map(d => d.votes);
                
                electionChartInstance = new Chart(ctx, {
                    type: 'line',
                    data: {
                        labels: labels,
                        datasets: [{
                            label: 'Total Votes',
                            data: votes,
                            backgroundColor: '#1E3A8A',
                            borderRadius: 4
                        }]
                    },
                    options: {
                        responsive: true,
                        scales: { y: { beginAtZero: true } }
                    }
                });
            }
        }
    } catch(err) { console.error(err); }
}

// Users
async function loadUsers() {
    try {
        const res = await fetchWithAuth('/api/admin/users');
        const users = await res.json();
        if(res.ok) {
            const tbody = document.querySelector('#users-table tbody');
            tbody.innerHTML = '';
            users.forEach(u => {
                tbody.innerHTML += `
                    <tr>
                        <td>${u.name}</td>
                        <td>${u.email}</td>
                        <td>${u.phone}</td>
                        <td>${u.isVerified ? 'Yes' : 'No'}</td>
                        <td><span style="color:${u.isBlocked ? 'red' : 'green'}">${u.isBlocked ? 'Blocked' : 'Active'}</span></td>
                        <td>
                            <button onclick="toggleBlock('${u._id}')" class="btn btn-primary btn-sm">${u.isBlocked ? 'Unblock' : 'Block'}</button>
                            <button onclick="deleteUser('${u._id}')" class="btn btn-accent btn-sm" style="background:#dc2626;">Delete</button>
                        </td>
                    </tr>
                `;
            });
        }
    } catch(err) { console.error(err); }
}

async function toggleBlock(id) {
    await fetchWithAuth(`/api/admin/users/${id}/block`, { method: 'PUT' });
    loadUsers();
}
async function deleteUser(id) {
    if(confirm('Are you sure?')) {
        await fetchWithAuth(`/api/admin/users/${id}`, { method: 'DELETE' });
        loadUsers();
    }
}

// Elections
async function loadElections() {
    try {
        const res = await fetchWithAuth('/api/admin/elections');
        const elections = await res.json();
        if(res.ok) {
            window.electionsData = elections;
            const tbody = document.querySelector('#elections-table tbody');
            tbody.innerHTML = '';
            elections.forEach(e => {
                tbody.innerHTML += `
                    <tr>
                        <td>${e.title}</td>
                        <td><strong style="color:var(--primary-blue); font-size:18px;">${e.electionCode}</strong></td>
                        <td>
                             <select onchange="updateEStatus('${e._id}', this.value)" style="padding:5px; border-radius:5px;">
                                 <option value="upcoming" ${e.status === 'upcoming'?'selected':''}>Upcoming</option>
                                 <option value="active" ${e.status === 'active'?'selected':''}>Active</option>
                                 <option value="completed" ${e.status === 'completed'?'selected':''}>Completed</option>
                             </select>
                        </td>
                        <td>${new Date(e.endDate).toLocaleString()}</td>
                        <td>
                            <button onclick="openCandidateModal('${e._id}')" class="btn btn-primary btn-sm" style="margin-bottom: 5px;">+ Candidate</button>
                            <button onclick="viewAdminResults('${e._id}')" class="btn btn-highlight btn-sm">Results</button>
                        </td>
                    </tr>
                `;
            });
        }
    } catch(err) { console.error(err); }
}

async function updateEStatus(id, status) {
    await fetchWithAuth(`/api/admin/elections/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
    });
}

function openCreateElectionModal() {
    document.getElementById('create-eval-modal').style.display = 'flex';
}

function openCandidateModal(electionId) {
    document.getElementById('cand-election-id').value = electionId;
    
    // Populate select options
    const election = window.electionsData.find(e => e._id === electionId);
    if(election) {
        const partySelect = document.getElementById('cand-party');
        partySelect.innerHTML = '<option value="">Select a Party</option>';
        election.parties.forEach(p => {
             partySelect.innerHTML += `<option value="${p}">${p}</option>`;
        });

        const positionSelect = document.getElementById('cand-position');
        positionSelect.innerHTML = '<option value="">Select a Position</option>';
        election.positions.forEach(p => {
             positionSelect.innerHTML += `<option value="${p}">${p}</option>`;
        });
    }

    document.getElementById('add-candidate-modal').style.display = 'flex';
}

async function viewAdminResults(electionId) {
    try {
        const res = await fetchWithAuth(`/api/elections/${electionId}/results`);
        const resultData = await res.json();
        
        if(res.ok) {
            document.getElementById('view-results-modal').style.display = 'flex';
            document.getElementById('admin-res-title').innerText = resultData.title + " - Results";
            
            const container = document.getElementById('admin-res-tables-container');
            container.innerHTML = '';
            
            if (Object.keys(resultData.results).length === 0) {
                 container.innerHTML = '<p>No candidates or results available.</p>';
                 return;
            }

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
        } else {
            alert(resultData.message);
        }
    } catch(err) { console.error(err); }
}

function logoutAdmin() {
    localStorage.clear();
    window.location.href = 'admin-login.html';
}

// =======================
// PARTIES & CANDIDATES MANAGEMENT
// =======================

async function initSelectElections(selectId) {
    try {
        const res = await fetchWithAuth('/api/admin/elections');
        const elections = await res.json();
        if(res.ok) {
            window.electionsData = elections;
            const selectEl = document.getElementById(selectId);
            if(selectEl) {
                elections.forEach(e => {
                    selectEl.innerHTML += `<option value="${e._id}">${e.title}</option>`;
                });
            }
        }
    } catch(err) { console.error(err); }
}

// PARTIES
function loadElectionParties(electionId) {
    if(!electionId) {
        document.getElementById('parties-container').style.display = 'none';
        return;
    }
    const election = window.electionsData.find(e => e._id === electionId);
    if(election) {
        document.getElementById('parties-container').style.display = 'block';
        const tbody = document.querySelector('#parties-table tbody');
        tbody.innerHTML = '';
        election.parties.forEach((p, i) => {
            tbody.innerHTML += `
                <tr>
                    <td>${p}</td>
                    <td>
                        <button onclick="promptEditParty('${electionId}', ${i}, '${p.replace(/'/g, "\\'")}')" class="btn btn-primary btn-sm">Edit</button>
                        <button onclick="deleteParty('${electionId}', ${i})" class="btn btn-accent btn-sm" style="background:#dc2626;">Delete</button>
                    </td>
                </tr>
            `;
        });
    }
}

async function updatePartiesOnServer(electionId, newPartiesArray) {
    const res = await fetchWithAuth(`/api/admin/elections/${electionId}/parties`, {
        method: 'PUT',
        body: JSON.stringify({ parties: newPartiesArray })
    });
    if(res.ok) {
        await initSelectElections(null); // refresh global
        loadElectionParties(electionId); // refresh UI if open
    } else {
        alert('Failed to update parties');
    }
}

async function addParty() {
    const electionId = document.getElementById('party-election-select').value;
    const newName = document.getElementById('new-party-name').value.trim();
    if(!electionId || !newName) return;
    
    const election = window.electionsData.find(e => e._id === electionId);
    let updatedParties = [...election.parties, newName];
    document.getElementById('new-party-name').value = '';
    await updatePartiesOnServer(electionId, updatedParties);
}

let activeEditElectionId = null;
function promptEditParty(electionId, index, currentName) {
    activeEditElectionId = electionId;
    document.getElementById('edit-party-index').value = index;
    document.getElementById('edit-party-name').value = currentName;
    document.getElementById('edit-party-modal').style.display = 'flex';
}

async function savePartyEdit() {
    const index = parseInt(document.getElementById('edit-party-index').value);
    const updatedName = document.getElementById('edit-party-name').value.trim();
    const election = window.electionsData.find(e => e._id === activeEditElectionId);
    
    if(!updatedName || !election) return;
    let parties = [...election.parties];
    parties[index] = updatedName;
    
    document.getElementById('edit-party-modal').style.display = 'none';
    await updatePartiesOnServer(activeEditElectionId, parties);
}

async function deleteParty(electionId, index) {
    if(confirm('Delete this party? Check if candidates are tied to it first.')){
        const election = window.electionsData.find(e => e._id === electionId);
        let parties = [...election.parties];
        parties.splice(index, 1);
        await updatePartiesOnServer(electionId, parties);
    }
}

// CANDIDATES
function loadElectionCandidatesWrapper(electionId) {
    if(!electionId) {
        document.getElementById('candidates-wrapper').style.display = 'none';
        return;
    }
    const election = window.electionsData.find(e => e._id === electionId);
    if(election) {
        document.getElementById('candidates-wrapper').style.display = 'block';
        const tbody = document.querySelector('#admin-candidates-table tbody');
        tbody.innerHTML = '';
        election.candidates.forEach(c => {
            tbody.innerHTML += `
                <tr>
                    <td>
                        <div style="display:flex; align-items:center; gap:10px;">
                            <img src="${c.image || 'https://via.placeholder.com/40'}" style="width:40px; height:40px; border-radius:50%; object-fit:cover;">
                            ${c.name}
                        </div>
                    </td>
                    <td>${c.party}</td>
                    <td>${c.position}</td>
                    <td>
                        <button onclick="promptEditCandidate('${electionId}', '${c._id}')" class="btn btn-primary btn-sm">Edit</button>
                        <button onclick="deleteCandidateAction('${electionId}', '${c._id}')" class="btn btn-accent btn-sm" style="background:#dc2626;">Delete</button>
                    </td>
                </tr>
            `;
        });
    }
}

function promptEditCandidate(electionId, candId) {
    const election = window.electionsData.find(e => e._id === electionId);
    const candidate = election.candidates.find(c => c._id === candId);
    
    if(election && candidate) {
        document.getElementById('edit-cand-id').value = candId;
        document.getElementById('edit-cand-name').value = candidate.name;
        activeEditElectionId = electionId;
        
        const partySelect = document.getElementById('edit-cand-party');
        partySelect.innerHTML = '';
        election.parties.forEach(p => {
             partySelect.innerHTML += `<option value="${p}" ${p===candidate.party?'selected':''}>${p}</option>`;
        });

        const positionSelect = document.getElementById('edit-cand-position');
        positionSelect.innerHTML = '';
        election.positions.forEach(p => {
             positionSelect.innerHTML += `<option value="${p}" ${p===candidate.position?'selected':''}>${p}</option>`;
        });
        
        document.getElementById('edit-candidate-modal').style.display = 'flex';
    }
}

const editCandForm = document.getElementById('edit-candidate-form');
if (editCandForm) {
    editCandForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const candId = document.getElementById('edit-cand-id').value;
        const eleId = activeEditElectionId;
        
        const formData = new FormData();
        formData.append('name', document.getElementById('edit-cand-name').value);
        formData.append('party', document.getElementById('edit-cand-party').value);
        formData.append('position', document.getElementById('edit-cand-position').value);
        
        const fileField = document.getElementById('edit-cand-image');
        if(fileField.files[0]) {
            formData.append('image', fileField.files[0]);
        }

        const res = await fetchWithAuth(`/api/admin/elections/${eleId}/candidates/${candId}`, {
            method: 'PUT',
            body: formData
        });
        
        if(res.ok) {
            alert('Candidate Updated!');
            document.getElementById('edit-candidate-modal').style.display = 'none';
            await initSelectElections(null); // Refreshes global state
            loadElectionCandidatesWrapper(eleId); // Refreshes table UI
        }
    });
}

async function deleteCandidateAction(electionId, candId) {
    if(confirm('Are you certain you want to delete this candidate?')) {
        const res = await fetchWithAuth(`/api/admin/elections/${electionId}/candidates/${candId}`, {
            method: 'DELETE'
        });
        if(res.ok) {
            await initSelectElections(null);
            loadElectionCandidatesWrapper(electionId);
        }
    }
}
