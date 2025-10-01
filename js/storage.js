// ========================================= 
// DATA MANAGEMENT & STORAGE - storage.js
// ========================================= 

// Global in-memory state (kept for UI rendering)
let items = [];
let requests = [];
let transactions = [];

// Request counter for auto-numbering (MR-DIVISI-###-MM-YYYY format)
let requestCounters = {
    currentMonth: new Date().getMonth() + 1,
    currentYear: new Date().getFullYear(),
    divisionCounters: {} // Will store counters per division per month
};

// Division code mapping (tidak dipakai oleh format baru, disimpan untuk kompatibilitas)
const divisionCodes = {
    'IT': 'IT',
    'Security': 'SCR',
    'Engineering': 'ENG',
    'Housekeeping': 'HK',
    'HR': 'HR',
    'Finance': 'FIN',
    'Operations': 'OPS',
    'Marketing': 'MKT',
    'Back Office': 'BO'
};

// API base (relative to index.html)
const API_BASE = 'api';

// Initialize data from server
async function initializeServerData() {
    // Load counters from localStorage (client-side only)
    const storedCounters = localStorage.getItem('warehouseCounters');
    if (storedCounters) {
        requestCounters = JSON.parse(storedCounters);
    }

    // Fetch items and requests from server
    await Promise.all([
        fetchItemsFromServer(),
        fetchRequestsFromServer()
    ]);
}

// -------- API HELPERS -------- //
async function fetchNotificationsFromServer(targetRole, onlyUnread = true, limit = 50) {
    const params = new URLSearchParams();
    if (targetRole) params.set('targetRole', targetRole);
    if (onlyUnread) params.set('onlyUnread', '1');
    params.set('limit', String(limit));
    const res = await fetch(`${API_BASE}/notifications.php?${params.toString()}`, { headers: { 'Accept': 'application/json' } });
    if (!res.ok) throw new Error('Failed to fetch notifications');
    return res.json();
}

async function markAllNotificationsRead(targetRole) {
    const res = await fetch(`${API_BASE}/notifications.php`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetRole })
    });
    if (!res.ok) throw new Error('Failed to mark notifications as read');
    return res.json();
}

// -------- API HELPERS -------- //
async function fetchItemsFromServer() {
    try {
        console.log('Fetching items from server...');
        const res = await fetch(`${API_BASE}/items.php`, { headers: { 'Accept': 'application/json' } });
        
        if (!res.ok) {
            console.error('Failed to fetch items - HTTP status:', res.status);
            throw new Error(`Failed to fetch items: HTTP ${res.status}`);
        }
        
        const data = await res.json();
        console.log('Server response for items:', data);
        
        if (data.error) {
            console.error('Server returned error:', data.error, data.message);
            throw new Error(data.message || data.error);
        }
        
        items = Array.isArray(data.items) ? data.items : [];
        console.log('Successfully fetched', items.length, 'items from server');
    } catch (error) {
        console.error('Error in fetchItemsFromServer:', error);
        throw error;
    }
}

async function createItemOnServer(newItem) {
    const res = await fetch(`${API_BASE}/items.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItem)
    });
    if (!res.ok) throw new Error('Failed to create item');
    return res.json();
}

async function updateItemOnServer(id, item) {
    try {
        console.log(`Updating item ${id}:`, item);
        
        const res = await fetch(`${API_BASE}/items.php?id=${encodeURIComponent(id)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item)
        });
        
        const responseData = await res.json();
        
        if (!res.ok) {
            console.error('Server response error:', responseData);
            throw new Error(responseData.message || responseData.error || `HTTP ${res.status}`);
        }
        
        console.log('Item updated successfully:', responseData);
        return responseData;
        
    } catch (error) {
        console.error('Network error updating item:', error);
        throw error;
    }
}

async function deleteItemOnServer(id) {
    try {
        console.log(`[DEBUG] Deleting item ${id}`);
        console.log(`[DEBUG] API URL: ${API_BASE}/items.php?id=${encodeURIComponent(id)}`);
        
        const res = await fetch(`${API_BASE}/items.php?id=${encodeURIComponent(id)}`, { 
            method: 'DELETE',
            headers: { 'Accept': 'application/json' }
        });
        
        console.log(`[DEBUG] Delete response status: ${res.status} ${res.statusText}`);
        
        let responseData;
        try {
            responseData = await res.json();
            console.log(`[DEBUG] Delete response data:`, responseData);
        } catch (jsonError) {
            console.error('[DEBUG] Failed to parse JSON response:', jsonError);
            const textResponse = await res.text();
            console.error('[DEBUG] Raw delete response:', textResponse);
            throw new Error(`Invalid JSON response: ${textResponse.substring(0, 100)}`);
        }
        
        if (!res.ok) {
            console.error('[DEBUG] Delete server returned error:', res.status, responseData);
            throw new Error(responseData.message || responseData.error || `HTTP ${res.status}: ${JSON.stringify(responseData)}`);
        }
        
        console.log('[DEBUG] Item deleted successfully:', responseData);
        return responseData;
        
    } catch (error) {
        console.error('[DEBUG] Network error deleting item:', error);
        throw error;
    }
}

async function fetchRequestsFromServer() {
    const res = await fetch(`${API_BASE}/requests.php`, { headers: { 'Accept': 'application/json' } });
    if (!res.ok) throw new Error('Failed to fetch requests');
    const data = await res.json();
    // Map server fields to UI model
    requests = (Array.isArray(data.requests) ? data.requests : []).map(r => ({
        id: r.requestNumber,
        date: r.date,
        requester: r.requester,
        division: r.division,
        item: r.item,
        quantity: r.quantity,
        reason: r.reason,
        status: r.status
    }));
}

async function createRequestOnServer(newRequest) {
    const payload = {
        requestNumber: newRequest.id,
        date: newRequest.date,
        requester: newRequest.requester,
        division: newRequest.division,
        item: newRequest.item,
        quantity: newRequest.quantity,
        reason: newRequest.reason || null,
        status: newRequest.status
    };
    const res = await fetch(`${API_BASE}/requests.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to create request');
    return res.json();
}

async function updateRequestStatusOnServer(requestNumber, status) {
    try {
        console.log(`[DEBUG] Updating request ${requestNumber} to status: ${status}`);
        console.log(`[DEBUG] API URL: ${API_BASE}/requests.php?requestNumber=${encodeURIComponent(requestNumber)}`);
        
        const requestBody = { status };
        console.log(`[DEBUG] Request body:`, requestBody);
        
        const res = await fetch(`${API_BASE}/requests.php?requestNumber=${encodeURIComponent(requestNumber)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(requestBody)
        });
        
        console.log(`[DEBUG] Response status: ${res.status} ${res.statusText}`);
        
        let responseData;
        try {
            responseData = await res.json();
            console.log(`[DEBUG] Response data:`, responseData);
        } catch (jsonError) {
            console.error('[DEBUG] Failed to parse JSON response:', jsonError);
            const textResponse = await res.text();
            console.error('[DEBUG] Raw response:', textResponse);
            throw new Error(`Invalid JSON response: ${textResponse.substring(0, 100)}`);
        }
        
        if (!res.ok) {
            console.error('[DEBUG] Server returned error:', res.status, responseData);
            throw new Error(responseData.message || responseData.error || `HTTP ${res.status}: ${JSON.stringify(responseData)}`);
        }
        
        console.log('[DEBUG] Request status updated successfully:', responseData);
        return responseData;
        
    } catch (error) {
        console.error('[DEBUG] Network error updating request status:', error);
        throw error;
    }
}

// Minimal local persistence for counters and activities only
function saveClientOnlyState() {
    localStorage.setItem('warehouseCounters', JSON.stringify(requestCounters));
    // Activities are saved in realtime.js
}

// Backward-compat no-ops (to avoid breaking existing calls)
function saveDataToStorage() {
    // Do nothing (server is source of truth); keep counters saved locally
    saveClientOnlyState();
}

function loadDataFromStorage() {
    // Do nothing; server fetch functions populate items/requests
    const storedCounters = localStorage.getItem('warehouseCounters');
    if (storedCounters) requestCounters = JSON.parse(storedCounters);
}

// Debug function to test API endpoints - add to browser console
function testAPIEndpoints() {
    console.log('[TEST] Starting API endpoint tests...');
    
    // Test 1: Fetch items
    fetch('api/items.php')
        .then(res => res.json())
        .then(data => {
            console.log('[TEST] Items fetch result:', data);
            if (data.items && data.items.length > 0) {
                const testItemId = data.items[0].id;
                console.log('[TEST] Will test deletion with item ID:', testItemId);
                
                // Test 2: Delete item
                fetch(`api/items.php?id=${testItemId}`, { method: 'DELETE' })
                    .then(res => res.json())
                    .then(deleteResult => {
                        console.log('[TEST] Delete result:', deleteResult);
                    })
                    .catch(err => console.error('[TEST] Delete error:', err));
            }
        })
        .catch(err => console.error('[TEST] Items fetch error:', err));
    
    // Test 3: Fetch requests
    fetch('api/requests.php')
        .then(res => res.json())
        .then(data => {
            console.log('[TEST] Requests fetch result:', data);
            if (data.requests && data.requests.length > 0) {
                const testRequest = data.requests[0];
                console.log('[TEST] Will test approval with request:', testRequest.requestNumber);
                
                // Test 4: Update request status
                fetch(`api/requests.php?requestNumber=${encodeURIComponent(testRequest.requestNumber)}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: 'Menunggu Manager' })
                })
                    .then(res => res.json())
                    .then(updateResult => {
                        console.log('[TEST] Update result:', updateResult);
                    })
                    .catch(err => console.error('[TEST] Update error:', err));
            }
        })
        .catch(err => console.error('[TEST] Requests fetch error:', err));
}
