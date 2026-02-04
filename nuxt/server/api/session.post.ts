const API_BASE_URL = "https://verification.staging.didit.me";
const CREATE_SESSION_URL = `${API_BASE_URL}/v3/session/`;

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { workflow_id, api_key, ...sessionData } = body;

  if (!workflow_id) {
    throw createError({
      statusCode: 400,
      message: "workflow_id is required"
    });
  }

  sessionData["workflow_id"] = workflow_id;
  const url = CREATE_SESSION_URL;

  console.log(`[Proxy] Creating session: ${url}`);

  const headers: Record<string, string> = {
    "Content-Type": "application/json"
  };

  if (api_key) {
    headers["x-api-key"] = api_key;
  }

  try {
    console.log("sessionData beautiful: ", JSON.stringify(sessionData, null, 2));
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(sessionData)
    });

    const data = await response.text();
    console.log(`[Proxy] Response status: ${response.status}`);
    console.log("response json beautiful: ", JSON.stringify(JSON.parse(data), null, 2));

    const parsedData = JSON.parse(data);

    if (!response.ok) {
      throw createError({
        statusCode: response.status,
        message: JSON.stringify(parsedData)
      });
    }

    return parsedData;
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[Proxy] Error:", error.message);
    throw createError({
      statusCode: 500,
      message: error.message
    });
  }
});
