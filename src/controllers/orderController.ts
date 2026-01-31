import { Request, Response } from 'express';
import prisma from '../utils/prisma';

// Get all orders for a branch
export const getOrdersByBranch = async (req: Request, res: Response): Promise<void> => {
    try {
        const { branchId } = req.params;
        const user = req.user as { id: number; role: string; branchId?: number };

        // Verify user has access to this branch
        if (!['ADMIN', 'HQMANAGER'].includes(user.role) && user.branchId !== Number(branchId)) {
            res.status(403).json({ message: 'Forbidden: you can only access your own branch orders' });
            return;
        }

        const orders = await prisma.order.findMany({
            where: { branchId: Number(branchId) },
            include: {
                branch: {
                    select: {
                        id: true,
                        name: true,
                        location: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        res.json({
            orders,
            branchId: Number(branchId),
            count: orders.length
        });
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ message: 'Error fetching orders' });
    }
};

// Get single order by ID
export const getOrderById = async (req: Request, res: Response): Promise<void> => {
    try {
        const { orderId } = req.params;

        const order = await prisma.order.findUnique({
            where: { id: Number(orderId) },
            include: {
                branch: {
                    select: {
                        id: true,
                        name: true,
                        location: true
                    }
                }
            }
        });

        if (!order) {
            res.status(404).json({ message: 'Order not found' });
            return;
        }

        res.json(order);
    } catch (error) {
        console.error('Error fetching order:', error);
        res.status(500).json({ message: 'Error fetching order' });
    }
};

// Create new order (requires ADMIN, HQMANAGER, or CASHIER)
export const createOrder = async (req: Request, res: Response): Promise<void> => {
    try {
        const { orderNumber, totalPrice, branchId } = req.body;
        const user = req.user as { id: number; role: string; branchId?: number };

        // Validate input
        if (!orderNumber || !totalPrice || !branchId) {
            res.status(400).json({ message: 'orderNumber, totalPrice, and branchId are required' });
            return;
        }

        // Verify branch exists
        const branch = await prisma.branch.findUnique({
            where: { id: branchId }
        });

        if (!branch) {
            res.status(404).json({ message: 'Branch not found' });
            return;
        }

        // Check authorization
        if (!['ADMIN', 'HQMANAGER'].includes(user.role) && user.branchId !== branchId) {
            res.status(403).json({ message: 'Forbidden: you can only create orders for your own branch' });
            return;
        }

        // Check for duplicate order number
        const existingOrder = await prisma.order.findUnique({
            where: { orderNumber }
        });

        if (existingOrder) {
            res.status(400).json({ message: 'Order number already exists' });
            return;
        }

        const order = await prisma.order.create({
            data: {
                orderNumber,
                totalPrice,
                branchId,
                status: 'PENDING'
            },
            include: {
                branch: {
                    select: {
                        id: true,
                        name: true,
                        location: true
                    }
                }
            }
        });

        res.status(201).json({
            message: 'Order created successfully',
            order
        });
    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ message: 'Error creating order' });
    }
};

// Update order status
export const updateOrderStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const { orderId } = req.params;
        const { status } = req.body;
        const user = req.user as { id: number; role: string; branchId?: number };

        // Validate status
        const validStatuses = ['PENDING', 'PREPARING', 'READY', 'DELIVERED', 'CANCELLED'];
        if (!status || !validStatuses.includes(status)) {
            res.status(400).json({ message: `Invalid status. Valid statuses are: ${validStatuses.join(', ')}` });
            return;
        }

        // Get order
        const order = await prisma.order.findUnique({
            where: { id: Number(orderId) }
        });

        if (!order) {
            res.status(404).json({ message: 'Order not found' });
            return;
        }

        // Check authorization
        if (!['ADMIN', 'HQMANAGER'].includes(user.role) && user.branchId !== order.branchId) {
            res.status(403).json({ message: 'Forbidden: you can only update orders from your own branch' });
            return;
        }

        const updatedOrder = await prisma.order.update({
            where: { id: Number(orderId) },
            data: { status },
            include: {
                branch: {
                    select: {
                        id: true,
                        name: true,
                        location: true
                    }
                }
            }
        });

        res.json({
            message: `Order status updated to ${status}`,
            order: updatedOrder
        });
    } catch (error) {
        console.error('Error updating order:', error);
        res.status(500).json({ message: 'Error updating order' });
    }
};

// Delete order
export const deleteOrder = async (req: Request, res: Response): Promise<void> => {
    try {
        const { orderId } = req.params;
        const user = req.user as { id: number; role: string; branchId?: number };

        // Get order
        const order = await prisma.order.findUnique({
            where: { id: Number(orderId) }
        });

        if (!order) {
            res.status(404).json({ message: 'Order not found' });
            return;
        }

        // Check authorization - only ADMIN, HQMANAGER, or owner can delete
        if (!['ADMIN', 'HQMANAGER'].includes(user.role) && user.branchId !== order.branchId) {
            res.status(403).json({ message: 'Forbidden: you can only delete orders from your own branch' });
            return;
        }

        await prisma.order.delete({
            where: { id: Number(orderId) }
        });

        res.json({ message: 'Order deleted successfully' });
    } catch (error) {
        console.error('Error deleting order:', error);
        res.status(500).json({ message: 'Error deleting order' });
    }
};
