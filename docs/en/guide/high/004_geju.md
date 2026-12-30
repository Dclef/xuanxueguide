---
title: "Determining Structures (Geju)"
order: 4
---

# Determining Structures (*Geju*)

The **Structure** (格局, *geju*) serves as the pivot of ZiPing (子平) destiny analysis: anchored on the **Monthly Command** (月令提纲), it organizes the chart's primary tensions into a readable architectural model so we can assess success versus failure, purity versus turbidity, and favorable versus unfavorable forces. This revision corrects OCR typos from the source draft and adds a **selection decision tree**, **mixed-Qi rules**, a **success/rescue & Minister God (*xiangshen*) matrix**, **True vs. False Follow criteria**, and **four verified worked charts**.

::: tip Reading Connections
For the historical lineage of the Eighteen Inner/Outer Structures, read [Origins of Chart Structures](/en/guide/begin/009_geju_orgin). Continue along the ZiPing core track with [Selecting the Useful God](/en/guide/high/005_yongshen) and test charts in the [Online BaZi Calculator](/en/paiban) (optionally consult the auxiliary appendix [Blind School Notes](/en/guide/high/016_mangpai)).
:::

## 1. Selection Overview & Decision Flowchart

Traditional ZiPing determines structures in the following order: **check special external structures first → check Monthly Prosperity or Blade → establish one of the Eight Regular Structures via the Month Branch**.

```mermaid
flowchart TD
    S["Start with Four Pillars"] --> Q1{"Extreme imbalance meeting<br/>Dominant / Follow /<br/>Transform rules?"}
    Q1 -- "Yes" --> W["Special / External<br/>Dominant 5 / Follow<br/>Transform Qi"]
    Q1 -- "No" --> Q2{"Month Branch is<br/>Prosperity (禄) or<br/>Yang Blade (刃)?"}
    Q2 -- "Yes" --> LR["Prosperity / Blade<br/>Outside the 8<br/>Regular Structures"]
    Q2 -- "No" --> Q3{"Month Main Qi revealed<br/>in stems?<br/>(Exclude Friend/Rob)"}
    Q3 -- "Yes" --> G1["Use revealed<br/>Main Qi<br/>(Highest priority)"]
    Q3 -- "No" --> Q4{"Secondary / residual<br/>hidden stems reveal?"}
    Q4 -- "One reveals" --> G2["Use the single<br/>revealed stem"]
    Q4 -- "Two+ reveal" --> G3["Pick strongest,<br/>free of clash/control"]
    Q4 -- "None reveal" --> G4["Weigh hidden stems<br/>(Renyuan) inside<br/>Month Branch"]
    G1 --> C["Assess Success, Rescue (相神),<br/>Purity and Authenticity"]
    G2 --> C
    G3 --> C
    G4 --> C
    LR --> C
    W --> C
```

### The Eight Regular Structures & 12 Month-Branch Main Qi

The **Eight Regular Structures** (*bage*, 八格) are: **Direct Wealth (正财格), Indirect Wealth (偏财格), Direct Officer (正官格), Seven Killings (七杀格), Direct Resource (正印格), Indirect Resource (偏印格), Eating God (食神格), and Hurting Officer (伤官格)**. Note: **Friend (比肩) and Rob Wealth (劫财) cannot form one of the Eight Regular Structures.**

The complete table of all twelve Month Branches and their Main Qi (restoring **Zi** and **Chou** omitted in the source draft, and fixing OCR typos `戍` → `戊`, `已` → `巳`, and `巳` → `己`):

| Month Branch | Yin (寅) | Mao (卯) | Chen (辰) | Si (巳) | Wu (午) | Wei (未) | Shen (申) | You (酉) | Xu (戌) | Hai (亥) | Zi (子) | Chou (丑) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Main Qi** | Jia (甲) | Yi (乙) | Wu (戊) | Bing (丙) | Ding (丁) | Ji (己) | Geng (庚) | Xin (辛) | Wu (戊) | Ren (壬) | Gui (癸) | Ji (己) |
| **Element** | +Wood | -Wood | +Earth | +Fire | -Fire | -Earth | +Metal | -Metal | +Earth | +Water | -Water | -Earth |

> **Priority rule**: When the Month Branch's Main Qi reveals on the Heavenly Stems, establish the structure from that Main Qi first. If it stays hidden while a secondary or residual hidden stem reveals, use the revealed stem. If none reveal, weigh all hidden stems inside the Month Branch and choose the strongest one free from control and binding.

## 2. Mixed-Qi Months (*Chen, Xu, Chou, Wei*) Rules

The four Earth transition months (*siji*, 辰戌丑未) each hold three hidden stems and serve as elemental **tombs/vaults**. Determining their structure requires four steps:

| Branch | Main Qi | Middle Qi | Residual Qi | Vault Property |
| :---: | :---: | :---: | :---: | :---: |
| **Chen (辰)** | Wu (+Earth) | Yi (-Wood) | Gui (-Water) | Water Vault (Wood remnant) |
| **Wei (未)** | Ji (-Earth) | Ding (-Fire) | Yi (-Wood) | Wood Vault (Fire remnant) |
| **Xu (戌)** | Wu (+Earth) | Xin (-Metal) | Ding (-Fire) | Fire Vault (Metal remnant) |
| **Chou (丑)** | Ji (-Earth) | Gui (-Water) | Xin (-Metal) | Metal Vault (Water remnant) |

1. **Revealed Stem First**: If only one of the three hidden stems reveals on the Year, Month, or Hour stem (and is not Friend/Rob Wealth), establish the structure directly from it.
2. **Multiple Reveals**: If two reveal simultaneously, compare their roots and proximity—take the one that is **stronger, closer, and free of damaging clashes/combines**, treating the other as a secondary/combined influence (*jiange*, 兼格).
3. **Harmony Frame Priority**: If the Month Branch completes a Three Harmony Frame (e.g., Shen-Zi-Chen Water, Hai-Mao-Wei Wood) and the resulting element reveals on the stems, evaluate the combined elemental surge first.
4. **Nothing Revealed**: When all three stay buried, check whether the Main Qi is broken by clashes/punishments, then weigh the relative momentum of the three hidden stems inside the full chart.

## 3. Ten-Gods Interactions, Success & Rescue

### Generating & Controlling Matrix

| Relation \ Base | Friend / Rob (比劫) | Eating / Hurting (食伤) | Wealth (正偏财) | Officer / Killings (官杀) | Resource (正偏印) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **Generates (相生)** | Eating / Hurting | Wealth | Officer / Killings | Resource | Friend / Rob |
| **Controls (相克)** | Wealth | Officer / Killings | Resource | Friend / Rob | Eating / Hurting |

### Success, Breakdown & Minister God (*Xiangshen*, 相神) Table

In *Ziping Zhenquan* (`《子平真诠》`), the heart of structure reading lies less in naming the pattern than in evaluating **whether the Minister God (*xiangshen*) preserves or rescues it**:

| Structure | Classic Success Config | Classic Breakdown | Typical Rescue (*Xiangshen*) |
| :---: | :--- | :--- | :--- |
| **Direct Officer (正官)** | Wealth & Resource support; pure single Officer | Hurting Officer attacking; Officer-Killings mix; clashes/combines | Resource controls Hurting Officer (or Wealth mediates); combine Killings to keep Officer |
| **Seven Killings (七杀)** | Eating God controls; Killings→Resource; Blade pairs Killings | Owl seizing Eating God; Wealth feeding Killings on weak DM; over-control | Wealth breaks Owl to free Eating God; balance control vs. transformation |
| **Wealth (正偏财)** | Wealth generates Officer; Output generates Wealth; strong DM | Rob Wealth plundering; heavy Wealth + Officer on weak DM | Officer checks Rob Wealth, or Output bridges Rob Wealth into Wealth |
| **Resource (正偏印)** | Officer→Resource; Killings→Resource; discard Indirect Resource for Wealth | Wealth breaking Resource (weak DM); Owl seizing Eating God; excess un-drained | Friend/Rob protects Resource, or Officer combines Wealth |
| **Eating God (食神)** | Eating God→Wealth; Eating God controls Killings; strong DM & Output | Owl seizing Eating God; excessive drain; Tomb/Void | Wealth counters Owl; Friend/Rob supports the Day Master |
| **Hurting Officer (伤官)** | Output→Wealth; Hurting Officer + Resource; Harnessing Killings | Seeing Direct Officer (esp. Fire-Earth, Earth-Metal); Wealth-Resource clash | Wealth mediates or Resource restrains Hurting Officer; climate urgency exceptions |

### Useful God Quick-Reference by Dominant Imbalance

The source draft had confusing repeated column headers (`伤食`, `官杀`, `财`). They are reorganized below by **which star dominates the chart**:

| Structure | Weak DM: Heavy Wealth | Weak DM: Heavy Output | Weak DM: Heavy Officer/Killings | Strong DM: Heavy Friend/Rob | Strong DM: Heavy Resource | Strong DM: Heavy Output | Strong DM: Heavy Wealth/Officer |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Direct Officer** | Friend/Rob (else Resource) | Resource | Resource | Officer | Wealth | Wealth | — |
| **Direct / Indirect Wealth** | Friend/Rob | — | Resource | Output or Officer/Killings | Wealth | Wealth | — |
| **Direct / Indirect Resource** | Friend/Rob | Resource | Resource | Officer/Killings or Output | Wealth | — | Officer/Killings |
| **Eating God** | Friend/Rob | Resource | Resource | Output | Wealth | — | Officer/Killings |
| **Seven Killings** | Friend/Rob | Resource | Resource | Killings | Wealth | — | Output (control Killings) |
| **Hurting Officer** | Friend/Rob | Resource | Resource | Killings (or Wealth) | Wealth | — | — |

### Key Concepts

- **Requirements of a Sound Structure**: Seasonal timing, roots, supporting Qi, stems free of unrescued clashes/combines, and branches supported without destructive clashes—or rescued when struck (e.g., Jia attacked by Geng, rescued by Yi combining Geng or Bing controlling Geng).
- **Sound Useful God (`健全`)**: Unharmed by punishment, clash, control, or binding combination.
- **Minister God (`相神`)**: A rescuing character that protects or mediates when the structure or Useful God is threatened.
- **Combined Structure & Useful God (`格局相兼`)**: The structure-forming star also serves as the chart's Useful God (e.g., Direct Officer structure using Officer).
- **Pure vs. Turbid (`清浊`)**: Pure when taboo forces are removed or converted harmoniously; turbid when opposing forces tangle without resolution.

## 4. Established Prosperity (*Jianlu*) & Monthly Blade (*Yueren*)

When the Month Branch's Main Qi is the Day Master's **Friend** (*Jianlu*, 建禄) or **Rob Wealth** (*Yangren*, 阳刃), it stands **outside the Eight Regular Structures**—look elsewhere in the chart for Wealth, Officer, Killings, Output, or Resource to take as the Useful God.

### Established Prosperity Structure (建禄格)

Jia in Yin, Yi in Mao, **Bing/Wu in Si** *(fixed OCR `已` → `巳`)*, Ding/Ji in Wu, Geng in Shen, Xin in You, Ren in Hai, Gui in Zi:

| Dominant Feature | Weak Day Master | Strong Day Master |
| :---: | :---: | :---: |
| Heavy Wealth | Friend / Rob Wealth | Officer / Killings (or Output) |
| Heavy Officer / Killings | Resource | Wealth (or Output controlling Killings) |
| Heavy Output | Resource | Wealth |
| Heavy Friend / Rob Wealth | — | Officer / Killings (or Output draining) |
| Heavy Resource | — | Wealth |

### Monthly Blade Structure (月刃格)

When the Month Branch holds the **Yang Blade** of a Yang Day Stem—**Jia in Mao, Geng in You, Ren in Zi** *(fixed OCR `月壬格` → `月刃格`)*—it forms a **Monthly Blade Structure**.

::: info Why Many Yin Stems & Certain Months Do Not Take Blade
Classical *Ziping Zhenquan* notes that the Yang Blade is fierce and calls for Officer/Killings discipline. When the Month Branch hides usable Wealth, Officer, Resource, or Output, those hidden stems are typically taken instead:
- **Yi in Yin**: take Bing Fire (Hurting Officer) or Wu Earth (Indirect Wealth).
- **Bing in Wu**: take Ji Earth (Hurting Officer) when not reading as Blade.
- **Wu in Wu**: take Ding Fire (Direct Resource) when not reading as Blade.
- **Ding in Si**: take Geng Metal (Direct Wealth) or Wu Earth (Hurting Officer). *(OCR `己月` fixed to `巳月`)*
- **Ji in Si**: take Bing Fire (Direct Resource) or Geng Metal (Hurting Officer). *(OCR `己月` fixed to `巳月`)*
- **Xin in Shen**: take Wu Earth (Direct Resource) or Ren Water (Hurting Officer).
- **Gui in Hai**: take Jia Wood (Hurting Officer).
:::

**Monthly Blade Useful God Guide**: Abundant Wealth → Officer/Killings; abundant Officer/Killings or Output → Wealth; abundant Friend/Rob → **must use Officer/Killings** (or Output); abundant Resource → Wealth; filled entirely with Wealth, Officer, and Output → Resource to support the self.

## 5. Special / External Structures (*Waige*, 外格)

When one elemental force overwhelmingly dominates and ordinary balancing fails, follow the momentum carefully. Apply special structures conservatively—do not label a chart "Follow" merely because the Day Master is slightly weak.

### 1. Five Dominant Structures (*Zhuanwang*, 专旺格)

| Structure | Bent & Straight (曲直格) | Flaming Upward (炎上格) | Sowing & Reaping (稼穑格) | Following & Reforming (从革格) | Moistening Downward (润下格) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **Day Stem** | Jia / Yi | Bing / Ding | Wu / Ji | Geng / Xin | Ren / Gui |
| **Season** | Spring | Summer | Four Transitions | Autumn | Winter |
| **Directional / Harmony Frame** | Yin-Mao-Chen / Hai-Mao-Wei | Si-Wu-Wei / Yin-Wu-Xu | Pure Chen-Xu-Chou-Wei | Shen-You-Xu / Si-You-Chou | Hai-Zi-Chou / Shen-Zi-Chen |
| **Taboo Absent Element** | Metal (庚辛申酉) | Water (壬癸亥子) | Wood (甲乙寅卯) | Fire (丙丁午未) | Earth (戊己未戌) |
| **Useful & Favorable** | Wood/Water; Fire output | Fire/Wood; Earth output | Earth/Fire; Metal output | Metal/Earth; Water output | Water/Metal; Wood output |
| **Wealth Exception** | Earth harmless with Fire | Metal harmless with Earth | Water harmless with Metal | Wood harmless with Water | Fire harmless with Wood |

### 2. Follow Structures (*Congge*, 从格)

| Structure | Day Master | Heavenly Stems | Earthly Branches | Useful God & Taboos |
| :---: | :---: | :--- | :--- | :--- |
| **Follow Wealth (从财)** | Extremely Weak | Output feeding Wealth | Wealth land/frame | Use Wealth; favor Output & Wealth, Officer harmless; **avoid Friend/Rob & Resource** |
| **Follow Killings (从杀)** | Extremely Weak | Feeding Killings, no Resource | Killings land/frame | Use Killings; favor Wealth→Killings; **avoid Resource & Friend/Rob** |
| **Follow Officer (从官)** | Extremely Weak | Feeding Officer, no Resource | Officer land/frame | Same rules as Follow Killings |
| **Follow Child (从儿)** | Extremely Weak | Drained, no generation | Output frame | Use Output; welcomes Friend/Rob & **Wealth** ("child produces child"); **avoid Officer/Killings & especially Resource** |
| **Follow Prosperity (从旺)** | Extremely Strong | Resource feeds, no Officer/Killings | All Friend/Rob | Use Friend/Rob; **Officer/Killings trigger disaster; Wealth provokes fierce loss** |
| **Follow Strength (从强)** | Extremely Strong | Heavy Resource | Abundant Friend/Rob, no Officer/Killings | Use Resource & Friend/Rob; **avoid Output clashing Resource, and Wealth/Officer provoking strength** |

#### True Follow vs. False Follow

| Dimension | True Follow (*Zhencong*, 真从) | False Follow (*Jiacong*, 假从) |
| :---: | :--- | :--- |
| **Day Master Roots** | Zero native roots or Resource roots; no stem support | Tiny hidden root (tomb/residual) or floating Resource/Friend suppressed |
| **Purity of Momentum** | Entire chart flows toward the followed element | Minor resisting Qi remains and needs luck cycles to clear |
| **Luck Cycle Response** | Strongly favors complying luck; opposing luck sparks sharp reversals | Favors clearing the tiny root ("false turns true"); strong self-support luck creates swings |

### 3. Five Transform Qi Structures (*Huaqi*, 化气格)

| Structure | Transform Earth (化土) | Transform Metal (化金) | Transform Water (化水) | Transform Wood (化木) | Transform Fire (化火) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **Adjacent Pair** | Jia-Ji / Ji-Jia | Yi-Geng / Geng-Yi | Bing-Xin / Xin-Bing | Ding-Ren / Ren-Ding | Wu-Gui / Gui-Wu |
| **Favorable Months** | Chen, Xu, Chou, Wei | Si, You, Chou, Shen | Shen, Zi, Chen, Hai | Hai, Mao, Wei, Yin | Yin, Wu, Xu, Si |
| **Taboo Element** | Wood | Fire | Earth | Metal | Water |

*(Editor's note: OCR typos `已酉丑申` and `寅无戌已` are corrected to `巳酉丑申` and `寅午戌巳`.)*

> **Three requirements for true transformation**: (1) The combining stems must sit **adjacent** to the Day Master (Month-Day or Day-Hour); (2) the **Month Branch** must carry the transformed element's momentum (or form its harmony frame); (3) there is no element breaking the Transformed Spirit and no competing third stem (*zhenghe*, 争合).

## 6. Four Verified Worked Examples

Each chart below has been verified for Five Tigers, Five Rats, and Hidden Stems; test them directly in the [Online BaZi Calculator](/en/paiban).

### Example 1: Direct Officer via Revealed Main Qi

Four Pillars: **Gui-Mao (癸卯) · Xin-You (辛酉) · Jia-Shen (甲申) · Yi-Hai (乙亥)**

<table class="xx-bazi-inline">
  <thead>
    <tr><th>Row</th><th>Year</th><th>Month</th><th>Day</th><th>Hour</th></tr>
  </thead>
  <tbody>
    <tr><td><strong>Stem</strong></td><td>Gui 癸 (DR)</td><td>Xin 辛 (DO)</td><td><strong>Jia 甲 (DM)</strong></td><td>Yi 乙 (RW)</td></tr>
    <tr><td><strong>Branch</strong></td><td>Mao (卯)</td><td>You (酉)</td><td>Shen (申)</td><td>Hai (亥)</td></tr>
    <tr><td><strong>Hidden</strong></td><td>Yi (RW)</td><td>Xin (DO)</td><td>Geng (7K) Ren (IR) Wu (IW)</td><td>Ren (IR) Jia (F)</td></tr>
  </tbody>
</table>

- **Structure**: **You (酉)** month's Main Qi **Xin (辛)** reveals directly on the Month Stem → **Direct Officer Structure (正官格)**.
- **Reading Note**: Gui Resource and Yi-Hai bolster Jia Wood; watch the hidden Geng Killings in Shen mixing with Xin Officer and the Mao-You clash shaking the Monthly Command.

### Example 2: Mixed-Qi Month via Residual Revealed Stem

Four Pillars: **Yi-Chou (乙丑) · Geng-Chen (庚辰) · Ren-Wu (壬午) · Xin-Hai (辛亥)**

<table class="xx-bazi-inline">
  <thead>
    <tr><th>Row</th><th>Year</th><th>Month</th><th>Day</th><th>Hour</th></tr>
  </thead>
  <tbody>
    <tr><td><strong>Stem</strong></td><td>Yi 乙 (HO)</td><td>Geng 庚 (IR)</td><td><strong>Ren 壬 (DM)</strong></td><td>Xin 辛 (DR)</td></tr>
    <tr><td><strong>Branch</strong></td><td>Chou (丑)</td><td>Chen (辰)</td><td>Wu (午)</td><td>Hai (亥)</td></tr>
    <tr><td><strong>Hidden</strong></td><td>Ji (DO) Gui (RW) Xin (DR)</td><td>Wu (7K) Yi (HO) Gui (RW)</td><td>Ding (DW) Ji (DO)</td><td>Ren (F) Jia (EG)</td></tr>
  </tbody>
</table>

- **Structure**: **Chen (辰)** hides Wu (Main), Yi (Middle), and Gui (Residual). Neither Wu nor Gui reveals on the stems; only **Yi Wood (Hurting Officer)** reveals on the Year Stem → **Hurting Officer Structure (伤官格)**.
- **Reading Note**: Geng (IR) and Xin (DR) sit on Month and Hour Stems alongside a rooted Ren Day Master—illustrating Hurting Officer paired with Resource, where Yi-Geng binding and Resource weight must be balanced carefully.

### Example 3: Established Prosperity (*Jianlu*) Outside the Eight Structures

Four Pillars: **Geng-Wu (庚午) · Wu-Yin (戊寅) · Jia-Zi (甲子) · Bing-Yin (丙寅)**

<table class="xx-bazi-inline">
  <thead>
    <tr><th>Row</th><th>Year</th><th>Month</th><th>Day</th><th>Hour</th></tr>
  </thead>
  <tbody>
    <tr><td><strong>Stem</strong></td><td>Geng 庚 (7K)</td><td>Wu 戊 (IW)</td><td><strong>Jia 甲 (DM)</strong></td><td>Bing 丙 (EG)</td></tr>
    <tr><td><strong>Branch</strong></td><td>Wu (午)</td><td>Yin (寅)</td><td>Zi (子)</td><td>Yin (寅)</td></tr>
    <tr><td><strong>Hidden</strong></td><td>Ding (HO) Ji (DW)</td><td>Jia (F) Bing (EG) Wu (IW)</td><td>Gui (DR)</td><td>Jia (F) Bing (EG) Wu (IW)</td></tr>
  </tbody>
</table>

- **Structure**: Jia born in **Yin (寅)** month stands on its Prosperity Branch → **Established Prosperity Structure (建禄格)**, outside the Eight Regular Structures.
- **Reading Note**: Double Yin roots plus Zi Resource make Jia strong. Both **Bing (Eating God)** and **Wu (Indirect Wealth)** reveal from Yin to counter and balance Year Stem **Geng (Seven Killings)**—an instructive **Eating God controlling Killings while nourishing Wealth** configuration.

### Example 4: True Follow Wealth Structure

Four Pillars: **Bing-Wu (丙午) · Wu-Xu (戊戌) · Yi-Si (乙巳) · Bing-Xu (丙戌)**

<table class="xx-bazi-inline">
  <thead>
    <tr><th>Row</th><th>Year</th><th>Month</th><th>Day</th><th>Hour</th></tr>
  </thead>
  <tbody>
    <tr><td><strong>Stem</strong></td><td>Bing 丙 (HO)</td><td>Wu 戊 (DW)</td><td><strong>Yi 乙 (DM)</strong></td><td>Bing 丙 (HO)</td></tr>
    <tr><td><strong>Branch</strong></td><td>Wu (午)</td><td>Xu (戌)</td><td>Si (巳)</td><td>Xu (戌)</td></tr>
    <tr><td><strong>Hidden</strong></td><td>Ding (EG) Ji (IW)</td><td>Wu (DW) Xin (7K) Ding (EG)</td><td>Bing (HO) Geng (DO) Wu (DW)</td><td>Wu (DW) Xin (7K) Ding (EG)</td></tr>
  </tbody>
</table>

- **Structure**: Yi Wood born in **Wu-Xu (戊戌)** month with double Bing, double Xu, Wu, and Si—**zero Water (Resource) and zero Wood (Friend/Rob)** anywhere in the stems or hidden stems, and no adjacent combining stem for Yi → textbook **True Follow Wealth Structure (Output generating Wealth)**.
- **Reading Note**: Follow the momentum with Fire and Earth (Output → Wealth). Luck cycles entering Water or Wood (Hai, Zi, Yin, Mao) resist the dominant surge and require caution.

## 7. Bridging the Classical Inner &amp; Outer 18 with Modern ZiPing

*Yuanhai Ziping*'s **Eighteen Inner** and **Eighteen Outer** structures (36 in total) map cleanly into four operational buckets in modern ZiPing reading:

| Classical Group | Representative Structures | How Modern ZiPing Applies Them |
| :--- | :--- | :--- |
| **Monthly Regular &amp; Mixed-Qi** | Direct Officer, Monthly Killings, Resource, Hurting Officer | Maps directly to the **Eight Regular Structures** above—evaluate Minister God (*xiangshen*) success and rescue |
| **Dominant &amp; Abandon-Self** | Quzhi, Yanshang, Jiase, Congge, Runxia; Follow Wealth / Killings | Maps directly to **Section 5 External Structures**—enforce strict purity rules |
| **Hour / Year Purity** | Single Indirect Wealth on Hour, Single Noble on Hour, Return to Prosperity; Year Virtue | Highlights positional purity in the Host (Hour) or Ancestral (Year) pillar while still weighing whole-chart strength |
| **Hidden Clash, Arching &amp; Uniform Qi** | Flying Heaven, Inverted Clash, Well-Railing Fork, Ren Riding Dragon, Six-Yi Rat, Helu, Arching Lu/Gui, Two Stems Unmixed, Single Qi | Per *Ziping Zhenquan*, read these as structural annotations reflecting Output flow or climate balance rather than overriding the Monthly Command |

::: tip Automated Detection
The [Online BaZi Calculator](/en/paiban) automatically evaluates the primary ZiPing structure alongside all 36 classical Inner &amp; Outer 18 patterns with direct links to original chapters. See [Origins of Chart Structures](/en/guide/begin/009_geju_orgin) for the complete 36-pattern table.
:::

## Further Reading

- **ZiPing Core Track**: [Origins of Chart Structures (with Full 36-Pattern Reference)](/en/guide/begin/009_geju_orgin) · [Selecting the Useful God](/en/guide/high/005_yongshen) · Auxiliary: [Blind School Notes](/en/guide/high/016_mangpai)
- **Classical Texts (ZH)**: Core <a href="/docs/子平真诠/044第47章%20论杂格" target="_self"><em>Ziping Zhenquan — Misc. Structures</em></a> · <a href="/docs/《渊海子平》/《渊海子平》格局/" target="_self"><em>Yuanhai Ziping — Structures</em></a> ｜ Auxiliary <a href="/docs/盲派命理总编/" target="_self"><em>Blind School Compendium</em></a> · <a href="/docs/盲派口诀技法/" target="_self"><em>Blind School Verses</em></a>
