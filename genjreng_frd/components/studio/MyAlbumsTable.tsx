import Link from "next/link";
import { Disc3, ExternalLink } from "lucide-react";
import { mediaUrl } from "@/lib/mediaUrl";
import type { StudioAlbum } from "@/types/studio";

export default function MyAlbumsTable({ albums }: { albums: StudioAlbum[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[660px] text-left text-sm">
        <thead><tr className="border-b border-border-subtle text-text-secondary"><th className="px-4 py-3 font-medium">Album</th><th className="px-4 py-3 font-medium">Genre</th><th className="px-4 py-3 font-medium">Tanggal Rilis</th><th className="px-4 py-3 font-medium text-right">Lagu</th><th className="px-4 py-3 font-medium text-right">Aksi</th></tr></thead>
        <tbody>
          {albums.map((album) => (
            <tr key={album.id} className="border-b border-border-subtle/60 last:border-0 hover:bg-bg-elevated/50">
              <td className="px-4 py-3"><div className="flex items-center gap-3">{album.cover_image ? <img src={mediaUrl(album.cover_image)} alt="" className="size-11 rounded-lg object-cover" /> : <div className="flex size-11 items-center justify-center rounded-lg bg-bg-elevated text-text-secondary"><Disc3 size={18} /></div>}<div><p className="font-medium text-text-primary">{album.title}</p><p className="text-xs text-text-secondary">{album.artist.name}</p></div></div></td>
              <td className="px-4 py-3 text-text-secondary">{album.genre?.name ?? "—"}</td>
              <td className="px-4 py-3 font-mono text-xs text-text-secondary tabular-nums">{album.release_date ?? "—"}</td>
              <td className="px-4 py-3 text-right font-mono tabular-nums">{album.songs_count}</td>
              <td className="px-4 py-3 text-right"><Link href={`/studio/albums/${album.id}`} aria-label={`Kelola ${album.title}`} className="inline-flex rounded-lg p-2 text-text-secondary hover:bg-bg-elevated hover:text-text-primary"><ExternalLink size={16} /></Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
