import { connect } from '@tidbcloud/serverless';

export default {
  async fetch(request, env) {
    if (!env.SYNC_TOKEN || request.headers.get('Authorization') !== `Bearer ${env.SYNC_TOKEN}`) {
      return new Response('Unauthorized', { status: 401 });
    }

    const path = new URL(request.url).pathname;
    const conn = connect({ url: env.TIDB_URL });
    const headers = { 'Cache-Control': 'private, no-store' };

    // TiDB can assign IDs out of order, so check all IDs against the sheet.
    if (path === '/') {
      const rows = await conn.execute('SELECT id FROM submissions ORDER BY id');
      return Response.json(rows.map(row => row.id), { headers });
    }
    if (!/^\/\d+$/.test(path)) return new Response('Not found', { status: 404 });

    const [story] = await conn.execute(
      `SELECT id, title, email, author_info, blurb, file_name, TO_BASE64(file_data) AS b64
       FROM submissions WHERE id = ?`,
      [path.slice(1)]
    );
    if (!story) return new Response('Not found', { status: 404 });
    return Response.json(story, { headers });
  }
};
