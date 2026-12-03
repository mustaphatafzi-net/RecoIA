// Toutes les requetes passent par l'API Gateway (port 8080),
// qui verifie le JWT puis route vers le bon microservice.
export const API_URL = 'http://localhost:8080/api';

/**
 * Les images televersees sont stockees avec une URL relative ("/api/catalog/images/x.jpg") :
 * on la complete avec l'adresse de la gateway. Les URL externes (https://...) restent telles quelles.
 */
export function resolveImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  return url.startsWith('/api/') ? new URL(API_URL).origin + url : url;
}
