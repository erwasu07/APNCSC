type SharpFn = typeof import('sharp')['default'];

let cachedSharp: SharpFn | null = null;

/**
 * Lazy-loads `sharp` on demand so the Express server can boot cleanly
 * on shared Linux hosts (e.g., Hostinger LiteSpeed/LVE) without loading
 * native libvips binaries or reserving native threadpool memory at startup.
 */
export async function loadSharp(): Promise<SharpFn> {
  if (cachedSharp) {
    return cachedSharp;
  }
  const mod = await import('sharp');
  cachedSharp = ((mod as any).default || mod) as SharpFn;
  return cachedSharp;
}
