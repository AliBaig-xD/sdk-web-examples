import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = 'https://verification.didit.me';
const CREATE_SESSION_URL = `${API_BASE_URL}/v3/session/`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { workflow_id, api_key, ...sessionData } = body;

    if (!workflow_id) {
      return NextResponse.json({ error: 'workflow_id is required' }, { status: 400 });
    }

    sessionData['workflow_id'] = workflow_id;
    const url = CREATE_SESSION_URL;

    console.log(`[Next.js Proxy] Creating session: ${url}`);
    console.log(`[Next.js Proxy] Using API key: ${api_key ? 'Yes' : 'No'}`);

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (api_key) {
      headers['x-api-key'] = api_key;
    }

    console.log('sessionData beautiful: ', JSON.stringify(sessionData, null, 2));
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(sessionData),
    });

    const responseText = await response.text();
    console.log(`[Next.js Proxy] Response status: ${response.status}`);
    console.log('response json beautiful: ', JSON.stringify(JSON.parse(responseText), null, 2));

    const responseData = JSON.parse(responseText);
    return NextResponse.json(responseData, { status: response.status });
  } catch (err) {
    console.error('[Next.js Proxy] Error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
