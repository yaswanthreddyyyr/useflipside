import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Signed-in, auth and dev routes have nothing for crawlers.
// /login and /demand are deliberately NOT listed: they carry a noindex tag, and crawlers must be allowed
// to fetch a page to see it. Blocking them here would let their bare URLs get indexed from inbound links.
const PRIVATE = ["/matches", "/connections", "/request", "/api/", "/auth/", "/dev/"];

// AI search and answer crawlers, named explicitly so the intent is clear to anyone reading this file.
const AI_AGENTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_AGENTS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
