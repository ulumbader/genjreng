import Link from "next/link";
import { ExternalLink, Power, PowerOff } from "lucide-react";
import type { AdminUser } from "@/types/adminUser";

interface UserManagementTableProps {
  users: AdminUser[];
  busyUserId: number | null;
  onToggleActive: (user: AdminUser) => void;
}

export default function UserManagementTable({
  users,
  busyUserId,
  onToggleActive,
}: UserManagementTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead>
          <tr className="border-b border-border-subtle text-text-secondary">
            <th className="px-4 py-3 font-medium">User</th>
            <th className="px-4 py-3 font-medium">Role</th>
            <th className="px-4 py-3 font-medium">Artist</th>
            <th className="px-4 py-3 font-medium text-right">Album</th>
            <th className="px-4 py-3 font-medium text-right">Lagu</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className="border-b border-border-subtle/60 last:border-0 hover:bg-bg-elevated/50">
              <td className="px-4 py-3">
                <p className="font-medium text-text-primary">{user.name}</p>
                <p className="text-xs text-text-secondary">{user.email}</p>
              </td>
              <td className="px-4 py-3 text-text-secondary">
                {user.role === "admin" ? "Admin" : "Artist"}
              </td>
              <td className="px-4 py-3 text-text-secondary">{user.artist?.name ?? "Belum terhubung"}</td>
              <td className="px-4 py-3 text-right font-mono tabular-nums">{user.albums_count}</td>
              <td className="px-4 py-3 text-right font-mono tabular-nums">{user.songs_count}</td>
              <td className="px-4 py-3">
                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                  user.is_active
                    ? "bg-green-500/10 text-green-400"
                    : "bg-accent-magenta/10 text-accent-magenta"
                }`}>
                  {user.is_active ? "Aktif" : "Nonaktif"}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => onToggleActive(user)}
                    disabled={busyUserId === user.id}
                    aria-label={`${user.is_active ? "Nonaktifkan" : "Aktifkan"} ${user.name}`}
                    className="rounded-lg p-2 text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary disabled:opacity-50"
                  >
                    {user.is_active ? <PowerOff size={16} /> : <Power size={16} />}
                  </button>
                  <Link
                    href={`/admin/users/${user.id}`}
                    aria-label={`Lihat detail ${user.name}`}
                    className="rounded-lg p-2 text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
                  >
                    <ExternalLink size={16} />
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
