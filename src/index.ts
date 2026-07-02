import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import fetch from 'node-fetch';
import { load } from 'cheerio';

const BASE_URL = 'https://bni.de';

const COMMON_MISSING_PROFESSIONS = [
  'KI-Berater / AI Consultant',
  'Datenschutzbeauftragter (DSGVO)',
  'SaaS-Anbieter / Software',
  'Unternehmensberater',
  'Personalvermittler / Headhunter',
  'Nachfolgeberater',
  'Exportberater',
  'Franchise-Berater',
  'Podcast-/Videomarketing',
  '3D-Druck / Fertigung',
  'Physiotherapeut',
  'Immobilienmakler',
  'Rechtsanwalt',
  'Steuerberater',
  'Finanzberater',
];

interface BniMember {
  name: string;
  encryptedMemberId: string;
  chapter: string;
  region: string;
  city: string;
  district: string;
  profession: string;
  company: string;
  profileUrl: string;
}

interface BniMemberDetail extends BniMember {
  phone?: string;
  email?: string;
  website?: string;
  bio?: string;
}

async function searchMembers(params: {
  keywords?: string;
  city?: string;
}): Promise<BniMember[]> {
  // Build inner parameters string
  const innerParams = new URLSearchParams();
  innerParams.set('countryIds', '5723,5768');
  innerParams.set('keywords', params.keywords ?? '');
  if (params.city) innerParams.set('city', params.city);
  innerParams.set('submit', '');

  // Build outer body
  const body = new URLSearchParams();
  body.set('parameters', innerParams.toString());
  body.set('languages[availableLanguages][0][type]', 'published');
  body.set('languages[availableLanguages][0][url]', 'http://bni.de/de/memberlist');
  body.set('languages[availableLanguages][0][descriptionKey]', 'Deutsch');
  body.set('languages[availableLanguages][0][id]', '18');
  body.set('languages[availableLanguages][0][localeCode]', 'de');
  body.set('languages[activeLanguage][id]', '18');
  body.set('languages[activeLanguage][localeCode]', 'de');
  body.set('languages[activeLanguage][descriptionKey]', 'Deutsch');
  body.set('languages[activeLanguage][cookieBotCode]', 'de');
  body.set('cmsv3', 'true');
  body.set('website_type', '1');
  body.set('website_id', '7198');
  body.set('pageMode', 'Live_Site');

  const res = await fetch(`${BASE_URL}/bnicms/v3/frontend/memberlist/display`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'X-Requested-With': 'XMLHttpRequest',
      'Referer': `${BASE_URL}/de/memberlist`,
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error(`BNI API Fehler: ${res.status} ${res.statusText}`);
  }

  const html = await res.text();
  const $ = load(html);
  const members: BniMember[] = [];
  const seen = new Set<string>();

  $('table tr, tbody tr').each((_: number, row: any) => {
    const cells = $(row).find('td');
    if (cells.length < 6) return;

    // td index 1: name link
    const nameLink = $(cells[1]).find('a');
    if (!nameLink.length) return;

    const name = nameLink.text().trim();
    if (!name || seen.has(name)) return;
    seen.add(name);

    const href = nameLink.attr('href') ?? '';
    const idMatch = href.match(/encryptedMemberId=([^&]+)/);
    const encryptedMemberId = idMatch ? decodeURIComponent(idMatch[1]) : '';

    // td 2: chapter - region
    const chapterFull = $(cells[2]).text().trim();
    const dashIdx = chapterFull.indexOf(' - ');
    const chapter = dashIdx > -1 ? chapterFull.substring(0, dashIdx).trim() : chapterFull;
    const region = dashIdx > -1 ? chapterFull.substring(dashIdx + 3).trim() : '';

    // td 3: city
    const city = $(cells[3]).text().trim();

    // td 7: district (Kreis/Bezirk)
    const district = $(cells[7] ?? cells[cells.length - 3])?.text().trim() ?? '';

    // td 8: profession
    const profession = $(cells[8] ?? cells[cells.length - 2])?.text().trim() ?? '';

    // td 9: company
    const company = $(cells[9] ?? cells[cells.length - 1])?.text().trim() ?? '';

    members.push({
      name,
      encryptedMemberId,
      chapter,
      region,
      city,
      district,
      profession,
      company,
      profileUrl: `${BASE_URL}/de/memberdetails?encryptedMemberId=${encodeURIComponent(encryptedMemberId)}&name=${encodeURIComponent(name)}`,
    });
  });

  return members;
}

async function getMemberDetail(encryptedMemberId: string, name: string): Promise<BniMemberDetail | null> {
  const url = `${BASE_URL}/de/memberdetails?encryptedMemberId=${encodeURIComponent(encryptedMemberId)}&name=${encodeURIComponent(name)}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Referer': `${BASE_URL}/de/memberlist`,
    },
  });

  if (!res.ok) return null;

  const html = await res.text();
  const $ = load(html);

  const getText = (selector: string): string => $(selector).first().text().trim();

  const phone =
    $("a[href^='tel:']").first().attr('href')?.replace('tel:', '') ??
    getText('.phone') ??
    undefined;

  const email =
    $("a[href^='mailto:']").first().attr('href')?.replace('mailto:', '') ??
    undefined;

  let website: string | undefined;
  $("a[href^='http']").each((_: number, el: any) => {
    const href = $(el).attr('href') ?? '';
    if (!href.includes('bni.de') && !href.includes('facebook') && !href.includes('linkedin') && !website) {
      website = href;
    }
  });

  const bio =
    getText('.member-description') ||
    getText('.bio') ||
    getText('.about-me') ||
    undefined;

  const pageTitle = $('h1').first().text().trim() || $('h2').first().text().trim();

  return {
    name: pageTitle || name,
    encryptedMemberId,
    chapter: getText('.chapter-name') || getText('.chapter'),
    region: '',
    city: getText('.city') || getText('.location'),
    district: '',
    profession: getText('.profession') || getText('.specialty') || getText('.beruf'),
    company: getText('.company-name') || getText('.firma'),
    profileUrl: url,
    phone: phone || undefined,
    email: email || undefined,
    website: website || undefined,
    bio: bio || undefined,
  };
}

// ── MCP Server ──────────────────────────────────────────────────────────────

const server = new Server(
  { name: 'bni-mcp', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'bni_search',
      description: 'Sucht BNI-Mitglieder in Deutschland & Österreich aus dem öffentlichen Verzeichnis. Max. 250 Ergebnisse — Filter nutzen für genauere Suche.',
      inputSchema: {
        type: 'object',
        properties: {
          keywords: {
            type: 'string',
            description: 'Suchbegriff: Name, Beruf, Firma oder Fachgebiet (z.B. "Marketing", "Steuerberater", "IT")',
          },
          city: {
            type: 'string',
            description: 'Filterung nach Stadt (z.B. "Trier", "Frankfurt", "Wien")',
          },
          chapter: {
            type: 'string',
            description: 'Filterung nach Chapter-Name (wird als Keyword verwendet, z.B. "Am Wasserfall")',
          },
        },
      },
    },
    {
      name: 'bni_member_detail',
      description: 'Ruft das vollständige Profil eines BNI-Mitglieds ab, inkl. Telefon, E-Mail und Website (wenn öffentlich hinterlegt).',
      inputSchema: {
        type: 'object',
        properties: {
          encryptedMemberId: {
            type: 'string',
            description: 'Die verschlüsselte Mitglieds-ID aus bni_search-Ergebnissen',
          },
          name: {
            type: 'string',
            description: 'Name des Mitglieds (für die Profil-URL benötigt)',
          },
        },
        required: ['encryptedMemberId', 'name'],
      },
    },
    {
      name: 'bni_chapter_gaps',
      description: 'Analysiert ein BNI-Chapter: listet alle vorhandenen Branchen mit Anzahl auf und identifiziert typisch fehlende Branchen (Whitespace-Analyse).',
      inputSchema: {
        type: 'object',
        properties: {
          chapterName: {
            type: 'string',
            description: 'Name des Chapters (z.B. "Am Wasserfall", "Römer Trier")',
          },
        },
        required: ['chapterName'],
      },
    },
    {
      name: 'bni_enrich_member',
      description: 'Generiert LinkedIn-Such-URLs und Web-Suchanfragen, um weitere Informationen zu einem BNI-Mitglied zu finden (keine externen Requests).',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Vollständiger Name des Mitglieds' },
          company: { type: 'string', description: 'Firmenname' },
          city: { type: 'string', description: 'Stadt' },
          profession: { type: 'string', description: 'Beruf oder Fachgebiet' },
        },
        required: ['name'],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === 'bni_search') {
      const { keywords, city, chapter } = args as {
        keywords?: string;
        city?: string;
        chapter?: string;
      };

      const searchKeywords = [keywords, chapter].filter(Boolean).join(' ');
      const members = await searchMembers({ keywords: searchKeywords, city });

      if (members.length === 0) {
        return { content: [{ type: 'text', text: 'Keine Mitglieder gefunden. Andere Suchbegriffe versuchen.' }] };
      }

      const text = members
        .map(
          (m, i) =>
            `${i + 1}. **${m.name}** | ${m.company}\n   Branche: ${m.profession}\n   Chapter: ${m.chapter}${m.region ? ` - ${m.region}` : ''}\n   Stadt: ${m.city}${m.district ? ` (${m.district})` : ''}\n   ID: ${m.encryptedMemberId}`
        )
        .join('\n\n');

      return {
        content: [
          {
            type: 'text',
            text: `**${members.length} Mitglieder gefunden** (max. 250 pro Suche)\n\n${text}`,
          },
        ],
      };
    }

    if (name === 'bni_member_detail') {
      const { encryptedMemberId, name: memberName } = args as {
        encryptedMemberId: string;
        name: string;
      };

      const detail = await getMemberDetail(encryptedMemberId, memberName);
      if (!detail) {
        return { content: [{ type: 'text', text: 'Profil nicht gefunden.' }] };
      }

      const lines = [
        `**${detail.name}**`,
        detail.company ? `Firma: ${detail.company}` : null,
        detail.profession ? `Branche: ${detail.profession}` : null,
        detail.chapter ? `Chapter: ${detail.chapter}` : null,
        detail.city ? `Stadt: ${detail.city}` : null,
        detail.phone ? `Telefon: ${detail.phone}` : null,
        detail.email ? `E-Mail: ${detail.email}` : null,
        detail.website ? `Website: ${detail.website}` : null,
        detail.bio ? `\nBio: ${detail.bio}` : null,
        `\nProfil: ${detail.profileUrl}`,
      ].filter(Boolean);

      return { content: [{ type: 'text', text: lines.join('\n') }] };
    }

    if (name === 'bni_chapter_gaps') {
      const { chapterName } = args as { chapterName: string };

      const members = await searchMembers({ keywords: chapterName });

      // Filter to chapter members
      const chapterMembers = members.filter(
        (m) =>
          m.chapter.toLowerCase().includes(chapterName.toLowerCase()) ||
          m.region.toLowerCase().includes(chapterName.toLowerCase())
      );

      const useMembers = chapterMembers.length > 0 ? chapterMembers : members;

      if (useMembers.length === 0) {
        return {
          content: [{ type: 'text', text: `Keine Mitglieder für Chapter "${chapterName}" gefunden.` }],
        };
      }

      const professionCounts = new Map<string, number>();
      for (const m of useMembers) {
        if (!m.profession) continue;
        const prof = m.profession.includes('>')
          ? m.profession.split('>').pop()?.trim() ?? m.profession
          : m.profession;
        professionCounts.set(prof, (professionCounts.get(prof) ?? 0) + 1);
      }

      const sorted = [...professionCounts.entries()].sort((a, b) => b[1] - a[1]);
      const existingProfs = new Set([...professionCounts.keys()].map((p) => p.toLowerCase()));

      const missing = COMMON_MISSING_PROFESSIONS.filter(
        (p) => !existingProfs.has(p.toLowerCase())
      );

      const profList = sorted.map(([p, c]) => `  - ${p} (${c}x)`).join('\n');
      const missingList = missing.map((p) => `  - ${p}`).join('\n');

      return {
        content: [
          {
            type: 'text',
            text: [
              `**Chapter: ${chapterName}** — ${useMembers.length} Mitglieder`,
              `\n**Vorhandene Branchen:**\n${profList || '  (keine Daten)'}`,
              `\n**Typisch fehlende Branchen (Whitespace-Potenzial):**\n${missingList || '  (keine fehlenden gefunden)'}`,
            ].join('\n'),
          },
        ],
      };
    }

    if (name === 'bni_enrich_member') {
      const { name: memberName, company, city, profession } = args as {
        name: string;
        company?: string;
        city?: string;
        profession?: string;
      };

      const linkedinUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(memberName + (company ? ' ' + company : ''))}`;
      const googleQuery = `"${memberName}"${company ? ` "${company}"` : ''}${city ? ` ${city}` : ''} site:linkedin.com OR email`;

      const queries = [
        `"${memberName}"${company ? ` "${company}"` : ''} Kontakt`,
        `"${memberName}" ${city ?? ''} ${profession ?? ''} LinkedIn`.trim(),
        company ? `${company} Impressum E-Mail` : `"${memberName}" Impressum`,
      ];

      return {
        content: [
          {
            type: 'text',
            text: [
              `**Anreicherung: ${memberName}**`,
              company ? `Firma: ${company}` : null,
              city ? `Stadt: ${city}` : null,
              profession ? `Beruf: ${profession}` : null,
              `\nLinkedIn-Suche: ${linkedinUrl}`,
              `\nGoogle-Query: ${googleQuery}`,
              `\nEmpfohlene Suchanfragen:`,
              ...queries.map((q) => `  - ${q}`),
            ].filter(Boolean).join('\n'),
          },
        ],
      };
    }

    return { content: [{ type: 'text', text: `Unbekanntes Tool: ${name}` }] };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { content: [{ type: 'text', text: `Fehler: ${msg}` }], isError: true };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
