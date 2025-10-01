// =========================================
// SYSTEM INITIALIZATION - init.js
// =========================================

// Global initialization function
function initializeWarehouseSystem() {
    console.log('Starting warehouse management system initialization...');
    
    // Step 1: Initialize activity system (clears all activities)
    if (typeof initializeActivitySystem === 'function') {
        initializeActivitySystem();
    } else {
        console.warn('initializeActivitySystem function not found');
    }
    
    // Step 2: Initialize server data
    return initializeServerData()
        .then(() => {
            console.log('Server data loaded successfully');
            
            // Step 3: Initialize real-time sync systems
            if (typeof initializeSyncSystems === 'function') {
                initializeSyncSystems();
            }
            
            console.log('Warehouse system initialization complete');
            return true;
        })
        .catch(error => {
            console.error('Failed to initialize warehouse system:', error);
            throw error;
        });
}

// Function to refresh all activities after system changes
function refreshSystemActivities() {
    console.log('Refreshing system activities...');
    
    // Clear and reload activities
    if (typeof loadRecentActivities === 'function') {
        loadRecentActivities();
    }
    
    // Update dashboard stats
    if (typeof updateDashboardStats === 'function') {
        updateDashboardStats();
    }
    
    // Update notification badge
    if (typeof updateNotificationBadge === 'function') {
        updateNotificationBadge();
    }
    
    console.log('System activities refreshed');
}

// Function to ensure proper cleanup when items/requests are modified
function handleDataModification(type, action, details) {
    console.log(`Handling ${type} ${action}:`, details);
    
    try {
        // Always refresh activities after any data modification
        setTimeout(() => {
            refreshSystemActivities();
        }, 100);
        
        // Broadcast changes to other tabs if available
        if (typeof syncChannel !== 'undefined' && syncChannel) {
            syncChannel.postMessage({
                type: 'data_updated',
                action: action,
                dataType: type,
                details: details,
                user: currentUser ? currentUser.displayName : 'System',
                timestamp: new Date().toISOString()
            });
        }
        
    } catch (error) {
        console.error('Error handling data modification:', error);
    }
}