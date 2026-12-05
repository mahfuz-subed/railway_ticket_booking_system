import {
  AdminError,
  isUserRole,
  usersCollection,
  type AdminUserListItem,
  type ChangeRoleInput,
  type RoleChangeResult,
  type UserRole,
} from "./admin.model.ts";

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

export default {
  changeRole,
  listUsers,
};
