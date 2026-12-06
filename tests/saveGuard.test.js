import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// Load the save-guard helpers exactly as shipped in the live minified bundle.
const min = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '..', 'arcade-world.bundle.min.js'),
  'utf8',
);
const start = min.indexOf('function safeText(');
const end = min.indexOf('function defaultSave(');
const ctx = {
  TILES: new Array(24).fill({}),
  state: { players: [] },
  location: {
    href: 'https://laurandreea10.github.io/ARCADE-WORLD/',
    origin: 'https://laurandreea10.github.io',
  },
};
vm.runInNewContext(min.slice(start, end), ctx);

describe('save guard (#sync= / import XSS regression)', () => {
  const evil = '<img src=x onerror="alert(1)">';
  it('escapes quotes in safeText', () => {
    expect(ctx.safeText(`"'<>&\``)).toBe('&quot;&#39;&lt;&gt;&amp;&#96;');
  });
  it('strips markup characters from imported player fields', () => {
    const p = ctx.sanitizePlayer(
      {
        name: evil,
        avatar: evil,
        color: 'red" onclick="x',
        coins: 'abc',
        xp: 9e99,
        history: [{ result: evil }],
      },
      0,
    );
    expect(p.name).not.toMatch(/[<>"'&]/);
    expect(p.avatar).not.toMatch(/[<>"']/);
    expect(p.color).toBeUndefined();
    expect(p.coins).toBe(120);
    expect(p.xp).toBe(1e7);
    expect(JSON.stringify(p.history)).not.toMatch(/[<>]/);
  });
  it('drops prototype keys and clamps counts', () => {
    const p = ctx.sanitizePlayer(
      JSON.parse('{"__proto__":{"polluted":1},"position":999,"level":-5}'),
      1,
    );
    expect(p.polluted).toBeUndefined();
    expect(p.position).toBe(23);
    expect(p.level).toBe(1);
    ctx.awApplySave({ players: [{}, {}, {}, {}, {}, {}], multiplayerCount: 'x', activePlayer: 99 });
    expect(ctx.state.players.length).toBe(4);
    expect(ctx.state.multiplayerCount).toBe(4);
    expect(ctx.state.activePlayer).toBe(3);
  });
  it('clamps bridge rewards', () => {
    expect(ctx.awClamp(-100000)).toBe(0);
    expect(ctx.awClamp(1e9)).toBe(500);
    expect(ctx.awClamp('abc')).toBe(0);
  });
});
