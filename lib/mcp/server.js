import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { COLOR_THEMES } from '../githubHeatmapConfig';
import { loadPortfolio, updatePortfolio } from './store';

const text = (description) => z.string().trim().min(1).describe(description);
const url = (description) => z.url({ protocol: /^https?$/ }).describe(description);
const clearableUrl = (description) =>
    z.union([z.literal(''), z.url({ protocol: /^https?$/ })]).describe(`${description} Use "" for none.`);
const html = (description) =>
    text(`${description} Rendered as raw HTML: use simple tags such as <p>, <ul>, <li>, <strong>, <a>. Not Markdown.`);
const id = z.number().int().describe('Numeric ID, from portfolio_get');
const mediaFields = {
    static_file: clearableUrl('Public URL of an image or video.'),
    resourceType: z.enum(['image', 'video']).describe('Type of static_file. Defaults to image.'),
};

// Defaults live in `defaults`, not in the schemas: a schema default would also apply
// to partial updates and silently reset fields the caller never mentioned.
const KINDS = [
    {
        name: 'project',
        list: 'projects',
        required: {
            title: text('Project title'),
            techstack: z.array(z.string().trim().min(1)).min(1).describe('Technologies, e.g. ["React", "Node.js"]'),
            description: html('What the project is and what was done.'),
        },
        optional: {
            githubLink: clearableUrl('Source code URL.'),
            liveLink: clearableUrl('Live site URL.'),
            brief: z.boolean().describe('Show a "Brief" button that opens the Notion page in `describe`'),
            describe: z.string().trim().describe('ID of a public Notion page. Needed when brief is true.'),
            ...mediaFields,
        },
        defaults: { brief: false, describe: '', static_file: '', resourceType: '', githubLink: '', liveLink: '' },
    },
    {
        name: 'experience',
        list: 'experience',
        required: {
            role: text('Job title'),
            company: text('Company name. Consecutive entries with the same company are grouped.'),
            duration: text('Date range, e.g. "Jan 2024 - Present"'),
            description: html('Responsibilities and achievements.'),
        },
        optional: {
            weburl: clearableUrl('Company website.'),
            ...mediaFields,
        },
        defaults: { weburl: '', static_file: '', resourceType: '' },
    },
    {
        name: 'skill',
        list: 'skills',
        required: {
            name: text('Skill name'),
            imagelink: url('Icon image URL'),
            type: text('Category heading. Reuse one that already exists where possible (see portfolio_get).'),
        },
        optional: {},
        defaults: {},
    },
];

// The site calls JSON.parse on techstack, so it is stored as a JSON string.
// String() also covers entries the admin panel saved as an array of JSON fragments.
function parseTechstack(value) {
    try {
        return JSON.parse(String(value));
    } catch {
        return value;
    }
}

const toStored = (fields) =>
    fields.techstack ? { ...fields, techstack: JSON.stringify(fields.techstack) } : fields;
const toReadable = (item) =>
    item.techstack ? { ...item, techstack: parseTechstack(item.techstack) } : item;

function prepare(item) {
    if (item.brief && !item.describe) {
        throw new Error('brief is true but describe is empty. Provide the Notion page ID in describe.');
    }
    if (item.static_file && !item.resourceType) item.resourceType = 'image';
    return item;
}

function findIndex(data, kind, itemId) {
    const index = data[kind.list].findIndex((item) => item.id === itemId);
    if (index === -1) throw new Error(`No ${kind.name} has ID ${itemId}. Call portfolio_get for current IDs.`);
    return index;
}

const reply = (value) => ({ content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] });

const WRITE = { readOnlyHint: false, openWorldHint: false };

function registerKind(server, kind) {
    const { name, list, required, optional, defaults } = kind;

    server.registerTool(`portfolio_add_${name}`, {
        title: `Add ${name}`,
        description: `Add a ${name} to the end of the list on the live portfolio. Returns the saved entry with its ID.`,
        inputSchema: z.strictObject({ ...required, ...z.object(optional).partial().shape }),
        annotations: { ...WRITE, destructiveHint: false, idempotentHint: false },
    }, async (fields) => reply(await updatePortfolio((data) => {
        const newId = Math.max(Date.now(), ...data[list].map((item) => Number(item.id) + 1 || 0));
        const item = prepare({ id: newId, ...defaults, ...toStored(fields) });
        data[list].push(item);
        return { added: toReadable(item) };
    })));

    server.registerTool(`portfolio_update_${name}`, {
        title: `Update ${name}`,
        description: `Change a ${name} on the live portfolio. Send only the fields to change; the rest are kept. Returns the entry before and after.`,
        inputSchema: z.strictObject({ id, ...z.object({ ...required, ...optional }).partial().shape }),
        annotations: { ...WRITE, destructiveHint: true, idempotentHint: true },
    }, async ({ id: itemId, ...fields }) => {
        const changes = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
        if (Object.keys(changes).length === 0) throw new Error('Provide at least one field to change.');
        return reply(await updatePortfolio((data) => {
            const index = findIndex(data, kind, itemId);
            const before = data[list][index];
            const after = prepare({ ...before, ...toStored(changes) });
            data[list][index] = after;
            return { before: toReadable(before), after: toReadable(after) };
        }));
    });

    server.registerTool(`portfolio_delete_${name}`, {
        title: `Delete ${name}`,
        description: `Remove a ${name} from the live portfolio. Confirm with the user first. Returns the removed entry, so it can be added again. Uploaded media is kept.`,
        inputSchema: z.strictObject({ id }),
        annotations: { ...WRITE, destructiveHint: true, idempotentHint: false },
    }, async ({ id: itemId }) => reply(await updatePortfolio((data) => {
        const [removed] = data[list].splice(findIndex(data, kind, itemId), 1);
        return { deleted: toReadable(removed) };
    })));
}

export function createPortfolioServer() {
    const server = new McpServer(
        { name: 'portfolio-mcp-server', version: '1.0.0' },
        { instructions: 'Edits the content of a live portfolio website. Changes are public immediately. Call portfolio_get first for current content and IDs.' }
    );

    server.registerTool('portfolio_get', {
        title: 'Get portfolio',
        description: 'Read current portfolio content: projects, skills, experience, profile picture URL, resumeDocId and githubHeatmapTheme. Lists are in display order.',
        inputSchema: z.strictObject({
            section: z.enum(['projects', 'skills', 'experience', 'profile', 'resumeDocId', 'githubHeatmapTheme'])
                .optional().describe('Return only this section. Omit for everything.'),
        }),
        annotations: { readOnlyHint: true, openWorldHint: false },
    }, async ({ section }) => {
        const data = await loadPortfolio();
        data.projects = data.projects.map(toReadable);
        return reply(section ? { [section]: data[section] ?? null } : data);
    });

    KINDS.forEach((kind) => registerKind(server, kind));

    server.registerTool('portfolio_reorder', {
        title: 'Reorder a list',
        description: 'Set the display order of projects, skills or experience on the live portfolio.',
        inputSchema: z.strictObject({
            section: z.enum(['projects', 'skills', 'experience']),
            ids: z.array(id).describe('Every ID in the section exactly once, in the new order'),
        }),
        annotations: { ...WRITE, destructiveHint: false, idempotentHint: true },
    }, async ({ section, ids }) => reply(await updatePortfolio((data) => {
        const byId = new Map(data[section].map((item) => [item.id, item]));
        const complete = ids.length === data[section].length
            && new Set(ids).size === ids.length
            && ids.every((itemId) => byId.has(itemId));
        if (!complete) throw new Error(`ids must contain every ${section} ID exactly once. Call portfolio_get for current IDs.`);
        data[section] = ids.map((itemId) => byId.get(itemId));
        return { section, order: ids };
    })));

    server.registerTool('portfolio_set_resume', {
        title: 'Set resume',
        description: 'Point the live resume page at a different Google Drive file. The file must be shared publicly.',
        inputSchema: z.strictObject({
            docId: z.string().regex(/^[\w-]{10,}$/, 'Give only the file ID, not the full link')
                .describe('Google Drive file ID: the part after /d/ in its link'),
        }),
        annotations: { ...WRITE, destructiveHint: true, idempotentHint: true },
    }, async ({ docId }) => reply(await updatePortfolio((data) => {
        const before = data.resumeDocId ?? '';
        data.resumeDocId = docId;
        return { before, after: docId };
    })));

    server.registerTool('portfolio_set_heatmap_theme', {
        title: 'Set GitHub heatmap theme',
        description: 'Change the color theme of the GitHub contribution heatmap on the live portfolio.',
        inputSchema: z.strictObject({ theme: z.enum(Object.keys(COLOR_THEMES)) }),
        annotations: { ...WRITE, destructiveHint: true, idempotentHint: true },
    }, async ({ theme }) => reply(await updatePortfolio((data) => {
        const before = data.githubHeatmapTheme ?? 'ocean';
        data.githubHeatmapTheme = theme;
        return { before, after: theme };
    })));

    return server;
}
