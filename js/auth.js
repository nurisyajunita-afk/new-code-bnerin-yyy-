// ========================================= 
// AUTHENTICATION & SESSION - auth.js
// ========================================= 

// Check for existing session on page load
function checkExistingSession() {
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
        currentUser = JSON.parse(storedUser);
        
        document.getElementById('loginScreen').classList.add('hidden');
        document.getElementById('mainApp').classList.remove('hidden');
        
        initializeUserInterface();
        updateDashboardStats();
        loadRecentActivities();
        updateNotificationBadge();
        
        return true;
    }
    return false;
}

// Save user session
function saveUserSession() {
    if (currentUser) {
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
    }
}

// Clear user session
function clearUserSession() {
    localStorage.removeItem('currentUser');
}

// Generate request number format: MR-DIVISI-###-MM-YYYY
function generateRequestNumber(division) {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    // Get division code
    const divisionCode = divisionCodes[division] || division.substring(0, 2).toUpperCase();

    // Create unique key for each division per month
    const counterKey = `${division}_${currentMonth}_${currentYear}`;

    // Initialize division counters if not exists
    if (!requestCounters.divisionCounters) {
        requestCounters.divisionCounters = {};
    }

    // Reset counter if new month/year or new division
    if (!requestCounters.divisionCounters[counterKey]) {
        requestCounters.divisionCounters[counterKey] = 1;
    }

    const seq = requestCounters.divisionCounters[counterKey];
    const seqStr = String(seq).padStart(3, '0');
    const monthStr = String(currentMonth).padStart(2, '0');
    const requestNumber = `MR-${divisionCode}-${seqStr}-${monthStr}-${currentYear}`;

    // Increment counter for this division/month
    requestCounters.divisionCounters[counterKey]++;
    saveDataToStorage();

    return requestNumber;
}
