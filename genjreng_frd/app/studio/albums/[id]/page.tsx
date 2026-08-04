import StudioAlbumDetailClient from "./StudioAlbumDetailClient";

export default async function StudioAlbumDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <StudioAlbumDetailClient albumId={id} />;
}
