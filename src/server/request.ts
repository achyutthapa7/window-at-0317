import "server-only";
import { headers } from "next/headers";
import { clientIp } from "@/server/abuse/clientIp";
import { requesterHash } from "@/server/abuse/hashing";

/** Hashed requester for the current request (never the IP itself). */
export async function currentRequester(): Promise<{ hash: string; ip: string }> {
  const ip = clientIp(await headers());
  return { hash: requesterHash(ip), ip };
}
