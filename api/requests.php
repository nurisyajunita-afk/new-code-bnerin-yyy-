<?php
// api/requests.php - CRUD for requests
require_once __DIR__ . '/config.php';
$pdo = db();

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $stmt = $pdo->query("SELECT id, request_number AS requestNumber, date, requester, division, item, quantity, reason, status FROM requests ORDER BY id DESC");
        $rows = $stmt->fetchAll();
        respond(['requests' => $rows]);
        break;

    case 'POST':
        $data = json_input();
        $required = ['requestNumber','date','requester','division','item','quantity','status'];
        foreach ($required as $f) {
            if (!isset($data[$f])) respond(['error' => 'VALIDATION_ERROR', 'message' => "Missing field: $f"], 400);
        }
        $stmt = $pdo->prepare("INSERT INTO requests (request_number,date,requester,division,item,quantity,reason,status) VALUES (?,?,?,?,?,?,?,?)");
        $stmt->execute([
            $data['requestNumber'], $data['date'], $data['requester'], $data['division'],
            $data['item'], (int)$data['quantity'], isset($data['reason']) ? $data['reason'] : null, $data['status']
        ]);
        $id = (int)$pdo->lastInsertId();
        $row = $pdo->query("SELECT id, request_number AS requestNumber, date, requester, division, item, quantity, reason, status FROM requests WHERE id=".$id)->fetch();
        
        // Notify warehouse staff for new request (waiting staff)
        try {
            $stmtN = $pdo->prepare("INSERT INTO notifications (type, message, target_role, request_number) VALUES (?,?,?,?)");
            $stmtN->execute(['request_created', 'Permintaan baru: ' . $row['item'] . ' (' . (int)$row['quantity'] . ' unit) dari ' . $row['division'] . ' - ' . $row['requester'], 'ga_warehouse', $row['requestNumber']]);
        } catch (Exception $e) {
            // ignore notification errors
        }
        
        respond(['request' => $row], 201);
        break;

    case 'PUT':
        // Expect ?requestNumber= in query string
        if (!isset($_GET['requestNumber'])) respond(['error' => 'MISSING_REQUEST_NUMBER'], 400);
        $requestNumber = $_GET['requestNumber'];
        $data = json_input();
        if (!isset($data['status'])) respond(['error' => 'MISSING_STATUS'], 400);
        
        // Validate status
        $validStatuses = ['Menunggu Staff', 'Menunggu Manager', 'Disetujui', 'Ditolak'];
        if (!in_array($data['status'], $validStatuses)) {
            respond(['error' => 'INVALID_STATUS', 'message' => 'Status tidak valid'], 400);
        }
        
        // Check if request exists
        $checkStmt = $pdo->prepare("SELECT id, status FROM requests WHERE request_number=?");
        $checkStmt->execute([$requestNumber]);
        $existingRequest = $checkStmt->fetch();
        
        if (!$existingRequest) {
            respond(['error' => 'REQUEST_NOT_FOUND', 'message' => 'Permintaan tidak ditemukan'], 404);
        }
        
        // Update status with proper error handling
        try {
            // Try with updated_at first, fallback without it if column doesn't exist
            try {
                $stmt = $pdo->prepare("UPDATE requests SET status=?, updated_at=CURRENT_TIMESTAMP WHERE request_number=?");
                $result = $stmt->execute([$data['status'], $requestNumber]);
            } catch (Exception $e) {
                // If updated_at column doesn't exist, update without it
                error_log('updated_at column not found, updating without it: ' . $e->getMessage());
                $stmt = $pdo->prepare("UPDATE requests SET status=? WHERE request_number=?");
                $result = $stmt->execute([$data['status'], $requestNumber]);
            }
            
            if (!$result) {
                respond(['error' => 'UPDATE_FAILED', 'message' => 'Gagal memperbarui status permintaan'], 500);
            }
            
            $rowsAffected = $stmt->rowCount();
            if ($rowsAffected === 0) {
                respond(['error' => 'NO_ROWS_AFFECTED', 'message' => 'Tidak ada perubahan data atau permintaan tidak ditemukan'], 404);
            }
        } catch (Exception $e) {
            error_log('Request update error: ' . $e->getMessage());
            respond(['error' => 'DATABASE_ERROR', 'message' => 'Terjadi kesalahan database saat memperbarui permintaan'], 500);
        }
        
        // Get updated row
        $rowStmt = $pdo->prepare("SELECT id, request_number AS requestNumber, date, requester, division, item, quantity, reason, status FROM requests WHERE request_number=?");
        $rowStmt->execute([$requestNumber]);
        $row = $rowStmt->fetch();
        
        if (!$row) {
            respond(['error' => 'FETCH_FAILED', 'message' => 'Gagal mengambil data permintaan yang diperbarui'], 500);
        }
        
        // Emit notifications based on new status
        try {
            if ($data['status'] === 'Menunggu Manager') {
                // Staff approved, notify manager
                $stmtN = $pdo->prepare("INSERT INTO notifications (type, message, target_role, request_number) VALUES (?,?,?,?)");
                $stmtN->execute(['request_pending_approval', 'Permintaan ' . $requestNumber . ' menunggu persetujuan manager', 'building_manager', $requestNumber]);
            } elseif ($data['status'] === 'Disetujui') {
                // Manager approved, notify warehouse
                $stmtN = $pdo->prepare("INSERT INTO notifications (type, message, target_role, request_number) VALUES (?,?,?,?)");
                $stmtN->execute(['request_approved', 'Permintaan ' . $requestNumber . ' disetujui - siap dikeluarkan', 'ga_warehouse', $requestNumber]);
            } elseif ($data['status'] === 'Ditolak') {
                // Rejected, notify warehouse
                $stmtN = $pdo->prepare("INSERT INTO notifications (type, message, target_role, request_number) VALUES (?,?,?,?)");
                $stmtN->execute(['request_rejected', 'Permintaan ' . $requestNumber . ' ditolak', 'ga_warehouse', $requestNumber]);
            }
        } catch (Exception $e) {
            // ignore notification errors
        }
        
        respond(['request' => $row]);
        break;

    default:
        respond(['error' => 'METHOD_NOT_ALLOWED'], 405);
}
