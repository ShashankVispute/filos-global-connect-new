import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const Body = z.object({ dropId: z.string().uuid(), language: z.string().max(30).nullable().optional() });

const SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['summary', 'best_moments', 'groups', 'translation'],
  properties: {
    summary: { type: 'string' },
    best_moments: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['contribution_id', 'caption'], properties: { contribution_id: { type: 'string' }, caption: { type: 'string' } } } },
    groups: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['label', 'contribution_ids'], properties: { label: { type: 'string' }, contribution_ids: { type: 'array', items: { type: 'string' } } } } },
    translation: { type: ['object', 'null'], additionalProperties: false, required: ['language', 'summary'], properties: { language: { type: 'string' }, summary: { type: 'string' } } },
  },
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const auth = req.headers.get('Authorization');
    if (!auth) return json({ error: 'Unauthorized' }, 401);
    const url = Deno.env.get('SUPABASE_URL')!;
    const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
    const { data: u } = await userClient.auth.getUser(auth.replace('Bearer ', ''));
    if (!u?.user) return json({ error: 'Unauthorized' }, 401);

    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) return json({ error: 'Invalid request' }, 400);
    const { dropId, language } = parsed.data;

    // RLS ensures the user can see this drop
    const { data: drop } = await userClient.from('drops').select('id,title,caption,location_name,category,music_title,event_info').eq('id', dropId).maybeSingle();
    if (!drop) return json({ error: 'Drop not found' }, 404);
    const [{ data: contribs }, { data: comments }] = await Promise.all([
      userClient.from('drop_contributions').select('id,kind,media_url,text_content,created_at').eq('drop_id', dropId).order('created_at').limit(40),
      userClient.from('drop_comments').select('content').eq('drop_id', dropId).order('created_at', { ascending: false }).limit(40),
    ]);
    if (!contribs?.length) return json({ error: 'Add some content to this Drop first' }, 400);

    const content: Record<string, unknown>[] = [{
      type: 'input_text',
      text: `You are FILOS AI. Turn a group's shared "Drop" into a memory. Return json.
Drop: ${JSON.stringify(drop)}
Recent chat: ${JSON.stringify((comments || []).map((c) => c.content))}
Contributions follow (id, kind, text; photos attached in order). Write a warm 2-3 sentence summary, pick up to 5 best moments with short fun captions (use real contribution ids), group contributions into 2-4 smart groups (e.g. Stage, Friends, Food, Crowd). ${language ? `Also translate the summary into ${language}.` : 'Set translation to null.'} Remove near-duplicates from best moments.`,
    }];
    let images = 0;
    for (const c of contribs) {
      content.push({ type: 'input_text', text: `[${c.id}] ${c.kind}: ${c.text_content ?? ''}` });
      if (c.kind === 'photo' && c.media_url && images < 12) { content.push({ type: 'input_image', image_url: c.media_url }); images++; }
    }

    const res = await fetch('https://ai.gateway.lovable.dev/v1/responses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Deno.env.get('LOVABLE_API_KEY')}` },
      body: JSON.stringify({
        model: 'openai/gpt-6-astra', stream: true, store: false,
        reasoning: { effort: 'low', summary: 'auto' }, include: ['reasoning.encrypted_content'],
        input: [{ role: 'user', content }],
        text: { format: { type: 'json_schema', name: 'highlights', strict: true, schema: SCHEMA } },
      }),
    });
    if (!res.ok) {
      const t = await res.text();
      console.error('gateway', res.status, t);
      const msg = res.status === 429 ? 'AI is busy, try again in a minute.' : res.status === 402 ? 'AI credits are used up for this workspace.' : 'AI could not create highlights.';
      return json({ error: msg }, res.status);
    }
    const reader = res.body!.getReader(); const dec = new TextDecoder(); let buf = '', out = '';
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split('\n'); buf = lines.pop() || '';
      for (const l of lines) {
        if (!l.startsWith('data:')) continue;
        try { const ev = JSON.parse(l.slice(5).trim()); if (ev.type === 'response.output_text.delta') out += ev.delta; } catch { /* ignore */ }
      }
    }
    if (!out) return json({ error: 'AI returned no highlights' }, 502);
    const h = JSON.parse(out);
    const ids = new Set(contribs.map((c) => c.id));
    h.best_moments = (h.best_moments || []).filter((m: any) => ids.has(m.contribution_id));

    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const row = { drop_id: dropId, summary: h.summary, best_moments: h.best_moments, groups: h.groups, translation: h.translation, contribution_count: contribs.length };
    const { data: saved, error } = await admin.from('drop_highlights').upsert(row, { onConflict: 'drop_id' }).select().single();
    if (error) throw error;
    return json(saved);
  } catch (e) {
    console.error(e);
    return json({ error: 'Something went wrong' }, 500);
  }
});
