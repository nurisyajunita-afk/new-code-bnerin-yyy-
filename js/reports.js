// ========================================= 
// REPORTS & ANALYTICS - reports.js
// ========================================= 

// Report functions
function setupReportsSection() {
    const databaseActions = document.getElementById('databaseActions');
    
    // Always show database actions for all users
    databaseActions.classList.remove('hidden');
}

function generateMonthlyReport() {
    const month = document.getElementById('reportMonth').value;
    const year = document.getElementById('reportYear').value;
    
    const monthNames = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
                      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    
    const reportContent = document.getElementById('reportContent');
    const reportResults = document.getElementById('reportResults');
    
    // Filter transactions for the selected month/year
    const monthlyTransactions = transactions.filter(transaction => {
        const transactionDate = new Date(transaction.date);
        return transactionDate.getMonth() + 1 == month && transactionDate.getFullYear() == year;
    });
    
    const incomingTransactions = monthlyTransactions.filter(t => t.type === 'masuk');
    const outgoingTransactions = monthlyTransactions.filter(t => t.type === 'keluar');
    
    // Calculate totals
    const totalIncoming = incomingTransactions.reduce((sum, t) => sum + t.quantity, 0);
    const totalOutgoing = outgoingTransactions.reduce((sum, t) => sum + t.quantity, 0);
    
    // Find most requested items
    const itemCounts = {};
    outgoingTransactions.forEach(t => {
        itemCounts[t.code] = (itemCounts[t.code] || 0) + t.quantity;
    });
    
    const topItems = Object.entries(itemCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5)
        .map(([code, count]) => {
            const item = items.find(i => i.code === code);
            return { name: item ? item.name : code, count };
        });
    
    let html = `
        <div class="space-y-6">
            <div class="text-center">
                <h4 class="text-xl font-bold text-gray-800">Laporan Bulanan</h4>
                <p class="text-gray-600">${monthNames[month]} ${year}</p>
            </div>
            
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="bg-blue-50 p-4 rounded-lg text-center">
                    <p class="text-2xl font-bold text-blue-600">${monthlyTransactions.length}</p>
                    <p class="text-sm text-blue-800">Total Transaksi</p>
                </div>
                <div class="bg-green-50 p-4 rounded-lg text-center">
                    <p class="text-2xl font-bold text-green-600">${totalIncoming}</p>
                    <p class="text-sm text-green-800">Barang Masuk</p>
                </div>
                <div class="bg-red-50 p-4 rounded-lg text-center">
                    <p class="text-2xl font-bold text-red-600">${totalOutgoing}</p>
                    <p class="text-sm text-red-800">Barang Keluar</p>
                </div>
            </div>
            
            <div>
                <h5 class="font-semibold text-gray-800 mb-3">Barang Terlaris Bulan Ini</h5>
                <div class="space-y-2">
    `;
    
    if (topItems.length === 0) {
        html += '<p class="text-gray-500">Tidak ada data barang keluar bulan ini.</p>';
    } else {
        topItems.forEach((item, index) => {
            html += `
                <div class="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span class="font-medium">${index + 1}. ${item.name}</span>
                    <span class="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm">${item.count} unit</span>
                </div>
            `;
        });
    }
    
    html += `
                </div>
            </div>
            
            <div>
                <h5 class="font-semibold text-gray-800 mb-3">Barang Keluar per Tanggal</h5>
                <div class="overflow-x-auto">
                    <table class="w-full table-auto border-collapse border border-gray-300">
                        <thead>
                            <tr class="bg-gray-100">
                                <th class="border border-gray-300 px-4 py-2 text-left">Tanggal</th>
                                <th class="border border-gray-300 px-4 py-2 text-left">Barang (Kode)</th>
                                <th class="border border-gray-300 px-4 py-2 text-left">Divisi</th>
                                <th class="border border-gray-300 px-4 py-2 text-left">Jumlah</th>
                            </tr>
                        </thead>
                        <tbody>
    `;
    
    // Urutkan berdasarkan tanggal
    outgoingTransactions.sort((a,b) => new Date(a.date) - new Date(b.date));
    outgoingTransactions.forEach(t => {
        const item = items.find(i => i.code === t.code);
        const itemName = item ? item.name : t.code;
        html += `
            <tr>
                <td class="border border-gray-300 px-4 py-2">${new Date(t.date).toLocaleDateString('id-ID')}</td>
                <td class="border border-gray-300 px-4 py-2">${itemName} (${t.code})</td>
                <td class="border border-gray-300 px-4 py-2">${t.division || '-'}</td>
                <td class="border border-gray-300 px-4 py-2">${t.quantity}</td>
            </tr>
        `;
    });
    
    html += `
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
    
    reportContent.innerHTML = html;
    reportResults.classList.remove('hidden');
}

async function generatePDFReport() {
    const { jsPDF } = window.jspdf || {};
    if (!jsPDF) {
        alert('jsPDF belum dimuat. Pastikan koneksi internet aktif.');
        return;
    }
    const month = parseInt(document.getElementById('reportMonth').value, 10);
    const year = parseInt(document.getElementById('reportYear').value, 10);

    const monthNames = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

    const monthlyOutgoing = transactions.filter(t => {
        const d = new Date(t.date);
        return t.type === 'keluar' && (d.getMonth() + 1) === month && d.getFullYear() === year;
    }).sort((a,b) => new Date(a.date) - new Date(b.date));

    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 40;
    let y = margin;

    doc.setFontSize(14);
    doc.text('Laporan Barang Keluar', margin, y); y += 18;
    doc.setFontSize(11);
    doc.text(`${monthNames[month]} ${year}`, margin, y); y += 16;
    doc.text(`Total Transaksi: ${monthlyOutgoing.length}`, margin, y); y += 20;

    // Header table
    doc.setFontSize(10);
    doc.text('Tanggal', margin, y);
    doc.text('Barang (Kode)', margin + 120, y);
    doc.text('Divisi', margin + 320, y);
    doc.text('Qty', margin + 420, y);
    y += 10;
    doc.line(margin, y, margin + 500, y); y += 14;

    monthlyOutgoing.forEach((t) => {
        const item = items.find(i => i.code === t.code);
        const itemName = item ? item.name : t.code;
        const lineHeight = 14;
        doc.text(new Date(t.date).toLocaleDateString('id-ID'), margin, y);
        doc.text(`${itemName} (${t.code})`.substring(0, 40), margin + 120, y);
        doc.text((t.division || '-').toString().substring(0, 18), margin + 320, y);
        doc.text(String(t.quantity), margin + 420, y);
        y += lineHeight;
        if (y > 780) { doc.addPage(); y = margin; }
    });

    doc.save(`laporan-barang-keluar-${year}-${String(month).padStart(2,'0')}.pdf`);
}

function backupDatabase() {
    const data = {
        items: items,
        requests: requests,
        transactions: transactions,
        timestamp: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], {type: 'application/json'});
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `warehouse_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    alert('Database berhasil di-backup dan diunduh!');
}

function importDatabase() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = function(event) {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const data = JSON.parse(e.target.result);
                    
                    if (data.items && data.requests && data.transactions) {
                        items = data.items;
                        requests = data.requests;
                        transactions = data.transactions;
                        
                        // Refresh all displays
                        updateDashboardStats();
                        loadItems();
                        loadRequests();
                        loadTransactions();
                        updateNotificationBadge();
                        
                        alert('Database berhasil diimport!');
                    } else {
                        alert('Format file tidak valid!');
                    }
                } catch (error) {
                    alert('Error membaca file: ' + error.message);
                }
            };
            reader.readAsText(file);
        }
    };
    
    input.click();
}

function resetDatabase() {
    if (confirm('Apakah Anda yakin ingin mereset semua data? Tindakan ini tidak dapat dibatalkan!')) {
        if (confirm('Konfirmasi sekali lagi: Semua data akan hilang!')) {
            items = [];
            requests = [];
            transactions = [];
            
            // Refresh all displays
            updateDashboardStats();
            loadItems();
            loadRequests();
            loadTransactions();
            updateNotificationBadge();
            
            alert('Database berhasil direset!');
        }
    }
}