import { showPhotography } from '@/lib/siteNavigation';
import { NextResponse } from 'next/server';
import { isOwnerUnlocked } from '@/lib/ownerAuth';
import {
  isPhotographyPayload,
  loadPhotographyPayload,
  savePhotographyPayload,
} from '@/lib/photographyState';

export async function GET() {
  const owner = await isOwnerUnlocked();
  if (!showPhotography && !owner) return new NextResponse(null, { status: 404 });

  try {
    const payload = await loadPhotographyPayload();
    const albums = payload.albums.filter((album) => album.isPublished);
    const albumIds = new Set(albums.map((album) => album.id));
    const photos = payload.photos.filter((photo) => photo.isPublished && albumIds.has(photo.albumId));
    return NextResponse.json(
      { payload: owner ? payload : { albums, photos } },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return NextResponse.json({ error: 'Failed to load photography state.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  if (!(await isOwnerUnlocked())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { payload?: unknown } | null;
  if (!body || !isPhotographyPayload(body.payload)) {
    return NextResponse.json({ error: 'Invalid photography payload.' }, { status: 400 });
  }

  try {
    await savePhotographyPayload(body.payload);

    return NextResponse.json({ saved: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to save photography state.' },
      { status: 500 },
    );
  }
}
