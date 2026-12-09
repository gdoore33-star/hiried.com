// A URL is accepted only if it points to the user's own folder in our bucket.
export function isOwnStorageUrl(url: string, bucket: 'avatars' | 'logos', uid: string): boolean {
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${uid}/`;
  return typeof url === 'string' && url.startsWith(base) && url.length < 500 && !url.includes('..');
}
