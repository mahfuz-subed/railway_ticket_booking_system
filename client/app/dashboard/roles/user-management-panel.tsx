"use client"

import { useEffect, useState } from "react"

import {
  changeUserRole,
  listUsers,
  type AdminUser,
  type UserRole,
} from "@/api/admin"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const roleOptions: { value: UserRole; label: string }[] = [
  { value: "passenger", label: "Passenger" },
  { value: "operator", label: "Operator" },
  { value: "admin", label: "Admin" },
]

function formatJoined(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
}

export function UserManagementPanel() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [message, setMessage] = useState<string | null>(null)
  const [busyEmail, setBusyEmail] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    const load = async () => {
      const result = await listUsers()
      if (!active) return

      if (result.ok) {
        setUsers(result.data)
      } else {
        setMessage(result.message)
      }
      setIsLoading(false)
    }

    void load()
    return () => {
      active = false
    }
  }, [])

  const stats = [
    { label: "Total users", value: users.length },
    {
      label: "Passengers",
      value: users.filter((user) => user.role === "passenger").length,
    },
    {
      label: "Operators",
      value: users.filter((user) => user.role === "operator").length,
    },
    {
      label: "Admins",
      value: users.filter((user) => user.role === "admin").length,
    },
  ]

  const handleRoleChange = async (email: string, role: UserRole) => {
    setBusyEmail(email)

    try {
      const result = await changeUserRole(email, role)
      if (result.ok) {
        setUsers((current) =>
          current.map((user) =>
            user.email === email ? { ...user, role: result.data.role } : user
          )
        )
      }
      setMessage(
        result.ok
          ? `${result.data.email} is now ${result.data.role}.`
          : result.message
      )
    } finally {
      setBusyEmail(null)
    }
  }

  if (isLoading) {
    return <p className="text-sm text-rail-muted">Loading users...</p>
  }

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg border border-rail-border bg-rail-surface p-4"
          >
            <dt className="text-xs text-rail-muted">{stat.label}</dt>
            <dd className="mt-1 text-2xl font-semibold text-rail-ink">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      {message ? (
        <p role="status" className="text-sm text-rail-muted">
          {message}
        </p>
      ) : null}

      {users.length === 0 && !message ? (
        <p className="text-sm text-rail-muted">No users found.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-rail-border bg-rail-surface">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Change role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.email}>
                  <TableCell className="font-medium">{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{user.role}</Badge>
                  </TableCell>
                  <TableCell>{formatJoined(user.createdAt)}</TableCell>
                  <TableCell>
                    <Select
                      items={roleOptions}
                      value={user.role}
                      onValueChange={(role) => {
                        if (role !== null) {
                          void handleRoleChange(user.email, role)
                        }
                      }}
                      disabled={busyEmail === user.email}
                    >
                      <SelectTrigger
                        aria-label={`Change role for ${user.email}`}
                        className="w-36"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {roleOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
