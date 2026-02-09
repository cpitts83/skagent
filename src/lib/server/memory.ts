import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DATA_DIR = join(process.cwd(), 'data');
const MEMORY_FILE = join(DATA_DIR, 'memory.json');
const HISTORY_FILE = join(DATA_DIR, 'history.json');

function ensureDataDir() {
	if (!existsSync(DATA_DIR)) {
		mkdirSync(DATA_DIR, { recursive: true });
	}
}

// --- Memory (key-value) ---

export interface MemoryStore {
	[key: string]: string;
}

export function loadMemory(): MemoryStore {
	ensureDataDir();
	if (!existsSync(MEMORY_FILE)) return {};
	try {
		return JSON.parse(readFileSync(MEMORY_FILE, 'utf-8'));
	} catch {
		return {};
	}
}

export function saveMemoryStore(memory: MemoryStore): void {
	ensureDataDir();
	writeFileSync(MEMORY_FILE, JSON.stringify(memory, null, 2));
}

export function getMemoryValue(key: string): string | undefined {
	return loadMemory()[key];
}

export function setMemoryValue(key: string, value: string): void {
	const mem = loadMemory();
	mem[key] = value;
	saveMemoryStore(mem);
}

export function deleteMemoryValue(key: string): boolean {
	const mem = loadMemory();
	if (!(key in mem)) return false;
	delete mem[key];
	saveMemoryStore(mem);
	return true;
}

// --- Conversation History ---

export interface Message {
	role: 'user' | 'assistant';
	content: string;
	toolCalls?: ToolCall[];
	thoughts?: string[];
	timestamp: number;
}

export interface ToolCall {
	tool: string;
	args: Record<string, string>;
	result: string;
}

export function loadHistory(): Message[] {
	ensureDataDir();
	if (!existsSync(HISTORY_FILE)) return [];
	try {
		return JSON.parse(readFileSync(HISTORY_FILE, 'utf-8'));
	} catch {
		return [];
	}
}

export function saveHistory(history: Message[]): void {
	ensureDataDir();
	writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
}

export function appendMessage(message: Message): void {
	const history = loadHistory();
	history.push(message);
	// Keep last 50 messages
	if (history.length > 50) {
		history.splice(0, history.length - 50);
	}
	saveHistory(history);
}

export function clearHistory(): void {
	saveHistory([]);
}
