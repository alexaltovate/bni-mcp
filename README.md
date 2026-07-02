# BNI MCP Server

**[English below]**

MCP-Server für die öffentliche BNI-Mitgliedersuche in Deutschland & Österreich. Verbinde Claude mit dem BNI-Verzeichnis und nutze KI für Prospecting, Chapter-Analyse und Gastbesuch-Vorbereitung.

---

## Was es kann

| Tool | Beschreibung |
|------|-------------|
| `bni_search` | Mitglieder suchen nach Keyword, Stadt, Chapter |
| `bni_member_detail` | Vollprofil abrufen (Telefon, E-Mail, Website) |
| `bni_chapter_gaps` | Whitespace-Analyse: welche Branchen fehlen im Chapter? |
| `bni_enrich_member` | LinkedIn-URLs & Suchqueries für Anreicherung generieren |

**Mitgelieferte Skills:**
- `bni-prospecting` — SaaS/Produkt eingeben → passende BNI-Member + fertiger 1:1-Pitch
- `bni-chapter-prep` — Gastbesuch-Briefing mit Top-Kontakten & Gesprächseinstiegen

---

## Installation

### Voraussetzungen
- [Node.js](https://nodejs.org/) 18+
- [Claude Code](https://claude.ai/code) CLI

### Schritt 1: Repo klonen & bauen

```bash
git clone https://github.com/alexaltovate/bni-mcp.git
cd bni-mcp
npm install
npm run build
```

### Schritt 2: In Claude Code registrieren

```bash
claude mcp add bni node /absoluter/pfad/zu/bni-mcp/dist/index.js
```

Oder manuell in `~/.claude/claude.json`:

```json
{
  "mcpServers": {
    "bni": {
      "command": "node",
      "args": ["/absoluter/pfad/zu/bni-mcp/dist/index.js"]
    }
  }
}
```

### Schritt 3: Skills installieren (optional)

```bash
npx skills add alexaltovate/bni-mcp
```

---

## Beispiel-Prompts

```
Finde alle Marketing-Berater in BNI-Chapters rund um Trier.
```

```
Analysiere das Chapter "Am Wasserfall" — welche Branchen fehlen?
```

```
Ich vermarkte eine SaaS-Lösung für Handwerksbetriebe. 
Welche BNI-Mitglieder passen als 1:1-Partner?
```

```
Bereite mich auf einen Gastbesuch beim Chapter Römer Trier vor.
```

---

## Hinweise

- Nutzt ausschließlich das **öffentliche** BNI-Verzeichnis unter [bni.de/de/mitgliedfinden](https://bni.de/de/mitgliedfinden) — kein Login erforderlich
- Max. **250 Ergebnisse** pro Suche — bei breiten Anfragen nach Stadt oder Region filtern
- Bitte respektiere die Privatsphäre der Mitglieder: die Daten sind für Networking-Zwecke, nicht für Massen-Outreach

---

---

## English

MCP server for the public BNI member directory in Germany & Austria. Connect Claude to BNI member data for prospecting, chapter analysis, and visit preparation.

### Tools

| Tool | Description |
|------|-------------|
| `bni_search` | Search members by keyword, city, chapter |
| `bni_member_detail` | Get full profile (phone, email, website if public) |
| `bni_chapter_gaps` | Whitespace analysis: which professions are missing? |
| `bni_enrich_member` | Generate LinkedIn URLs & search queries for enrichment |

### Quick Start

```bash
git clone https://github.com/alexaltovate/bni-mcp.git
cd bni-mcp
npm install && npm run build
claude mcp add bni node /path/to/bni-mcp/dist/index.js
```

### Example Prompts

```
Find all IT consultants in BNI chapters near Munich.
```

```
Analyze chapter "Frankfurt Römer" — which professions are missing?
```

```
I'm selling a SaaS product for dental practices. 
Which BNI members would be good 1:1 partners?
```

---

## License

MIT — Built by [Alexander Buchmann](https://altovate.de) / [Altovate GmbH](https://altovate.de)

Contributions welcome — PRs for additional country support (Switzerland, Netherlands, etc.) are especially appreciated.
