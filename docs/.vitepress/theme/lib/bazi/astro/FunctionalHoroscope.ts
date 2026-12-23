import { InteractionTypeKey, PILLAR_KEYS, PILLAR_NAME_KEYS, PillarKey, ShenShaKey, TenGodKey } from '../data';
import {
  BaziHoroscope,
  HoroscopePillar,
  HoroscopeScope,
  IFunctionalHoroscope,
  Interaction,
  StartYunInfo,
} from '../data/types';
import { InteractionTypeName, PillarName, ShenShaName, TenGodName, kot } from '../i18n';
import { serialize } from '../utils';
import { registerContextClass } from './context';

export type { IFunctionalHoroscope };

const resolveNatalPillarKey = (pillar: PillarKey | PillarName): PillarKey => {
  if ((PILLAR_KEYS as readonly string[]).includes(pillar as string)) {
    return pillar as PillarKey;
  }
  const nameKey = kot(pillar as string, 'Pillar');
  const idx = (PILLAR_NAME_KEYS as readonly string[]).indexOf(nameKey);
  if (idx >= 0) {
    return PILLAR_KEYS[idx];
  }
  throw new Error('invalid pillar.');
};

export class FunctionalHoroscope implements IFunctionalHoroscope {
  solarDate: string;
  lunarDate: string;
  nominalAge: number;
  age: number;
  isStarted: boolean;
  startYun: StartYunInfo;
  decadal: HoroscopePillar;
  agePillar: HoroscopePillar;
  yearly: HoroscopePillar;
  monthly: HoroscopePillar;
  daily: HoroscopePillar;
  hourly: HoroscopePillar;
  interactions: Interaction[];

  constructor(data: BaziHoroscope) {
    this.solarDate = data.solarDate;
    this.lunarDate = data.lunarDate;
    this.nominalAge = data.nominalAge;
    this.age = data.age;
    this.isStarted = data.isStarted;
    this.startYun = data.startYun;
    this.decadal = data.decadal;
    this.agePillar = data.agePillar;
    this.yearly = data.yearly;
    this.monthly = data.monthly;
    this.daily = data.daily;
    this.hourly = data.hourly;
    this.interactions = data.interactions;
  }

  toJSON = (): BaziHoroscope => serialize<BaziHoroscope>(this);

  scopePillar = (scope: HoroscopeScope): HoroscopePillar => {
    switch (scope) {
      case 'decadal':
        return this.decadal;
      case 'turn':
        return this.agePillar;
      case 'yearly':
        return this.yearly;
      case 'monthly':
        return this.monthly;
      case 'daily':
        return this.daily;
      case 'hourly':
        return this.hourly;
      default:
        throw new Error('invalid horoscope scope.');
    }
  };

  private _getScopePillars = (scope?: HoroscopeScope): HoroscopePillar[] => {
    if (scope) {
      return [this.scopePillar(scope)];
    }
    return [this.decadal, this.agePillar, this.yearly, this.monthly, this.daily, this.hourly];
  };

  hasShenSha = (names: ShenShaName | ShenShaName[], scope?: HoroscopeScope): boolean => {
    const list = Array.isArray(names) ? names : [names];
    const pillars = this._getScopePillars(scope);
    const allKeys = new Set<ShenShaKey>();
    for (const p of pillars) {
      p.shenSha.forEach((s) => allKeys.add(s.key));
    }
    return list.every((n) => allKeys.has(kot<ShenShaKey>(n, 'ShenSha')));
  };

  hasTenGod = (
    names: TenGodName | TenGodName[],
    scope?: HoroscopeScope,
    includeHidden: boolean = true,
  ): boolean => {
    const list = Array.isArray(names) ? names : [names];
    const pillars = this._getScopePillars(scope);
    const allKeys = new Set<string>();
    for (const p of pillars) {
      allKeys.add(kot<TenGodKey>(p.tenGod, 'TenGod'));
      if (includeHidden) {
        p.hiddenStems.forEach((h) => allKeys.add(h.tenGodKey));
      }
    }
    return list.every((n) => allKeys.has(kot<TenGodKey>(n, 'TenGod')));
  };

  hasInteraction = (type?: InteractionTypeName): boolean => {
    if (!type) {
      return this.interactions.length > 0;
    }
    const targetKey = kot<InteractionTypeKey>(type, 'Interaction');
    return this.interactions.some((item) => item.typeKey === targetKey);
  };

  getInteractions = (type?: InteractionTypeName): Interaction[] => {
    if (!type) {
      return this.interactions;
    }
    const targetKey = kot<InteractionTypeKey>(type, 'Interaction');
    return this.interactions.filter((item) => item.typeKey === targetKey);
  };

  clashesWithNatal = (scope?: HoroscopeScope): boolean => {
    const clashTypes: InteractionTypeKey[] = ['stemClash', 'branchClash', 'tianKeDiChong'];
    return this.interactions.some(
      (item) =>
        clashTypes.includes(item.typeKey) &&
        (!scope || item.pillars.includes(scope)) &&
        item.pillars.some((p) => (PILLAR_KEYS as readonly string[]).includes(p)),
    );
  };

  combinesWithNatal = (scope?: HoroscopeScope): boolean => {
    const combineTypes: InteractionTypeKey[] = [
      'stemCombine',
      'branchSixCombine',
      'branchTripleCombine',
      'branchHalfCombine',
      'branchDirectional',
    ];
    return this.interactions.some(
      (item) =>
        combineTypes.includes(item.typeKey) &&
        (!scope || item.pillars.includes(scope)) &&
        item.pillars.some((p) => (PILLAR_KEYS as readonly string[]).includes(p)),
    );
  };

  isSuiYunBingLin = (): boolean => {
    return this.interactions.some((item) => item.typeKey === 'suiYunBingLin');
  };

  isTianKeDiChong = (pillar?: PillarKey | PillarName, scope?: HoroscopeScope): boolean => {
    const targetNatal = pillar ? resolveNatalPillarKey(pillar) : undefined;
    return this.interactions.some(
      (item) =>
        item.typeKey === 'tianKeDiChong' &&
        (!targetNatal || item.pillars.includes(targetNatal)) &&
        (!scope || item.pillars.includes(scope)),
    );
  };
}

registerContextClass(FunctionalHoroscope.prototype);
export default FunctionalHoroscope;

