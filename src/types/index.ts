import { Request } from "express";

// Request yang sudah punya data user (diisi oleh middleware auth)
export interface AuthRequest extends Request {
  user?: { id: number; role: string };
}
