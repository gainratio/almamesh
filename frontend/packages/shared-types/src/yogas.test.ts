import { describe, expect, it } from 'vitest';
import { groupYogas, isYogaCancelled, type GroupableYoga } from './yogas';

function yoga(name: string, rest: Partial<GroupableYoga> = {}): GroupableYoga & { name: string } {
  return { name, category: 'special', nature: 'supportive', ...rest };
}

const names = (yogas: readonly GroupableYoga[]): [string, string[]][] =>
  groupYogas(yogas as readonly (GroupableYoga & { name: string })[]).map(({ group, yogas: list }) => [
    group,
    list.map(({ name }) => name),
  ]);

describe('groupYogas', () => {
  it('puts difficult yogas under their own heading and the shape of the chart last', () => {
    const chart = [
      yoga('Pasha', { category: 'nabhasa', nature: 'mixed' }),
      yoga('Kemadruma', { nature: 'challenging' }),
      yoga('Raja'),
      yoga('Vesi', { nature: 'mixed' }),
    ];
    expect(names(chart)).toEqual([
      ['main', ['Raja', 'Vesi']],
      ['care', ['Kemadruma']],
      ['shape', ['Pasha']],
    ]);
  });

  it('keeps the order the engine chose inside a group', () => {
    expect(names([yoga('B'), yoga('A'), yoga('C')])).toEqual([['main', ['B', 'A', 'C']]]);
  });

  it('has no heading for a group with nothing in it', () => {
    expect(names([yoga('Kemadruma', { nature: 'challenging' })])).toEqual([['care', ['Kemadruma']]]);
    expect(names([])).toEqual([]);
  });

  it('calls a difficult overall shape a shape, not a pattern on its own', () => {
    expect(names([yoga('Hala', { category: 'nabhasa', nature: 'challenging' })])).toEqual([
      ['shape', ['Hala']],
    ]);
  });

  it('reads a chart saved before yogas had a nature: its "dosha" yogas are the difficult ones', () => {
    const old = [yoga('Raja', { nature: undefined }), yoga('Kemadruma', { nature: undefined, category: 'dosha' })];
    expect(names(old)).toEqual([
      ['main', ['Raja']],
      ['care', ['Kemadruma']],
    ]);
  });
});

describe('isYogaCancelled', () => {
  it('is true only when something cancels the yoga outright', () => {
    expect(isYogaCancelled(yoga('a', { cancellations: [{ effect: 'softens' }, { effect: 'cancels' }] }))).toBe(true);
    expect(isYogaCancelled(yoga('a', { cancellations: [{ effect: 'softens' }] }))).toBe(false);
    expect(isYogaCancelled(yoga('a', { cancellations: [] }))).toBe(false);
    expect(isYogaCancelled(yoga('a'))).toBe(false);
  });
});
