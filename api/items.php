<?php
// api/items.php - CRUD for items
require_once __DIR__ . '/config.php';
$pdo = db();

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $stmt = $pdo->query("SELECT id, code, name, category, type, classification, movement, stock, min_stock AS minStock, status, description FROM items ORDER BY id ASC");
        $rows = $stmt->fetchAll();
        respond(['items' => $rows]);
        break;

    case 'POST':
        $data = json_input();
        $required = ['code','name','category','type','classification','movement','stock','minStock','status'];
        foreach ($required as $f) {
            if (!isset($data[$f])) respond(['error' => 'VALIDATION_ERROR', 'message' => "Missing field: $f"], 400);
        }
        $stmt = $pdo->prepare("INSERT INTO items (code,name,category,type,classification,movement,stock,min_stock,status,description) VALUES (?,?,?,?,?,?,?,?,?,?)");
        $stmt->execute([
            $data['code'], $data['name'], $data['category'], $data['type'],
            $data['classification'], $data['movement'], (int)$data['stock'], (int)$data['minStock'],
            $data['status'], isset($data['description']) ? $data['description'] : null
        ]);
        $id = (int)$pdo->lastInsertId();
        $row = $pdo->query("SELECT id, code, name, category, type, classification, movement, stock, min_stock AS minStock, status, description FROM items WHERE id=".$id)->fetch();
        
        // Create notifications
        try {
            // Notify building manager about new item
            $stmtN = $pdo->prepare("INSERT INTO notifications (type, message, target_role, item_id) VALUES (?,?,?,?)");
            $stmtN->execute(['item_added', 'Barang baru ditambahkan: ' . $row['name'] . ' (' . $row['code'] . ')', 'building_manager', $id]);
            
            // Low stock alert if applicable
            if ((int)$row['stock'] <= (int)$row['minStock']) {
                $stmtN2 = $pdo->prepare("INSERT INTO notifications (type, message, target_role, item_id) VALUES (?,?,?,?)");
                $stmtN2->execute(['low_stock', 'Stok rendah: ' . $row['name'] . ' (' . $row['stock'] . ' <= min ' . $row['minStock'] . ')', 'building_manager', $id]);
            }
        } catch (Exception $e) {
            // ignore notification errors
        }
        
        respond(['item' => $row], 201);
        break;

    case 'PUT':
        // Expect ?id= in query string
        if (!isset($_GET['id'])) respond(['error' => 'MISSING_ID'], 400);
        $id = (int)$_GET['id'];
        $data = json_input();
        
        // Check if item exists first
        $checkStmt = $pdo->prepare("SELECT id FROM items WHERE id=?");
        $checkStmt->execute([$id]);
        if (!$checkStmt->fetch()) {
            respond(['error' => 'ITEM_NOT_FOUND', 'message' => 'Barang tidak ditemukan'], 404);
        }
        
        try {
            $stmt = $pdo->prepare("UPDATE items SET code=?, name=?, category=?, type=?, classification=?, movement=?, stock=?, min_stock=?, status=?, description=? WHERE id=?");
            $result = $stmt->execute([
                $data['code'], $data['name'], $data['category'], $data['type'], $data['classification'], $data['movement'],
                (int)$data['stock'], (int)$data['minStock'], $data['status'], isset($data['description']) ? $data['description'] : null, $id
            ]);
            
            if (!$result) {
                respond(['error' => 'UPDATE_FAILED', 'message' => 'Gagal memperbarui barang'], 500);
            }
            
            $rowsAffected = $stmt->rowCount();
            if ($rowsAffected === 0) {
                respond(['error' => 'NO_ROWS_UPDATED', 'message' => 'Tidak ada perubahan pada data barang'], 200);
            }
            
        } catch (Exception $e) {
            error_log('Item update error: ' . $e->getMessage());
            respond(['error' => 'DATABASE_ERROR', 'message' => 'Terjadi kesalahan saat memperbarui barang'], 500);
        }
        
        $row = $pdo->query("SELECT id, code, name, category, type, classification, movement, stock, min_stock AS minStock, status, description FROM items WHERE id=".$id)->fetch();
        
        // Low stock alert on update if threshold crossed or still low
        try {
            if ((int)$row['stock'] <= (int)$row['minStock']) {
                $stmtN = $pdo->prepare("INSERT INTO notifications (type, message, target_role, item_id) VALUES (?,?,?,?)");
                $stmtN->execute(['low_stock', 'Stok rendah: ' . $row['name'] . ' (' . $row['stock'] . ' <= min ' . $row['minStock'] . ')', 'building_manager', $id]);
            }
        } catch (Exception $e) {
            // ignore notification errors
        }
        
        respond(['item' => $row]);
        break;

    case 'DELETE':
        if (!isset($_GET['id'])) respond(['error' => 'MISSING_ID'], 400);
        $id = (int)$_GET['id'];
        
        // Check if item exists first
        $checkStmt = $pdo->prepare("SELECT id, name, code FROM items WHERE id=?");
        $checkStmt->execute([$id]);
        $existingItem = $checkStmt->fetch();
        
        if (!$existingItem) {
            respond(['error' => 'ITEM_NOT_FOUND', 'message' => 'Barang tidak ditemukan'], 404);
        }
        
        try {
            $stmt = $pdo->prepare("DELETE FROM items WHERE id=?");
            $result = $stmt->execute([$id]);
            
            if (!$result) {
                respond(['error' => 'DELETE_FAILED', 'message' => 'Gagal menghapus barang'], 500);
            }
            
            $rowsAffected = $stmt->rowCount();
            if ($rowsAffected === 0) {
                respond(['error' => 'ITEM_NOT_FOUND', 'message' => 'Barang tidak ditemukan atau sudah dihapus'], 404);
            }
            
            respond(['deleted' => true, 'message' => 'Barang berhasil dihapus', 'item' => $existingItem]);
        } catch (Exception $e) {
            respond(['error' => 'DATABASE_ERROR', 'message' => 'Terjadi kesalahan saat menghapus barang'], 500);
        }
        break;

    default:
        respond(['error' => 'METHOD_NOT_ALLOWED'], 405);
}
