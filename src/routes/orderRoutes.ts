import { Router } from 'express';
import {
    getOrdersByBranch,
    getOrderById,
    createOrder,
    updateOrderStatus,
    deleteOrder
} from '../controllers/orderController';
import { authenticateToken, authorizeRoles, authorizeBranch } from '../middleware/authMiddleware';

const router = Router();

// Get all orders for a branch (requires authentication)
router.get('/branch/:branchId', authenticateToken, authorizeBranch, getOrdersByBranch);

// Get single order by ID (requires authentication)
router.get('/:orderId', authenticateToken, getOrderById);

// Create new order (requires ADMIN, HQMANAGER, MANAGER, or CASHIER)
router.post('/', authenticateToken, authorizeRoles(['ADMIN', 'HQMANAGER', 'MANAGER', 'CASHIER']), createOrder);

// Update order status (requires ADMIN, HQMANAGER, CHEF, or MANAGER)
router.patch('/:orderId/status', authenticateToken, authorizeRoles(['ADMIN', 'HQMANAGER', 'CHEF', 'MANAGER']), updateOrderStatus);

// Delete order (requires ADMIN or HQMANAGER)
router.delete('/:orderId', authenticateToken, authorizeRoles(['ADMIN', 'HQMANAGER']), deleteOrder);

export default router;
