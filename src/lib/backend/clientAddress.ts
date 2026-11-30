import "server-only";

import { CLIENT_ADDRESS_HEADER } from "@/constants/backend";
import { isIpAddress } from "@/lib/ip-address";

/**
 * The address the browser called from, as Cloudflare sets it in `CF-Connecting-IP`, if it is a
 * valid IPv4 or IPv6 address; otherwise null. Used only to count tries per address; never sent to
 * Django (ADR 0028), never logged and never stored.
 */
export function readClientAddress(headers: Headers): string | null {
  const value = headers.get(CLIENT_ADDRESS_HEADER)?.trim() ?? "";
  return isIpAddress(value) ? value : null;
}
