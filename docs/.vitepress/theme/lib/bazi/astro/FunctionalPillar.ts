import {
  EARTHLY_BRANCHES,
  EarthlyBranchKey,
  FiveElementKey,
  HEAVENLY_STEMS,
  HeavenlyStemKey,
  PillarKey,
  ShenShaKey,
  TenGodKey,
  earthlyBranches,
  heavenlyStems,
} from '../data';
import { HiddenStem, IFunctionalAstrolabe, IFunctionalPillar, Pillar, ShenShaItem } from '../data/types';
import {
  EarthlyBranchName,
  FiveElementName,
  HeavenlyStemName,
  ShenShaName,
  TenGodName,
  kot,
} from '../i18n';
import { getXunAndKongWang, serialize } from '../utils';
import { registerContextClass } from './context';

export type { IFunctionalPillar, IFunctionalAstrolabe };

export class FunctionalPillar implements IFunctionalPillar {
  index: number;
  key: PillarKey;
  name: string;
  heavenlyStem: string;
  earthlyBranch: string;
  stemKey: HeavenlyStemKey;
  branchKey: EarthlyBranchKey;
  ganZhi: string;
  stemElement: string;
  branchElement: string;
  stemYinYang: string;
  branchYinYang: string;
  tenGod: string;
  tenGodKey: TenGodKey;
  hiddenStems: HiddenStem[];
  naYin: string;
  changSheng12: string;
  selfSitting: string;
  xun: string;
  kongWang: [string, string];
  shenSha: ShenShaItem[];

  private _astrolabe?: IFunctionalAstrolabe;

  constructor(data: Pillar) {
    this.index = data.index;
    this.key = data.key;
    this.name = data.name;
    this.heavenlyStem = data.heavenlyStem;
    this.earthlyBranch = data.earthlyBranch;
    this.stemKey = data.stemKey;
    this.branchKey = data.branchKey;
    this.ganZhi = data.ganZhi;
    this.stemElement = data.stemElement;
    this.branchElement = data.branchElement;
    this.stemYinYang = data.stemYinYang;
    this.branchYinYang = data.branchYinYang;
    this.tenGod = data.tenGod;
    this.tenGodKey = data.tenGodKey;
    this.hiddenStems = data.hiddenStems;
    this.naYin = data.naYin;
    this.changSheng12 = data.changSheng12;
    this.selfSitting = data.selfSitting;
    this.xun = data.xun;
    this.kongWang = data.kongWang;
    this.shenSha = data.shenSha;
  }

  setAstrolabe = (astrolabe: IFunctionalAstrolabe): void => {
    this._astrolabe = astrolabe;
  };

  astrolabe = (): IFunctionalAstrolabe | undefined => this._astrolabe;

  toJSON = (): Pillar => serialize<Pillar>(this);

  hasShenSha = (names: ShenShaName | ShenShaName[]): boolean => {
    const list = Array.isArray(names) ? names : [names];
    const currentKeys = this.shenSha.map((s) => s.key);
    return list.every((item) => currentKeys.includes(kot<ShenShaKey>(item, 'ShenSha')));
  };

  hasOneOfShenSha = (names: ShenShaName[]): boolean => {
    const currentKeys = this.shenSha.map((s) => s.key);
    return names.some((item) => currentKeys.includes(kot<ShenShaKey>(item, 'ShenSha')));
  };

  notHaveShenSha = (names: ShenShaName | ShenShaName[]): boolean => {
    const list = Array.isArray(names) ? names : [names];
    const currentKeys = this.shenSha.map((s) => s.key);
    return list.every((item) => !currentKeys.includes(kot<ShenShaKey>(item, 'ShenSha')));
  };

  hasTenGod = (names: TenGodName | TenGodName[], includeHidden: boolean = true): boolean => {
    const list = Array.isArray(names) ? names : [names];
    const keys = [this.tenGodKey, ...(includeHidden ? this.hiddenStems.map((h) => h.tenGodKey) : [])];
    return list.every((item) => keys.includes(kot<TenGodKey>(item, 'TenGod')));
  };

  hasStem = (stem: HeavenlyStemName, includeHidden: boolean = false): boolean => {
    const targetKey = kot<HeavenlyStemKey>(stem, 'Heavenly');
    if (this.stemKey === targetKey) return true;
    if (includeHidden) {
      return this.hiddenStems.some((h) => h.stemKey === targetKey);
    }
    return false;
  };

  hasBranch = (branch: EarthlyBranchName): boolean => {
    return this.branchKey === kot<EarthlyBranchKey>(branch, 'Earthly');
  };

  hasElement = (element: FiveElementName, includeHidden: boolean = true): boolean => {
    const targetKey = kot<FiveElementKey>(element, 'Element');
    if (heavenlyStems[this.stemKey].fiveElement === targetKey) return true;
    if (earthlyBranches[this.branchKey].fiveElement === targetKey) return true;
    if (includeHidden) {
      return this.hiddenStems.some((h) => h.elementKey === targetKey);
    }
    return false;
  };

  isKongWang = (targetBranch?: EarthlyBranchName): boolean => {
    if (targetBranch !== undefined) {
      const targetKey = kot<EarthlyBranchKey>(targetBranch, 'Earthly');
      const { kongWangKeys } = getXunAndKongWang(this.stemKey, this.branchKey);
      return kongWangKeys.includes(targetKey);
    }
    return this.shenSha.some((s) => s.key === 'kongWang');
  };

  clashesWith = (target: EarthlyBranchName | IFunctionalPillar): boolean => {
    const targetBranchKey =
      typeof target === 'object' && target !== null && 'branchKey' in target
        ? target.branchKey
        : kot<EarthlyBranchKey>(target as string, 'Earthly');

    return earthlyBranches[this.branchKey].clash === targetBranchKey;
  };

  combinesWith = (target: HeavenlyStemName | EarthlyBranchName | IFunctionalPillar): boolean => {
    if (typeof target === 'object' && target !== null && 'stemKey' in target && 'branchKey' in target) {
      return (
        heavenlyStems[this.stemKey].combinesWith === target.stemKey ||
        earthlyBranches[this.branchKey].sixCombine.branch === target.branchKey
      );
    }
    const stemTry = kot<HeavenlyStemKey>(target as string, 'Heavenly');
    if (HEAVENLY_STEMS.includes(stemTry)) {
      return heavenlyStems[this.stemKey].combinesWith === stemTry;
    }
    const branchTry = kot<EarthlyBranchKey>(target as string, 'Earthly');
    if (EARTHLY_BRANCHES.includes(branchTry)) {
      return earthlyBranches[this.branchKey].sixCombine.branch === branchTry;
    }
    return false;
  };
}

registerContextClass(FunctionalPillar.prototype);
export default FunctionalPillar;

