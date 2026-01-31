import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

export interface JwtUser {
  id: number;
  role: string;
  branchId?: number | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtUser;
    }
  }
}

export const authenticateToken = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers['authorization'];
  const token = authHeader?.split(' ')[1];
  if (!token) {
    res.status(401).json({ message: 'No token provided' });
    return;
  }

  jwt.verify(token, process.env.JWT_SECRET!, (err, decoded: any) => {
    if (err) {
      res.status(403).json({ message: 'Invalid token' });
      return;
    }
    req.user = { id: decoded.userId, role: decoded.role, branchId: decoded.branchId };
    next();
  });
};

export const authorizeRoles = (roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ message: 'Forbidden: insufficient role' });
      return;
    }
    next();
  };
};

// Middleware to check if user is ADMIN or HQMANAGER (can see all branches)
export const isSuperUser = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user || !['ADMIN', 'HQMANAGER'].includes(req.user.role)) {
    res.status(403).json({ message: 'Forbidden: only admins can access all branches' });
    return;
  }
  next();
};

// Middleware to check if user belongs to a specific branch or is a super user
export const authorizeBranch = (req: Request, res: Response, next: NextFunction) => {
  const requestedBranchId = parseInt(req.params.branchId || req.body.branchId);
  
  if (!req.user) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }

  // ADMIN and HQMANAGER can access any branch
  if (['ADMIN', 'HQMANAGER'].includes(req.user.role)) {
    next();
    return;
  }

  // Others can only access their own branch
  if (req.user.branchId !== requestedBranchId) {
    res.status(403).json({ message: 'Forbidden: you can only access your own branch' });
    return;
  }

  next();
};
