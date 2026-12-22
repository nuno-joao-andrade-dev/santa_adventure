const DEFAULT_LEADERBOARD = [
    { initials: 'SNT', score: 25000, biome: 5 },
    { initials: 'ELF', score: 18500, biome: 4 },
    { initials: 'COM', score: 14000, biome: 4 },
    { initials: 'BLZ', score: 11000, biome: 3 },
    { initials: 'FRT', score: 8500, biome: 3 },
    { initials: 'ICE', score: 6000, biome: 2 },
    { initials: 'BEL', score: 4200, biome: 2 },
    { initials: 'SNO', score: 2800, biome: 1 },
    { initials: 'TOY', score: 1500, biome: 1 },
    { initials: 'HO!', score: 800, biome: 1 },
];

/**
 * Sandbox-safe High Score & Leaderboard manager.
 * Uses Phaser's in-memory game.registry ONLY (zero localStorage/sessionStorage/indexedDB/cookies).
 * Emits the standardized Antigravity Arcade `game-over` iframe postMessage on Game Over.
 */
export class HighScoreManager {
    static ensureInitialized(registry) {
        if (!registry.get('leaderboards')) {
            registry.set('leaderboards', {
                CLASSIC: DEFAULT_LEADERBOARD.map((e) => ({ ...e })),
                TOUR: DEFAULT_LEADERBOARD.map((e) => ({ ...e })),
                SPRINT: DEFAULT_LEADERBOARD.map((e) => ({
                    ...e,
                    score: Math.round(e.score * 0.65),
                })),
            });
        }
        if (!registry.get('settings')) {
            registry.set('settings', {
                crt: true,
                muted: false,
                reducedMotion: false,
                highContrast: false,
                touchMode: 'joystick', // 'joystick' | 'drag'
                haptics: true,
            });
        }
    }

    static getLeaderboard(registry, modeId = 'CLASSIC') {
        HighScoreManager.ensureInitialized(registry);
        const boards = registry.get('leaderboards');
        return boards[modeId] || boards.CLASSIC;
    }

    static getTopScore(registry, modeId = 'CLASSIC') {
        const list = HighScoreManager.getLeaderboard(registry, modeId);
        return list.length > 0 ? list[0].score : 0;
    }

    static qualifiesForTop10(registry, modeId, score) {
        if (score <= 0) return false;
        const list = HighScoreManager.getLeaderboard(registry, modeId);
        return list.length < 10 || score > list[list.length - 1].score;
    }

    static submitScore(registry, modeId, initials, score, biome = 1) {
        HighScoreManager.ensureInitialized(registry);
        const boards = registry.get('leaderboards');
        const list = (boards[modeId] || boards.CLASSIC).slice();
        const cleanInitials = (initials || 'AAA').toUpperCase().slice(0, 3).padEnd(3, 'A');
        list.push({ initials: cleanInitials, score: Math.floor(score), biome });
        list.sort((a, b) => b.score - a.score);
        const trimmed = list.slice(0, 10);
        boards[modeId] = trimmed;
        registry.set('leaderboards', boards);
        return trimmed;
    }

    static computeGrade(score, accuracy) {
        if (score >= 35000 && accuracy >= 0.85) return { grade: 'S+', color: '#ff3b7f' };
        if (score >= 22000 && accuracy >= 0.72) return { grade: 'S', color: '#ffd700' };
        if (score >= 13000) return { grade: 'A', color: '#00e5ff' };
        if (score >= 6500) return { grade: 'B', color: '#7cfc00' };
        return { grade: 'C', color: '#ffffff' };
    }

    static postGameOver(score) {
        try {
            window.parent.postMessage(
                {
                    type: 'game-over',
                    score: Math.floor(score),
                },
                '*'
            );
        } catch {
            // Safely ignored when running standalone outside an iframe
        }
    }
}
