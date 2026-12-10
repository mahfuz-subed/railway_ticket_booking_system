import {
  AdminError,
  isUserRole,
  usersCollection,
  type AdminUserListItem,
  type BookingStatusSummary,
  type ChangeRoleInput,
  type RoleChangeResult,
  type UserRole,
} from "./admin.model.ts";
import { bookingsCollection } from "../booking/booking.model.ts";

type StatusEntry = { status: string; count: number };
type SummaryGroup = { _id: null; total: number; statuses: StatusEntry[] };

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

const changeRole = async (input: ChangeRoleInput): Promise<RoleChangeResult> => {
  if (input.actorRole !== "admin") {
    throw new AdminError(403, "ROLE_FORBIDDEN", "Only an admin can change roles.");
  }

  if (!isUserRole(input.requestedRole)) {
    throw new AdminError(422, "VALIDATION_FAILED", "Choose passenger, operator or admin.");
  }

  const targetEmail = normalizeEmail(input.targetEmail);

  if (targetEmail === normalizeEmail(input.actorEmail)) {
    throw new AdminError(409, "SELF_ROLE_CHANGE_FORBIDDEN", "You cannot change your own role.");
  }

  const user = await usersCollection.findOne({ email: targetEmail });
  if (!user) {
    throw new AdminError(404, "NOT_FOUND", "Account not found.");
  }

  const nextRole: UserRole = input.requestedRole;
  if (user.role !== nextRole) {
    await usersCollection.updateOne({ _id: user._id }, { $set: { role: nextRole } });
  }

  return { email: user.email, role: nextRole };
};

const listUsers = async (actorRole: string): Promise<AdminUserListItem[]> => {
  if (actorRole !== "admin") {
    throw new AdminError(403, "ROLE_FORBIDDEN", "Only an admin can list users.");
  }

  const users = await usersCollection
    .find(
      {},
      {
        projection: { email: 1, name: 1, role: 1, createdAt: 1, _id: 0 },
        sort: { createdAt: -1 },
      },
    )
    .toArray();

  return users.map((user) => {
    const createdAt =
      user.createdAt instanceof Date ? user.createdAt : new Date(user.createdAt ?? 0);

    return {
      email: user.email,
      name: user.name,
      role: isUserRole(user.role) ? user.role : "passenger",
      createdAt: createdAt.toISOString(),
    };
  });
};

const loadBookingSummary = async (actorRole: string): Promise<BookingStatusSummary> => {
  if (actorRole !== "admin") {
    throw new AdminError(403, "ROLE_FORBIDDEN", "Only an admin can view the summary.");
  }

  const pipeline = [
    { $group: { _id: "$status", count: { $sum: 1 } } },
    {
      $group: {
        _id: null,
        total: { $sum: "$count" },
        statuses: { $push: { status: "$_id", count: "$count" } },
      },
    },
  ];

  const [result] = await bookingsCollection
    .aggregate<SummaryGroup>(pipeline)
    .toArray();

  const summary: BookingStatusSummary = {
    totalBookings: result?.total ?? 0,
    unpaid: 0,
    paid: 0,
    cancelled: 0,
  };
  for (const item of result?.statuses ?? []) {
    if (item.status === "unpaid" || item.status === "paid" || item.status === "cancelled") {
      summary[item.status] = item.count;
    }
  }

  return summary;
};

export default {
  changeRole,
  listUsers,
  loadBookingSummary,
};
