// Driver messages and nested causes can contain credentials. Only log fixed text.
export function databaseFailure(error) {
  const causes = new Set([error]);
  for (const e of causes) {
    if (e?.cause) causes.add(e.cause);
    for (const server of e?.reason?.servers?.values?.() ?? [])
      if (server.error) causes.add(server.error);
  }
  const has = (pattern) =>
    [...causes].some((e) =>
      pattern.test([e?.name, e?.code, e?.message].join(" ")),
    );
  const code = (n) => [...causes].some((e) => e?.code === n);
  if (code(18) || has(/authentication failed|bad auth|auth failed/i))
    return "AUTH: Check Atlas database credentials, URI encoding and authSource=admin.";
  if (code(13) || has(/not authorized|unauthorized/i))
    return "PERMISSION: Check readWrite on the application database and cluster access.";
  if (has(/MongoParseError|MongoInvalidArgumentError|URIError|invalid scheme/i))
    return "URI: Check MongoDB URI syntax and percent-encode credentials.";
  if (has(/ENOTFOUND|ENODATA|EAI_AGAIN|querySrv|queryTxt/i))
    return "DNS: Check the cluster address and SRV resolution.";
  if (has(/TLS|SSL|CERTIFICATE/i))
    return "TLS: Check certificate trust and Atlas network access.";
  if (has(/ServerSelectionError|NetworkError|Timeout|ECONN|ETIMEDOUT/i))
    return "NETWORK: Check cluster availability and Atlas IP access for Render outbound ranges.";
  if (code(11000)) return "DUPLICATE: Check existing seed IDs and demo email.";
  if (has(/ValidationError/))
    return "VALIDATION: Check seed fields against the schema.";
  const number = Number.isSafeInteger(error?.code) ? error.code : "unknown";
  return "Unexpected database error. Driver code: " + number;
}
