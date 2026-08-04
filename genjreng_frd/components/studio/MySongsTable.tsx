import Link from "next/link";
import { Disc3, Pencil, Trash2 } from "lucide-react";
import { mediaUrl } from "@/lib/mediaUrl";
import type { StudioSong } from "@/types/studio";

function formatDuration(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function MySongsTable({ songs, onEdit, onDelete }: { songs: StudioSong[]; onEdit: (song: StudioSong) => void; onDelete: (song: StudioSong) => void }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead><tr className="border-b border-border-subtle text-text-secondary"><th className="px-4 py-3 font-medium">Lagu</th><th className="px-4 py-3 font-medium">Album</th><th className="px-4 py-3 font-medium">Genre</th><th className="px-4 py-3 font-medium text-right">Track</th><th className="px-4 py-3 font-medium text-right">Durasi</th><th className="px-4 py-3 font-medium text-right">Diputar</th><th className="px-4 py-3 font-medium text-right">Aksi</th></tr></thead>
        <tbody>{songs.map((song) => <tr key={song.id} className="border-b border-border-subtle/60 last:border-0 hover:bg-bg-elevated/50"><td className="px-4 py-3"><div className="flex items-center gap-3">{song.cover_image ? <img src={mediaUrl(song.cover_image)} alt="" className="size-10 rounded-lg object-cover" /> : <div className="flex size-10 items-center justify-center rounded-lg bg-bg-elevated text-text-secondary"><Disc3 size={16} /></div>}<p className="font-medium text-text-primary">{song.title}</p></div></td><td className="px-4 py-3">{song.album ? <Link href={`/studio/albums/${song.album.id}`} className="text-text-secondary hover:text-text-primary">{song.album.title}</Link> : <span className="text-text-secondary">Tanpa album</span>}</td><td className="px-4 py-3 text-text-secondary">{song.genre?.name ?? "—"}</td><td className="px-4 py-3 text-right font-mono tabular-nums">{song.track_number}</td><td className="px-4 py-3 text-right font-mono text-xs text-text-secondary tabular-nums">{formatDuration(song.duration)}</td><td className="px-4 py-3 text-right font-mono tabular-nums">{song.play_count}</td><td className="px-4 py-3"><div className="flex justify-end gap-1"><button type="button" onClick={() => onEdit(song)} aria-label={`Edit ${song.title}`} className="rounded-lg p-2 text-text-secondary hover:bg-bg-elevated hover:text-text-primary"><Pencil size={16} /></button><button type="button" onClick={() => onDelete(song)} aria-label={`Hapus ${song.title}`} className="rounded-lg p-2 text-accent-magenta hover:bg-accent-magenta/10"><Trash2 size={16} /></button></div></td></tr>)}</tbody>
      </table>
    </div>
  );
}
