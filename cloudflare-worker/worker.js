/**
 * Quill-Q FCM Push Dispatcher - Cloudflare Worker
 * 100% Free on Cloudflare Workers (Up to 100,000 requests/day)
 * 
 * Securely communicates with Google Firebase Cloud Messaging (FCM HTTP v1)
 * to deliver background push notifications even when tabs/browsers are closed.
 */

// In Cloudflare Dashboard, set these Environment Variables / Secrets:
// - FIREBASE_PROJECT_ID: "quill-q-dodch"
// - FIREBASE_CLIENT_EMAIL: (from your service account json)
// - FIREBASE_PRIVATE_KEY: (from your service account json, including -----BEGIN PRIVATE KEY-----)

let cachedAccessToken = null;
let tokenExpiresAt = 0;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With, X-Action, X-Filename",
      "Access-Control-Max-Age": "86400"
    };

    // Enable CORS for Quill-Q domain
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: corsHeaders
      });
    }

    // 1. Serve Media directly from Cloudflare R2: GET /media/*
    if (request.method === "GET" && url.pathname.startsWith("/media/")) {
      const key = decodeURIComponent(url.pathname.replace(/^\/media\//, ""));
      if (!key) {
        return new Response("Media key missing", { status: 400, headers: corsHeaders });
      }
      if (!env.MEDIA_BUCKET) {
        return new Response("MEDIA_BUCKET R2 binding is not configured in Cloudflare.", { status: 500, headers: corsHeaders });
      }

      const object = await env.MEDIA_BUCKET.get(key);
      if (!object) {
        return new Response("File not found", { status: 404, headers: corsHeaders });
      }

      const headers = new Headers();
      if (typeof object.writeHttpMetadata === "function") {
        object.writeHttpMetadata(headers);
      } else if (object.httpMetadata?.contentType) {
        headers.set("Content-Type", object.httpMetadata.contentType);
      }
      headers.set("Access-Control-Allow-Origin", "*");
      headers.set("Cache-Control", "public, max-age=31536000, immutable");
      headers.set("X-Content-Type-Options", "nosniff");
      const servedType = (headers.get("Content-Type") || "").toLowerCase();
      if (servedType.includes("text/html") || /\.html?$/i.test(key)) {
        headers.set("Content-Security-Policy", "sandbox");
      }
      if (object.httpEtag) headers.set("ETag", object.httpEtag);
      return new Response(object.body, { headers });
    }

    // 1.5. Share Link Open Graph Preview: GET /share?subject=...&docId=...
    if (request.method === "GET" && (url.pathname === "/share" || url.pathname === "/share/")) {
      return handleSharePreview(url, env, url.origin);
    }

    // 2. Upload Media to Cloudflare R2: POST /upload
    if (request.method === "POST" && (url.pathname === "/upload" || url.pathname.endsWith("/upload"))) {
      if (!env.MEDIA_BUCKET) {
        return new Response(JSON.stringify({
          error: "Cloudflare R2 MEDIA_BUCKET binding missing. Please bind R2 bucket 'quill-media' to variable 'MEDIA_BUCKET'."
        }), {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders }
        });
      }

      try {
        let fileBuffer = null;
        let mimeType = "image/webp";
        let fileName = "upload.webp";

        const contentType = request.headers.get("content-type") || "";

        if (contentType.includes("multipart/form-data")) {
          const formData = await request.formData();
          const file = formData.get("file");
          if (!file || typeof file === "string") {
            return new Response(JSON.stringify({ error: "No file found in form data" }), {
              status: 400,
              headers: { "Content-Type": "application/json", ...corsHeaders }
            });
          }
          fileBuffer = await file.arrayBuffer();
          mimeType = file.type || "application/octet-stream";
          fileName = file.name || "upload";
        } else if (contentType.includes("application/json")) {
          const body = await request.json();
          if (body.dataUrl) {
            const match = body.dataUrl.match(/^data:([^;]+);base64,(.+)$/);
            if (!match) throw new Error("Invalid dataUrl format");
            mimeType = match[1];
            const binary = atob(match[2]);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
            fileBuffer = bytes.buffer;
          } else {
            throw new Error("Missing dataUrl in JSON body");
          }
          fileName = body.filename || `image.${mimeType.split("/")[1] || "webp"}`;
        } else {
          fileBuffer = await request.arrayBuffer();
          mimeType = contentType || "application/octet-stream";
          fileName = request.headers.get("x-filename") || "upload";
        }

        if (!fileBuffer || fileBuffer.byteLength === 0) {
          return new Response(JSON.stringify({ error: "Empty file received" }), {
            status: 400,
            headers: { "Content-Type": "application/json", ...corsHeaders }
          });
        }

        // Strict server-side PDF validation: size cap (5 MB) + real %PDF- magic bytes
        const lowerName = String(fileName || "").toLowerCase();
        const isPdfClaim = mimeType === "application/pdf" || lowerName.endsWith(".pdf");
        if (isPdfClaim) {
          const MAX_PDF_BYTES = 5 * 1024 * 1024;
          if (fileBuffer.byteLength > MAX_PDF_BYTES) {
            return new Response(JSON.stringify({ error: "PDF exceeds the 5 MB limit." }), {
              status: 413,
              headers: { "Content-Type": "application/json", ...corsHeaders }
            });
          }
          const head = new Uint8Array(fileBuffer.slice(0, 5));
          const isRealPdf = head.length === 5 &&
            head[0] === 0x25 && // %
            head[1] === 0x50 && // P
            head[2] === 0x44 && // D
            head[3] === 0x46 && // F
            head[4] === 0x2D;   // -
          if (!isRealPdf) {
            return new Response(JSON.stringify({ error: "Invalid PDF file signature." }), {
              status: 400,
              headers: { "Content-Type": "application/json", ...corsHeaders }
            });
          }
          mimeType = "application/pdf";
          fileName = lowerName.endsWith(".pdf") ? fileName : `${fileName}.pdf`;
        } else if (fileBuffer.byteLength > 10 * 1024 * 1024) {
          return new Response(JSON.stringify({ error: "File exceeds the 10 MB limit." }), {
            status: 413,
            headers: { "Content-Type": "application/json", ...corsHeaders }
          });
        }

        const ext = isPdfClaim
          ? ".pdf"
          : (fileName.includes(".") ? fileName.substring(fileName.lastIndexOf(".")) : ("." + (mimeType.split("/")[1] || "bin")));
        const randomId = (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
          ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
          : Math.random().toString(36).substring(2, 12);
        const key = isPdfClaim
          ? `pdfs/${Date.now()}-${randomId}.pdf`
          : `uploads/${Date.now()}-${randomId}${ext.toLowerCase()}`;

        await env.MEDIA_BUCKET.put(key, fileBuffer, {
          httpMetadata: {
            contentType: mimeType,
            cacheControl: "public, max-age=31536000, immutable"
          }
        });

        const publicUrl = env.MEDIA_PUBLIC_URL 
          ? `${env.MEDIA_PUBLIC_URL.replace(/\/+$/, '')}/${key}` 
          : `${url.origin}/media/${key}`;

        return new Response(JSON.stringify({
          success: true,
          url: publicUrl,
          key: key,
          size: fileBuffer.byteLength,
          mimeType: mimeType
        }), {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders }
        });
      } catch (uploadErr) {
        return new Response(JSON.stringify({ error: uploadErr.message || "Upload failed" }), {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders }
        });
      }
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }

    // 3. FCM Push Notifications (Existing Dispatcher)
    try {
      const payload = await request.json();
      const { title, body, url: notifUrl, targetView, tag, senderId, targetGroup, targetRole } = payload;

      if (!title) {
        return new Response(JSON.stringify({ error: "Missing notification title" }), {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders }
        });
      }

      let projectId = env.FIREBASE_PROJECT_ID;
      if (!projectId || projectId.includes("@")) {
        projectId = "quill-q-dodch";
      }
      const clientEmail = env.FIREBASE_CLIENT_EMAIL;
      const rawPrivateKey = env.FIREBASE_PRIVATE_KEY;

      if (!clientEmail || !rawPrivateKey) {
        return new Response(JSON.stringify({
          error: "Cloudflare Worker environment variables missing. Please set FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY."
        }), {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders }
        });
      }

      // 1. Get or reuse OAuth2 Google Access Token
      const accessToken = await getGoogleOAuth2Token(clientEmail, rawPrivateKey);

      // 2. Fetch all registered subscriber device tokens from Firestore matching role and group isolation
      const tokens = await fetchSubscriberTokens(projectId, accessToken, senderId, targetGroup, targetRole, targetView);

      if (tokens.length === 0) {
        return new Response(JSON.stringify({ success: true, message: "No registered device tokens found.", delivered: 0 }), {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders }
        });
      }

      // 3. Dispatch multicast push via Google FCM HTTP v1 API
      const results = await Promise.allSettled(
        tokens.map((token) => sendFcmPush(projectId, accessToken, token, {
          title,
          body,
          url: notifUrl || "./index.html",
          targetView: targetView || "home",
          tag: tag || ("quill-" + Date.now())
        }))
      );

      const deliveredCount = results.filter(r => r.status === "fulfilled" && r.value && r.value.ok === true).length;
      const errors = results
        .filter(r => r.status === "rejected" || !r.value || r.value.ok !== true)
        .slice(0, 5)
        .map(r => r.status === "rejected" ? String(r.reason) : (r.value?.error || `HTTP ${r.value?.status}`));

      return new Response(JSON.stringify({
        success: true,
        totalSubscribers: tokens.length,
        delivered: deliveredCount,
        ...(errors.length > 0 ? { failedCount: tokens.length - deliveredCount, sampleErrors: errors } : {})
      }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });

    } catch (err) {
      return new Response(JSON.stringify({ error: err.message || "Push dispatch failed" }), {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }
  }
};

/**
 * Generates an OAuth2 JWT and exchanges it for a Google Access Token
 */
async function getGoogleOAuth2Token(clientEmail, privateKeyPem) {
  const now = Math.floor(Date.now() / 1000);
  if (cachedAccessToken && now < tokenExpiresAt - 60) {
    return cachedAccessToken;
  }

  const header = { alg: "RS256", typ: "JWT" };
  const claimSet = {
    iss: clientEmail,
    scope: "https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/datastore",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedClaim = base64UrlEncode(JSON.stringify(claimSet));
  const signatureInput = `${encodedHeader}.${encodedClaim}`;

  const binaryKey = pemToBinary(privateKeyPem);
  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    binaryKey,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    new TextEncoder().encode(signatureInput)
  );

  const jwt = `${signatureInput}.${base64UrlEncodeBytes(new Uint8Array(signature))}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google OAuth2 Token error: ${errText}`);
  }

  const data = await res.json();
  cachedAccessToken = data.access_token;
  tokenExpiresAt = now + (data.expires_in || 3600);
  return cachedAccessToken;
}

/**
 * Queries Firestore REST API for user device tokens in /users/{uid}/fcmTokens
 * Applies group isolation:
 * - If targetGroup is specified, students from other groups are filtered out.
 * - Teachers and Admins receive all group notifications.
 */
async function fetchSubscriberTokens(projectId, accessToken, excludeUserId, targetGroup, targetRole, targetView) {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery`;
  const query = {
    structuredQuery: {
      from: [{ collectionId: "fcmTokens", allDescendants: true }]
    }
  };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(query)
  });

  if (!res.ok) {
    return [];
  }

  const list = await res.json();
  const tokenSet = new Set();

  const isApprovalNotification = (targetView === "approvals" || targetRole === "teacher" || targetRole === "admin");
  const normalizedTargetRole = (targetRole || "").toLowerCase();

  for (const item of list) {
    const doc = item.document;
    if (!doc || !doc.fields) continue;
    
    const tokenVal = doc.fields.token?.stringValue;
    const userIdVal = doc.fields.userId?.stringValue;
    const userRole = (doc.fields.userRole?.stringValue || "student").toLowerCase();
    const tokenGroup = doc.fields.group?.stringValue || "grp1";
    const chatMuted = Boolean(doc.fields.chatMuted?.booleanValue);

    // 1. Don't send push notification to the author that created the item
    if (excludeUserId && userIdVal === excludeUserId) continue;

    // 1b. Respect chat mute preference for chat push notifications
    if (targetView === "chat" && chatMuted) continue;

    // 2. Strict Role & Approvals Filter:
    // If targetRole is "admin": ONLY admins receive it!
    if (normalizedTargetRole === "admin") {
      if (userRole !== "admin") continue;
    }
    // If targetView === "approvals" or targetRole === "teacher":
    // ONLY teachers and admins receive it! Students are STRICTLY excluded!
    else if (isApprovalNotification || normalizedTargetRole === "teacher") {
      if (userRole !== "teacher" && userRole !== "admin") {
        continue;
      }
    }

    // 3. Group isolation filter for students:
    // If targetGroup is provided (and not "all") and recipient is a student whose group differs, skip!
    // Teachers and Admins always receive notifications across all groups.
    if (targetGroup && targetGroup !== "all" && userRole === "student" && tokenGroup !== targetGroup) {
      continue;
    }

    if (tokenVal) {
      tokenSet.add(tokenVal);
    }
  }

  return Array.from(tokenSet);
}

/**
 * Sends a push notification to an individual device token using FCM HTTP v1
 */
async function sendFcmPush(projectId, accessToken, token, { title, body, url, targetView, tag }) {
  const fcmUrl = `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`;
  const isHttpsLink = (typeof url === "string" && url.startsWith("https://"));
  let iconBase = "https://dodch.github.io/Quill-Q";
  if (isHttpsLink) {
    try {
      const parsed = new URL(url);
      iconBase = parsed.origin + parsed.pathname.replace(/\/[^/]*$/, "");
    } catch (e) {}
  }

  const resolvedTag = tag || ("quill-" + Date.now());
  const payload = {
    message: {
      token: token,
      notification: {
        title: title,
        body: body || ""
      },
      data: {
        title: title,
        body: body || "",
        url: url || "./index.html",
        targetView: targetView || "home",
        tag: resolvedTag
      },
      webpush: {
        headers: {
          Urgency: "high"
        },
        notification: {
          title: title,
          body: body || "",
          icon: `${iconBase}/assets/icon-192.png`,
          badge: `${iconBase}/assets/favicon-32x32-light.png`,
          tag: resolvedTag,
          renotify: false
        },
        ...(isHttpsLink ? { fcm_options: { link: url } } : {})
      }
    }
  };

  const res = await fetch(fcmUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    return { ok: false, status: res.status, error: errText.slice(0, 300) };
  }
  return { ok: true, status: res.status };
}

function pemToBinary(pem) {
  const cleaned = String(pem || "")
    .replace(/\\r|\\n/g, "")
    .replace(/-----BEGIN[ A-Z_-]+-----/g, "")
    .replace(/-----END[ A-Z_-]+-----/g, "")
    .replace(/\s+/g, "");
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function base64UrlEncode(str) {
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlEncodeBytes(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function sanitizeOrigin(rawOrigin) {
  const fallback = "https://dodch.github.io/Quill-Q";
  if (!rawOrigin) return fallback;
  try {
    const parsed = new URL(rawOrigin);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      let cleanPath = parsed.pathname.replace(/\/+$/, "");
      if (parsed.hostname === "dodch.github.io" && !cleanPath.startsWith("/Quill-Q")) {
        cleanPath = "/Quill-Q" + cleanPath;
      }
      return `${parsed.origin}${cleanPath}`;
    }
  } catch (e) {}
  return fallback;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function findImageInBlocks(blocks) {
  if (!Array.isArray(blocks)) return null;
  for (const block of blocks) {
    if (!block || typeof block !== "object") continue;
    if (block.type === "image" && block.props && typeof block.props.url === "string" && block.props.url.trim()) {
      return block.props.url.trim();
    }
    if (Array.isArray(block.children) && block.children.length > 0) {
      const nested = findImageInBlocks(block.children);
      if (nested) return nested;
    }
  }
  return null;
}

function extractFirstImageUrl(rawContent, workerOrigin, appOrigin) {
  if (!rawContent) return null;
  try {
    const parsed = typeof rawContent === "string" ? JSON.parse(rawContent) : rawContent;
    let found = null;
    if (parsed && Array.isArray(parsed.pages)) {
      for (const page of parsed.pages) {
        found = findImageInBlocks(page?.blocks);
        if (found) break;
      }
    } else if (Array.isArray(parsed)) {
      found = findImageInBlocks(parsed);
    }
    if (!found) return null;
    if (found.startsWith("/media/")) return `${workerOrigin}${found}`;
    if (found.startsWith("/")) return `${appOrigin}${found}`;
    if (/^https?:\/\//i.test(found)) return found;
  } catch (e) {}
  return null;
}

async function handleSharePreview(url, env, workerOrigin) {
  const subjectId = url.searchParams.get("subject") || "";
  const classId = url.searchParams.get("class") || "";
  const docId = url.searchParams.get("docId") || "";
  const appOrigin = sanitizeOrigin(url.searchParams.get("origin"));

  const classParam = classId ? `&class=${encodeURIComponent(classId)}` : "";
  const targetUrl = docId && subjectId
    ? `${appOrigin}/editor.html?subject=${encodeURIComponent(subjectId)}${classParam}&docId=${encodeURIComponent(docId)}`
    : appOrigin;

  let docTitle = "Quill-Q Document";
  let docExcerpt = "Read this document on Quill-Q.";
  let firstImage = null;

  if (docId && subjectId && env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
    try {
      const projectId = env.FIREBASE_PROJECT_ID || "quill-q-dodch";
      const docPath = classId && classId !== "2ang-aff" ? `${classId}_${subjectId}` : subjectId;
      const accessToken = await getGoogleOAuth2Token(env.FIREBASE_CLIENT_EMAIL, env.FIREBASE_PRIVATE_KEY);
      const fsUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/subjects/${encodeURIComponent(docPath)}/documents/${encodeURIComponent(docId)}`;

      const fsRes = await fetch(fsUrl, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (fsRes.ok) {
        const fsJson = await fsRes.json();
        const fields = fsJson.fields || {};
        if (fields.title?.stringValue) docTitle = fields.title.stringValue;
        if (fields.excerpt?.stringValue) docExcerpt = fields.excerpt.stringValue;
        if (fields.content?.stringValue) {
          firstImage = extractFirstImageUrl(fields.content.stringValue, workerOrigin, appOrigin);
        }
      }
    } catch (err) {
      console.error("Share preview fetch error:", err);
    }
  }

  const imageUrl = firstImage || `${appOrigin}/assets/icon-512.png`;
  const twitterCard = firstImage ? "summary_large_image" : "summary";
  const safeTitle = escapeHtml(`${docTitle} – Quill-Q`);
  const safeDesc = escapeHtml(docExcerpt);
  const safeImg = escapeHtml(imageUrl);
  const safeTarget = escapeHtml(targetUrl);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <meta name="description" content="${safeDesc}" />
  <meta property="og:site_name" content="Quill-Q" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:description" content="${safeDesc}" />
  <meta property="og:image" content="${safeImg}" />
  <meta property="og:url" content="${escapeHtml(url.toString())}" />
  <meta name="twitter:card" content="${twitterCard}" />
  <meta name="twitter:title" content="${safeTitle}" />
  <meta name="twitter:description" content="${safeDesc}" />
  <meta name="twitter:image" content="${safeImg}" />
  <meta http-equiv="refresh" content="0;url=${safeTarget}" />
  <script>window.location.replace(${JSON.stringify(targetUrl)});</script>
</head>
<body style="font-family:system-ui,sans-serif;background:#161513;color:#e4dfd7;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;">
  <p>Opening <a href="${safeTarget}" style="color:#c7a048;">${escapeHtml(docTitle)}</a>…</p>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300"
    }
  });
}
