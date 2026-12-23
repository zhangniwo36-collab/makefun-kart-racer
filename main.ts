import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import { readdirSync, statSync, copyFileSync, mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAKEFUN_OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyDir(src: string, dest: string): void {
    if (!existsSync(dest)) mkdirSync(dest, { recursive: true });
    const entries = readdirSync(src, { withFileTypes: true });
    for (const entry of entries) {
        const srcPath = join(src, entry.name);
        const destPath = join(dest, entry.name);
        if (entry.isDirectory()) {
            copyDir(srcPath, destPath);
        } else {
            copyFileSync(srcPath, destPath);
        }
    }
}

function copyGameAndScreenshots(): void {
    const entryRoot = process.env.MAKEFUN_BOT_DIR || dirname(fileURLToPath(import.meta.url));
    const gameDest = join(MAKEFUN_OUTPUT_DIR, 'game');
    const screenshotsDest = join(MAKEFUN_OUTPUT_DIR, 'screenshots');
    copyDir(join(entryRoot, 'game'), gameDest);
    copyDir(join(entryRoot, 'screenshots'), screenshotsDest);
}

function writeDossier(): void {
    const caps = {
        text_max_bytes: 163840,
        screenshots: { max: 4, max_bytes: 262144 },
        game_max_files: 993,
        game_max_bytes: 50331648,
        game_path_max_bytes: 1000,
    };

    const dossierBytes = buildDossier(MAKEFUN_OUTPUT_DIR, caps);
    const dossierPath = join(MAKEFUN_OUTPUT_DIR, 'dossier.json');
    writeFileSync(dossierPath, Buffer.from(dossierBytes));
}

function main(): void {
    try {
        copyGameAndScreenshots();
        writeDossier();
        console.log(`Build complete. Output directory: ${MAKEFUN_OUTPUT_DIR}`);
    } catch (err) {
        if (err instanceof DossierError) {
            console.error(`Build failed: ${err.message}`);
            if (err.limit !== null) {
                console.error(`  Limit exceeded: ${err.limit}`);
            }
        } else {
            console.error(`Build error: ${(err as Error).message}`);
        }
        process.exit(1);
    }
}

main();