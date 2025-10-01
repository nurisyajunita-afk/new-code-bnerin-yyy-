<?php
// api/notifications.php - Notifications API
require_once __DIR__ . '/config.php';
$pdo = db();

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        // GET /notifications.php?targetRole=building_manager&onlyUnread=1
        $targetRole = isset($_GET['targetRole']) ? $_GET['targetRole'] : null;
        $onlyUnread = isset($_GET['onlyUnread']) ? (int)$_GET['onlyUnread'] : 0;
        $limit = isset($_GET['limit']) ? max(1, min(100, (int)$_GET['limit'])) : 50;

        $sql = "SELECT id, type, message, target_role AS targetRole, request_number AS requestNumber, item_id AS itemId, is_read AS isRead, created_at AS createdAt
                FROM notifications WHERE 1=1";
        $params = [];
        if ($targetRole) { $sql .= " AND (target_role = ? OR target_role IS NULL)"; $params[] = $targetRole; }
        if ($onlyUnread) { $sql .= " AND is_read = 0"; }
        $sql .= " ORDER BY id DESC LIMIT ".$limit;
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        // Unread count for badge
        $countSql = "SELECT COUNT(*) FROM notifications WHERE (target_role = ? OR target_role IS NULL) AND is_read = 0";
        $countStmt = $pdo->prepare($countSql);
        $countStmt->execute([$targetRole]);
        $unreadCount = (int)$countStmt->fetchColumn();

        respond(['notifications' => $rows, 'unreadCount' => $unreadCount]);
        break;

    case 'POST':
        // Create notification (optional/testing)
        $data = json_input();
        if (!isset($data['type'], $data['message'])) {
            respond(['error' => 'VALIDATION_ERROR', 'message' => 'type and message required'], 400);
        }
        $stmt = $pdo->prepare("INSERT INTO notifications (type, message, target_role, request_number, item_id) VALUES (?,?,?,?,?)");
        $stmt->execute([
            $data['type'], $data['message'], $data['targetRole'] ?? null, $data['requestNumber'] ?? null, $data['itemId'] ?? null
        ]);
        $id = (int)$pdo->lastInsertId();
        $row = $pdo->query("SELECT id, type, message, target_role AS targetRole, request_number AS requestNumber, item_id AS itemId, is_read AS isRead, created_at AS createdAt FROM notifications WHERE id=".$id)->fetch();
        respond(['notification' => $row], 201);
        break;

    case 'PUT':
        // Mark as read: PUT /notifications.php?id=123 OR mark all for role: PUT with targetRole
        $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
        $data = json_input();
        if ($id > 0) {
            $stmt = $pdo->prepare("UPDATE notifications SET is_read = 1 WHERE id = ?");
            $stmt->execute([$id]);
            respond(['updated' => true]);
        } elseif (!empty($data['targetRole'])) {
            $stmt = $pdo->prepare("UPDATE notifications SET is_read = 1 WHERE (target_role = ? OR target_role IS NULL)");
            $stmt->execute([$data['targetRole']]);
            respond(['updated' => true]);
        } else {
            respond(['error' => 'MISSING_PARAMS'], 400);
        }
        break;

    default:
        respond(['error' => 'METHOD_NOT_ALLOWED'], 405);
}
