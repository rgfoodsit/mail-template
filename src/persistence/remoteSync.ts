import { EmailTemplate } from '../schema/types';

/**
 * Optional remote database sync adapter (Supabase REST API).
 * Active only when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured.
 * Local browser persistence always runs as the primary fast store.
 */
export function isRemoteSyncConfigured(): boolean {
  return Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
}

export async function pushTemplateToRemote(template: EmailTemplate): Promise<{
  ok: boolean;
  skipped?: boolean;
  error?: string;
}> {
  const baseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!baseUrl || !anonKey) {
    return { ok: true, skipped: true };
  }

  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, '')}/rest/v1/email_templates`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        id: template.id,
        name: template.name,
        description: template.description,
        status: template.status,
        active_theme_id: template.activeThemeId,
        schema_version: template.schemaVersion,
        payload: template,
        updated_at: template.updatedAt,
      }),
    });
    if (!res.ok) {
      return { ok: false, error: `Remote sync failed (${res.status}).` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Remote sync error.' };
  }
}
