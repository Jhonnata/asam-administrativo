const SILHOUETTE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 85 97"><rect width="85" height="97" fill="#e5e9f0"/><circle cx="42.5" cy="36" r="17" fill="#b8c2d1"/><path d="M8 97c3-22 18-33 34.5-33S74 75 77 97z" fill="#b8c2d1"/></svg>')}`;

/** A foto vira data URL: o SVG carregado como imagem não busca arquivos externos. */
export async function photoDataUrl(url: string | null, fallback = SILHOUETTE): Promise<string> {
  if (!url) return fallback;
  try {
    const response = await fetch(url);
    if (!response.ok) return fallback;
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    return fallback;
  }
}

export function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);
}