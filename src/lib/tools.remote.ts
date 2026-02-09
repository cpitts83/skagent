import * as v from 'valibot';
import { query, command } from '$app/server';
import { loadMemory, setMemoryValue, deleteMemoryValue } from '$lib/server/memory';
import { execSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { platform, hostname, cpus, totalmem, freemem, uptime } from 'node:os';

// --- QUERY TOOLS ---

export const getSystemInfo = query(async () => {
	return {
		tool: 'getSystemInfo',
		platform: platform(),
		hostname: hostname(),
		cpus: cpus().length,
		cpuModel: cpus()[0]?.model ?? 'unknown',
		totalMemory: `${(totalmem() / 1073741824).toFixed(1)} GB`,
		freeMemory: `${(freemem() / 1073741824).toFixed(1)} GB`,
		uptime: `${(uptime() / 3600).toFixed(1)} hours`,
		nodeVersion: process.version
	};
});

export const getCurrentTime = query(async () => {
	const now = new Date();
	return {
		tool: 'getCurrentTime',
		iso: now.toISOString(),
		local: now.toLocaleString(),
		timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
		unix: now.getTime()
	};
});

export const getMemory = query(async () => {
	const memory = loadMemory();
	return {
		tool: 'getMemory',
		entries: Object.entries(memory).map(([key, value]) => ({ key, value })),
		count: Object.keys(memory).length
	};
});

// --- COMMAND TOOLS ---

export const runCommand = command(
	v.object({ cmd: v.string() }),
	async ({ cmd }) => {
		// Basic safety: block destructive commands
		const blocked = ['rm -rf /', 'mkfs', 'dd if=', ':(){', 'fork bomb'];
		if (blocked.some((b) => cmd.includes(b))) {
			return { tool: 'runCommand', cmd, exitCode: 1, stdout: '', stderr: 'Command blocked for safety' };
		}
		try {
			const stdout = execSync(cmd, {
				timeout: 10000,
				maxBuffer: 1024 * 512,
				encoding: 'utf-8',
				cwd: process.cwd()
			});
			return { tool: 'runCommand', cmd, exitCode: 0, stdout: stdout.trim(), stderr: '' };
		} catch (err: unknown) {
			const e = err as { stdout?: string; stderr?: string; status?: number };
			return {
				tool: 'runCommand',
				cmd,
				exitCode: e.status ?? 1,
				stdout: (e.stdout ?? '').trim(),
				stderr: (e.stderr ?? '').trim()
			};
		}
	}
);

export const readFile = command(
	v.object({ path: v.string() }),
	async ({ path }) => {
		try {
			const stat = statSync(path);
			if (stat.isDirectory()) {
				const entries = readdirSync(path, { withFileTypes: true }).map((e) => ({
					name: e.name,
					isDir: e.isDirectory()
				}));
				return { tool: 'readFile', path, type: 'directory', entries };
			}
			if (stat.size > 100_000) {
				return { tool: 'readFile', path, type: 'file', error: 'File too large (>100KB)' };
			}
			const content = readFileSync(path, 'utf-8');
			return { tool: 'readFile', path, type: 'file', content, size: stat.size };
		} catch (err: unknown) {
			return { tool: 'readFile', path, type: 'error', error: (err as Error).message };
		}
	}
);

export const saveMemory = command(
	v.object({ key: v.string(), value: v.string() }),
	async ({ key, value }) => {
		setMemoryValue(key, value);
		return { tool: 'saveMemory', key, value, success: true };
	}
);

export const deleteMemory = command(
	v.object({ key: v.string() }),
	async ({ key }) => {
		const deleted = deleteMemoryValue(key);
		return { tool: 'deleteMemory', key, deleted };
	}
);
