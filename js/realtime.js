// ========================================= 
// REAL-TIME SYNC & NOTIFICATIONS - realtime.js
// ========================================= 

// Real-time activity tracking system
let activityLog = [];
let lastActivityCheck = Date.now();
let lastDataUpdate = 0;
let syncChannel = null;

// Clear all activities (reset function)
function clearAllActivities() {
    activityLog = [];
    localStorage.removeItem('warehouseActivities');
    console.log('All activities cleared');

    // Refresh UI agar langsung kosong
    if (typeof loadRecentActivities === 'function') {
        loadRecentActivities();
    }
    
    // Also clear notification badge
    if (typeof updateNotificationBadge === 'function') {
        updateNotificationBadge();
    }
}

// Clear activities on system startup/initialization
function initializeActivitySystem() {
    console.log('Initializing activity system...');
    
    // Clear all activities on startup as requested
    clearAllActivities();
    
    console.log('Activity system initialized - all activities cleared');
}

// Initialize sync systems
function initializeSyncSystems() {
    // Initialize BroadcastChannel if supported
    if (typeof BroadcastChannel !== 'undefined') {
        try {
            syncChannel = new BroadcastChannel('warehouse_updates');
            syncChannel.addEventListener('message', handleBroadcastMessage);
            console.log('BroadcastChannel initialized for real-time sync');
        } catch (e) {
            console.log('BroadcastChannel not supported, using localStorage events only');
        }
    }
    
    // Set up periodic polling as backup
    setInterval(pollForUpdates, 2000); // Check every 2 seconds

    // Clean old activities setiap 1 jam
    setInterval(cleanupOldActivities, 60 * 60 * 1000);

    console.log('Real-time sync systems initialized');
}

// Handle broadcast channel messages
function handleBroadcastMessage(event) {
    const data = event.data;
    if (!data) return;

    if (data.type === 'data_updated' && data.user !== (currentUser ? currentUser.displayName : 'Unknown')) {
        console.log('Received broadcast update from:', data.user);
        forceDataReload();
    }

    if (data.type === 'activity_added') {
        // Tambahkan activity baru ke log
        activityLog.unshift(data.activity);
        localStorage.setItem('warehouseActivities', JSON.stringify(activityLog));
        if (typeof loadRecentActivities === 'function') loadRecentActivities();
    }
}

// Poll for updates (server-based)
async function pollForUpdates() {
    // Also poll server notifications
    await pollServerNotifications();
    try {
        const prevItemsLen = items.length;
        const prevReqLen = requests.length;
        await Promise.all([
            fetchItemsFromServer(),
            fetchRequestsFromServer()
        ]);
        if (items.length !== prevItemsLen || requests.length !== prevReqLen) {
            forceDataReload();
        }
    } catch (e) {
        // silently ignore polling errors
    }
}

// Force reload of all data and refresh UI
function forceDataReload() {
    console.log('Forcing data reload...');
    
    // Store current data lengths for comparison
    const oldItemsLength = items.length;
    const oldRequestsLength = requests.length;
    const oldTransactionsLength = transactions.length;
    
    // Reload data from localStorage
    loadDataFromStorage();
    loadActivitiesFromStorage();
    
    // Check what changed and refresh accordingly
    let hasChanges = false;
    if (items.length !== oldItemsLength || 
        requests.length !== oldRequestsLength || 
        transactions.length !== oldTransactionsLength) {
        hasChanges = true;
    }
    
    if (hasChanges) {
        console.log('Data changes detected, refreshing UI...');
        refreshCurrentSection();
        updateNotificationBadge();
        updateDashboardStats();
        
        // Show notification about updates
        showUpdateNotification();
    }
}

// Poll notifications from server and show toasts
async function pollServerNotifications() {
    if (!currentUser) return;
    try {
        const lastSeenKey = `lastNotificationId_${currentUser.username}`;
        const lastSeen = parseInt(localStorage.getItem(lastSeenKey) || '0');
        const data = await fetchNotificationsFromServer(currentUser.username, true, 20);
        const list = Array.isArray(data.notifications) ? data.notifications : [];
        // Show newest first but only those with id > lastSeen
        let maxId = lastSeen;
        list.filter(n => n.id > lastSeen).reverse().forEach(n => {
            showServerNotification(n);
            if (n.id > maxId) maxId = n.id;
        });
        if (maxId > lastSeen) {
            localStorage.setItem(lastSeenKey, String(maxId));
            // Mark all as read on server after showing
            try { await markAllNotificationsRead(currentUser.username); } catch (e) {}
        }
    } catch (e) {
        // ignore
    }
}

// Show notification about data updates
function showUpdateNotification() {
    const notification = document.createElement('div');
    notification.className = 'fixed top-4 left-4 bg-green-600 text-white p-4 rounded-lg shadow-lg z-50 max-w-sm transform translate-x-full transition-transform duration-300';
    notification.innerHTML = `
        <div class="flex items-center space-x-3">
            <div class="bg-white bg-opacity-20 p-1 rounded-full">🔄</div>
            <div class="flex-1">
                <p class="font-semibold text-sm">Data Terbaru!</p>
                <p class="text-xs opacity-90">Sistem telah diperbarui dengan data terbaru</p>
            </div>
            <button onclick="this.parentElement.parentElement.remove()" class="text-white opacity-75 hover:opacity-100">✕</button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // Slide in animation
    setTimeout(() => {
        notification.classList.remove('translate-x-full');
    }, 100);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.classList.add('translate-x-full');
            setTimeout(() => {
                if (notification.parentElement) notification.remove();
            }, 300);
        }
    }, 3000);
}

// Refresh the current section
function refreshCurrentSection() {
    const currentSection = document.querySelector('.section:not(.hidden)');
    if (currentSection) {
        const sectionId = currentSection.id;
        console.log('Refreshing section:', sectionId);
        
        switch(sectionId) {
            case 'inventory':
                if (typeof loadItems === 'function') loadItems();
                break;
            case 'requests':
                if (typeof loadRequests === 'function') loadRequests();
                if (typeof populateRequestItems === 'function') populateRequestItems();
                break;
            case 'transactions':
                if (typeof loadTransactions === 'function') loadTransactions();
                if (typeof populateTransactionItems === 'function') populateTransactionItems();
                break;
            case 'dashboard':
                if (typeof updateDashboardStats === 'function') updateDashboardStats();
                if (typeof loadRecentActivities === 'function') loadRecentActivities();
                break;
        }
    }
}

// Add activity to log with enhanced tracking
function addActivity(type, message, user = null, reference = null) {
    const activity = {
        id: Date.now() + '_' + Math.random().toString(36).substr(2, 9), // Unique ID
        type: type,
        message: message,
        user: user || (currentUser ? currentUser.displayName : 'System'),
        timestamp: new Date().toISOString(),
        reference: reference,
        isNew: true
    };
    
    const validTypes = [
        'item_added', 'item_updated', 'item_deleted',
        'transaction_in', 'transaction_out',
        'request_created', 'request_approved', 'request_rejected',
        'request_updated'
    ];
    
    if (validTypes.includes(type)) {
        activityLog.unshift(activity);
        
        if (activityLog.length > 100) {
            activityLog = activityLog.slice(0, 100);
        }
        
        localStorage.setItem('warehouseActivities', JSON.stringify(activityLog));
        showActivityNotification(activity);

        // Broadcast ke tab lain
        if (syncChannel) {
            syncChannel.postMessage({ type: 'activity_added', activity });
        }
        
        console.log(`Activity added: ${type} - ${message}`);
    } else {
        console.warn(`Invalid activity type: ${type}`);
    }
}

// Load activities from localStorage
function loadActivitiesFromStorage() {
    const stored = localStorage.getItem('warehouseActivities');
    if (stored) {
        activityLog = JSON.parse(stored);
    }
}

// Remove activities related to specific item/request/transaction
function removeActivitiesByReference(referenceType, referenceValue) {
    const initialCount = activityLog.length;
    
    activityLog = activityLog.filter(activity => {
        const message = activity.message.toLowerCase();
        const value = referenceValue.toLowerCase();
        
        switch(referenceType) {
            case 'item_code':
                return !message.includes(`(${value})`) && !message.includes(value);
            case 'item_name':
                return !message.includes(value);
            case 'request_id':
                return !message.includes(value);
            default:
                return true;
        }
    });
    
    const removedCount = initialCount - activityLog.length;
    if (removedCount > 0) {
        localStorage.setItem('warehouseActivities', JSON.stringify(activityLog));
        console.log(`Removed ${removedCount} related activities`);
        if (typeof loadRecentActivities === 'function') loadRecentActivities();
    }
    
    return removedCount;
}

// Show real-time notification
function showActivityNotification(activity) {
    if (activity.user === currentUser.displayName) return;
    
    const notification = document.createElement('div');
    notification.className = 'fixed top-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg z-50 max-w-sm transform translate-x-full transition-transform duration-300';
    notification.innerHTML = `
        <div class="flex items-start space-x-3">
            <div class="bg-white bg-opacity-20 p-1 rounded-full">${getActivityIcon(activity.type)}</div>
            <div class="flex-1">
                <p class="font-semibold text-sm">Aktivitas Baru!</p>
                <p class="text-xs opacity-90">${activity.message}</p>
                <p class="text-xs opacity-75 mt-1">oleh ${activity.user}</p>
            </div>
            <button onclick="this.parentElement.parentElement.remove()" class="text-white opacity-75 hover:opacity-100">✕</button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => notification.classList.remove('translate-x-full'), 100);
    setTimeout(() => {
        if (notification.parentElement) {
            notification.classList.add('translate-x-full');
            setTimeout(() => notification.remove(), 300);
        }
    }, 5000);
    
    playNotificationSound();
}

// Show server notification toast
function showServerNotification(n) {
    const activity = {
        type: n.type,
        message: n.message,
        user: 'Sistem',
        timestamp: n.createdAt
    };
    showActivityNotification(activity);
}

// Get icon for activity type
function getActivityIcon(type) {
    switch(type) {
        case 'item_added': return '📦';
        case 'item_updated': return '✏️';
        case 'item_deleted': return '🗑️';
        case 'transaction_in': return '📥';
        case 'transaction_out': return '📤';
        case 'request_created': return '📋';
        case 'request_approved': return '✅';
        case 'request_rejected': return '❌';
        default: return '🔔';
    }
}

// Play notification sound
function playNotificationSound() {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);
    } catch (e) {
        // Fallback: no sound
    }
}

// Check for new activities and data changes periodically (Legacy function)
function checkForNewActivities() {
    const newActivities = activityLog.filter(activity => {
        const activityTime = new Date(activity.timestamp).getTime();
        return activityTime > lastActivityCheck && activity.user !== (currentUser ? currentUser.displayName : 'Unknown');
    });
    
    newActivities.forEach(activity => showActivityNotification(activity));
    lastActivityCheck = Date.now();
    
    if (typeof loadRecentActivities === 'function') {
        loadRecentActivities();
    }
}

// Enhanced recent activities loader - CLEARED ON STARTUP
function loadRecentActivities() {
    const container = document.getElementById('recentActivities');
    if (!container) return;
    
    // Get only recent logged activities (last 7 days)
    const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    const recentActivities = activityLog.filter(activity => {
        const activityTime = new Date(activity.timestamp).getTime();
        return activityTime > sevenDaysAgo;
    }).slice(0, 8);
    
    container.innerHTML = '';
    
    if (recentActivities.length === 0) {
        container.innerHTML = `
            <div class="flex items-center justify-center p-8 text-gray-500">
                <div class="text-center">
                    <div class="mb-2 text-2xl">📋</div>
                    <p class="text-sm">Belum ada aktivitas</p>
                    <p class="text-xs mt-1">Aktivitas akan muncul ketika ada transaksi masuk/keluar atau permintaan barang</p>
                </div>
            </div>
        `;
        return;
    }
    
    recentActivities.forEach(activity => {
        const activityDiv = document.createElement('div');
        activityDiv.className = 'flex items-center space-x-4 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors';
        
        const iconClass = activity.type.includes('in') || activity.type === 'item_added' || activity.type.includes('approved') ? 
            'bg-green-100 text-green-600' : 
            activity.type.includes('out') || activity.type.includes('rejected') || activity.type.includes('deleted') ? 'bg-red-100 text-red-600' :
            'bg-blue-100 text-blue-600';
        
        const timeDisplay = new Date(activity.timestamp).toLocaleString('id-ID', {
            day: '2-digit',
            month: '2-digit', 
            hour: '2-digit',
            minute: '2-digit'
        });
        
        activityDiv.innerHTML = `
            <div class="${iconClass} p-2 rounded-full flex-shrink-0">
                <span class="text-sm">${getActivityIcon(activity.type)}</span>
            </div>
            <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-gray-900 truncate">${activity.message}</p>
                <p class="text-xs text-gray-500">${timeDisplay} • oleh ${activity.user}</p>
            </div>
        `;
        
        container.appendChild(activityDiv);
    });
}

// Clean up old activities automatically (older than 30 days)
function cleanupOldActivities() {
    const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
    const initialCount = activityLog.length;
    
    activityLog = activityLog.filter(activity => {
        const activityDate = new Date(activity.timestamp).getTime();
        return activityDate > thirtyDaysAgo;
    });
    
    const removedCount = initialCount - activityLog.length;
    if (removedCount > 0) {
        localStorage.setItem('warehouseActivities', JSON.stringify(activityLog));
        console.log(`Cleaned up ${removedCount} old activities`);
    }
}
