// ========================================= 
// REQUEST MANAGEMENT - requests.js
// ========================================= 

// Request management functions
function loadRequests() {
    const tbody = document.getElementById('requestsTableBody');
    const createBtn = document.getElementById('createRequestBtn');
    
    // Show/hide create button based on permissions
    if (currentUser.permissions.createRequests) {
        createBtn.classList.remove('hidden');
    } else {
        createBtn.classList.add('hidden');
    }
    
    tbody.innerHTML = '';
    
    requests.forEach(request => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-gray-50';
        
        let statusClass = '';
        switch(request.status) {
            case 'Menunggu Staff':
                statusClass = 'status-waiting-staff';
                break;
            case 'Menunggu Manager':
                statusClass = 'status-waiting-manager';
                break;
            case 'Disetujui':
                statusClass = 'status-approved';
                break;
            case 'Ditolak':
                statusClass = 'status-rejected';
                break;
            default:
                statusClass = 'status-pending';
        }
        
        let actionCell = '';
        const detailBtn = `<button onclick=\"showRequestDetail('${request.id}')\" class=\"text-blue-600 hover:text-blue-800 mr-2\" title=\"Detail\">🔍</button>`;
        
        if (request.status === 'Menunggu Staff' && currentUser.permissions.approveStaffRequests) {
            actionCell = `
                ${detailBtn}
                <button onclick=\"approveRequest('${request.id}', 'staff')\" class=\"text-green-600 hover:text-green-800 mr-2\">Setujui</button>
                <button onclick=\"rejectRequest('${request.id}')\" class=\"text-red-600 hover:text-red-800\">Tolak</button>
            `;
        } else if (request.status === 'Menunggu Manager' && currentUser.permissions.approveManagerRequests) {
            actionCell = `
                ${detailBtn}
                <button onclick=\"approveRequest('${request.id}', 'manager')\" class=\"text-green-600 hover:text-green-800 mr-2\">Setujui</button>
                <button onclick=\"rejectRequest('${request.id}')\" class=\"text-red-600 hover:text-red-800\">Tolak</button>
            `;
        } else {
            actionCell = detailBtn || '<span class="text-gray-400">-</span>';
        }
        
        row.innerHTML = `
            <td class=\"px-4 py-3 text-sm font-medium text-gray-900\">${request.id}</td>
            <td class=\"px-4 py-3 text-sm text-gray-900\">${new Date(request.date).toLocaleDateString('id-ID')}</td>
            <td class=\"px-4 py-3 text-sm text-gray-900\">${request.requester}</td>
            <td class=\"px-4 py-3 text-sm text-gray-500\">${request.division}</td>
            <td class=\"px-4 py-3 text-sm text-gray-900\">${request.item}</td>
            <td class=\"px-4 py-3 text-sm text-gray-900\">${request.quantity}</td>
            <td class=\"px-4 py-3\">
                <span class=\"inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusClass}\">
                    ${request.status}
                </span>
            </td>
            <td class=\"px-4 py-3 text-sm\">
                ${actionCell}
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

function filterRequests() {
    const statusFilter = document.getElementById('requestStatusFilter').value;
    
    const filteredRequests = requests.filter(request => {
        return !statusFilter || request.status === statusFilter;
    });
    
    const tbody = document.getElementById('requestsTableBody');
    tbody.innerHTML = '';
    
    filteredRequests.forEach(request => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-gray-50';
        
        let statusClass = '';
        switch(request.status) {
            case 'Menunggu Staff':
                statusClass = 'status-waiting-staff';
                break;
            case 'Menunggu Manager':
                statusClass = 'status-waiting-manager';
                break;
            case 'Disetujui':
                statusClass = 'status-approved';
                break;
            case 'Ditolak':
                statusClass = 'status-rejected';
                break;
            default:
                statusClass = 'status-pending';
        }
        
        let actionCell = '<span class="text-gray-400">-</span>';
        
        if (request.status === 'Menunggu Staff' && currentUser.permissions.approveStaffRequests) {
            actionCell = `
                <button onclick="approveRequest('${request.id}', 'staff')" class="text-green-600 hover:text-green-800 mr-2">Setujui</button>
                <button onclick="rejectRequest('${request.id}')" class="text-red-600 hover:text-red-800">Tolak</button>
            `;
        } else if (request.status === 'Menunggu Manager' && currentUser.permissions.approveManagerRequests) {
            actionCell = `
                <button onclick="approveRequest('${request.id}', 'manager')" class="text-green-600 hover:text-green-800 mr-2">Setujui</button>
                <button onclick="rejectRequest('${request.id}')" class="text-red-600 hover:text-red-800">Tolak</button>
            `;
        }
        
        row.innerHTML = `
            <td class="px-4 py-3 text-sm font-medium text-gray-900">${request.id}</td>
            <td class="px-4 py-3 text-sm text-gray-900">${new Date(request.date).toLocaleDateString('id-ID')}</td>
            <td class="px-4 py-3 text-sm text-gray-900">${request.requester}</td>
            <td class="px-4 py-3 text-sm text-gray-500">${request.division}</td>
            <td class="px-4 py-3 text-sm text-gray-900">${request.item}</td>
            <td class="px-4 py-3 text-sm text-gray-900">${request.quantity}</td>
            <td class="px-4 py-3">
                <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusClass}">
                    ${request.status}
                </span>
            </td>
            <td class="px-4 py-3 text-sm">
                ${actionCell}
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

function showRequestModal() {
    if (!currentUser.permissions.createRequests) {
        alert('Anda tidak memiliki izin untuk membuat permintaan.');
        return;
    }
    
    document.getElementById('requestModal').classList.remove('hidden');
    document.getElementById('requestModal').classList.add('flex');
    
    // Auto-fill for division users
    if (currentUser.division) {
        setTimeout(() => {
            document.getElementById('requesterName').value = currentUser.displayName;
            document.getElementById('requesterDivision').value = currentUser.division;
            document.getElementById('requesterName').readOnly = true;
            document.getElementById('requesterDivision').disabled = true;
        }, 100);
    }
}

function closeRequestModal() {
    document.getElementById('requestModal').classList.add('hidden');
    document.getElementById('requestModal').classList.remove('flex');
    document.getElementById('requestForm').reset();
    
    // Reset readonly/disabled states
    document.getElementById('requesterName').readOnly = false;
    document.getElementById('requesterDivision').disabled = false;
}

function populateRequestItems() {
    const select = document.getElementById('requestedItem');
    select.innerHTML = '<option value="">Pilih Barang</option>';
    
    items.forEach(item => {
        const option = document.createElement('option');
        option.value = item.name;
        option.textContent = `${item.code} - ${item.name}`;
        select.appendChild(option);
    });
}

async function addNewRequest(event) {
    event.preventDefault();
    
    if (!currentUser.permissions.createRequests) {
        alert('Anda tidak memiliki izin untuk membuat permintaan.');
        return;
    }
    
    const division = document.getElementById('requesterDivision').value;
    const requestNumber = generateRequestNumber(division);
    const requesterName = document.getElementById('requesterName').value;
    const itemName = document.getElementById('requestedItem').value;
    const quantity = parseInt(document.getElementById('requestedQuantity').value);
    
    const newRequest = {
        id: requestNumber,
        date: new Date().toISOString().split('T')[0],
        requester: requesterName,
        division: division,
        item: itemName,
        quantity: quantity,
        reason: document.getElementById('requestReason').value,
        status: 'Menunggu Staff'
    };
    
    try {
        await createRequestOnServer(newRequest);
        await fetchRequestsFromServer();
        
        // Add activity log
        addActivity('request_created', `Permintaan baru: ${itemName} (${quantity} unit) dari ${division} - ${requesterName}`, null, requestNumber);
        
        loadRequests();
        closeRequestModal();
        updateNotificationBadge();
        alert(`Permintaan berhasil dibuat dengan nomor ${requestNumber} dan menunggu persetujuan staff!`);
    } catch (e) {
        alert('Gagal membuat permintaan: ' + e.message);
    }
}

async function approveRequest(requestId, level) {
    const request = requests.find(r => r.id === requestId);
    if (!request) {
        alert('Permintaan tidak ditemukan!');
        return;
    }
    
    try {
        console.log(`Approving request ${requestId} at ${level} level`);
        
        if (level === 'staff' && currentUser.permissions.approveStaffRequests) {
            if (request.status !== 'Menunggu Staff') {
                alert('Permintaan ini tidak dapat disetujui pada tahap ini.');
                return;
            }
            
            const response = await updateRequestStatusOnServer(request.id, 'Menunggu Manager');
            console.log('Staff approval response:', response);
            
            addActivity('request_approved', `Permintaan ${request.id} disetujui staff: ${request.item} (${request.quantity} unit) dari ${request.division}`, null, request.id);
            alert('Permintaan disetujui staff. Menunggu persetujuan manager.');
            
        } else if (level === 'manager' && currentUser.permissions.approveManagerRequests) {
            if (request.status !== 'Menunggu Manager') {
                alert('Permintaan ini tidak dapat disetujui pada tahap ini.');
                return;
            }
            
            const response = await updateRequestStatusOnServer(request.id, 'Disetujui');
            console.log('Manager approval response:', response);
            
            addActivity('request_approved', `Permintaan ${request.id} disetujui manager: ${request.item} (${request.quantity} unit) dari ${request.division} - SIAP DIKELUARKAN`, null, request.id);
            alert('Permintaan disetujui manager. Barang dapat dikeluarkan.');
            
        } else {
            alert('Anda tidak memiliki izin untuk menyetujui permintaan ini.');
            console.error('Permission denied:', { level, permissions: currentUser.permissions });
            return;
        }
        
        // Refresh data
        await fetchRequestsFromServer();
        loadRequests();
        
        // Refresh activities
        if (typeof loadRecentActivities === 'function') {
            loadRecentActivities();
        }
        
        // Update notification badge
        if (typeof updateNotificationBadge === 'function') {
            updateNotificationBadge();
        }
        
    } catch (error) {
        console.error('Request approval error:', error);
        let errorMessage = 'Gagal memperbarui status permintaan';
        
        if (error.message && error.message.includes('REQUEST_NOT_FOUND')) {
            errorMessage = 'Permintaan tidak ditemukan';
        } else if (error.message && error.message.includes('INVALID_STATUS')) {
            errorMessage = 'Status permintaan tidak valid';
        } else if (error.message && error.message.includes('UPDATE_FAILED')) {
            errorMessage = 'Gagal memperbarui status di database';
        } else if (error.message) {
            errorMessage += ': ' + error.message;
        }
        
        alert(errorMessage);
    }
}

function showRequestDetail(requestId) {
    const request = requests.find(r => r.id === requestId);
    if (!request) return;
    const modal = document.getElementById('requestDetailModal');
    const body = document.getElementById('requestDetailBody');
    body.innerHTML = `
        <div class=\"space-y-2 text-sm\">
            <div class=\"flex justify-between\"><span class=\"text-gray-600\">ID Permintaan</span><span class=\"font-medium\">${request.id}</span></div>
            <div class=\"flex justify-between\"><span class=\"text-gray-600\">Tanggal</span><span class=\"font-medium\">${new Date(request.date).toLocaleDateString('id-ID')}</span></div>
            <div class=\"flex justify-between\"><span class=\"text-gray-600\">Peminta</span><span class=\"font-medium\">${request.requester}</span></div>
            <div class=\"flex justify-between\"><span class=\"text-gray-600\">Divisi</span><span class=\"font-medium\">${request.division}</span></div>
            <div class=\"flex justify-between\"><span class=\"text-gray-600\">Barang</span><span class=\"font-medium\">${request.item}</span></div>
            <div class=\"flex justify-between\"><span class=\"text-gray-600\">Jumlah</span><span class=\"font-medium\">${request.quantity}</span></div>
            <div class=\"flex justify-between\"><span class=\"text-gray-600\">Status</span><span class=\"font-medium\">${request.status}</span></div>
            <div><span class=\"text-gray-600\">Alasan:</span><div class=\"mt-1 p-2 bg-gray-50 rounded\">${request.reason || '-'}</div></div>
        </div>
    `;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeRequestDetailModal() {
    const modal = document.getElementById('requestDetailModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

async function rejectRequest(requestId) {
    if (confirm('Apakah Anda yakin ingin menolak permintaan ini? Semua aktivitas terkait permintaan ini akan dihapus.')) {
        const request = requests.find(r => r.id === requestId);
        if (request) {
            try {
                if ((request.status === 'Menunggu Staff' && currentUser.permissions.approveStaffRequests) ||
                    (request.status === 'Menunggu Manager' && currentUser.permissions.approveManagerRequests)) {
                    await updateRequestStatusOnServer(request.id, 'Ditolak');
                    
                    // Remove all related activities for this request
                    const removedActivities = removeActivitiesByReference('request_id', request.id);
                    
                    const rejectedBy = request.status === 'Menunggu Staff' ? 'staff' : 'manager';
                    addActivity('request_rejected', `Permintaan ${request.id} ditolak ${rejectedBy}: ${request.item} (${request.quantity} unit) dari ${request.division}`, null, request.id);
                    
                    await fetchRequestsFromServer();
                    loadRequests();
                    updateNotificationBadge();
                    
                    // Refresh activities display if on dashboard
                    if (typeof loadRecentActivities === 'function') {
                        loadRecentActivities();
                    }
                    
                    alert(`Permintaan ditolak. ${removedActivities > 0 ? `${removedActivities} aktivitas terkait dihapus.` : ''}`);
                } else {
                    alert('Anda tidak memiliki izin untuk menolak permintaan ini.');
                }
            } catch (e) {
                alert('Gagal menolak permintaan: ' + e.message);
            }
        }
    }
}
