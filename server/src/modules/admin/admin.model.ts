import type { ObjectId } from "mongodb";

import { db } from "../../config/db.ts";

export type UserRole = "passenger" | "operator" | "admin";

export interface AdminUserDocument {
  _id: ObjectId;
  email: string;
  name: string;
  role: string;
  createdAt: Date;
}

/** Public booking-status counts for the admin overview. */
export type BookingStatusSummary = {
  totalBookings: number;
  unpaid: number;
  paid: number;
  cancelled: number;
};

/** Public row returned by the admin user list; never includes _id. */
export type AdminUserListItem = {
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
};

export type ChangeRoleInput = {
  actorEmail: string;
  actorRole: string;
  targetEmail: string;
  requestedRole: string;
};

export type RoleChangeResult = {
  email: string;
  role: UserRole;
};

export type RoleChangeBody = {
  email: string;
  role: string;
};

export class AdminError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "AdminError";
    this.status = status;
    this.code = code;
  }
}

export function isUserRole(value: string): value is UserRole {
  return value === "passenger" || value === "operator" || value === "admin";
}

export function isRoleChangeBody(value: unknown): value is RoleChangeBody {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  if (!("email" in value) || !("role" in value)) {
    return false;
  }
  return typeof value.email === "string" && typeof value.role === "string";
}

export const usersCollection = db.collection<AdminUserDocument>("user");
