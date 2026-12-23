export interface CityLongitude {
  group: string;
  name: string;
  longitude: number;
}

export const CITY_LONGITUDES: CityLongitude[] = [
  // 直辖市与华北
  { group: '华北 · 直辖市', name: '北京', longitude: 116.41 },
  { group: '华北 · 直辖市', name: '天津', longitude: 117.20 },
  { group: '华北 · 直辖市', name: '石家庄', longitude: 114.51 },
  { group: '华北 · 直辖市', name: '太原', longitude: 112.55 },
  { group: '华北 · 直辖市', name: '呼和浩特', longitude: 111.75 },
  // 华东
  { group: '华东', name: '上海', longitude: 121.47 },
  { group: '华东', name: '南京', longitude: 118.80 },
  { group: '华东', name: '苏州', longitude: 120.58 },
  { group: '华东', name: '杭州', longitude: 120.15 },
  { group: '华东', name: '宁波', longitude: 121.55 },
  { group: '华东', name: '合肥', longitude: 117.23 },
  { group: '华东', name: '福州', longitude: 119.30 },
  { group: '华东', name: '厦门', longitude: 118.09 },
  { group: '华东', name: '南昌', longitude: 115.86 },
  { group: '华东', name: '济南', longitude: 117.12 },
  { group: '华东', name: '青岛', longitude: 120.38 },
  // 华南与港澳台
  { group: '华南 · 港澳台', name: '广州', longitude: 113.26 },
  { group: '华南 · 港澳台', name: '深圳', longitude: 114.06 },
  { group: '华南 · 港澳台', name: '珠海', longitude: 113.58 },
  { group: '华南 · 港澳台', name: '佛山', longitude: 113.12 },
  { group: '华南 · 港澳台', name: '南宁', longitude: 108.37 },
  { group: '华南 · 港澳台', name: '海口', longitude: 110.20 },
  { group: '华南 · 港澳台', name: '三亚', longitude: 109.51 },
  { group: '华南 · 港澳台', name: '香港', longitude: 114.17 },
  { group: '华南 · 港澳台', name: '澳门', longitude: 113.54 },
  { group: '华南 · 港澳台', name: '台北', longitude: 121.56 },
  { group: '华南 · 港澳台', name: '高雄', longitude: 120.31 },
  // 华中
  { group: '华中', name: '武汉', longitude: 114.31 },
  { group: '华中', name: '长沙', longitude: 112.94 },
  { group: '华中', name: '郑州', longitude: 113.62 },
  // 西南
  { group: '西南', name: '成都', longitude: 104.07 },
  { group: '西南', name: '重庆', longitude: 106.55 },
  { group: '西南', name: '昆明', longitude: 102.83 },
  { group: '西南', name: '贵阳', longitude: 106.63 },
  { group: '西南', name: '拉萨', longitude: 91.17 },
  // 西北
  { group: '西北', name: '西安', longitude: 108.94 },
  { group: '西北', name: '兰州', longitude: 103.83 },
  { group: '西北', name: '西宁', longitude: 101.78 },
  { group: '西北', name: '银川', longitude: 106.23 },
  { group: '西北', name: '乌鲁木齐', longitude: 87.62 },
  // 东北
  { group: '东北', name: '沈阳', longitude: 123.43 },
  { group: '东北', name: '大连', longitude: 121.61 },
  { group: '东北', name: '长春', longitude: 125.32 },
  { group: '东北', name: '哈尔滨', longitude: 126.53 },
  // 海外参考（按东八区输入时请留意当地时区差异）
  { group: '海外参考', name: '新加坡', longitude: 103.82 },
  { group: '海外参考', name: '吉隆坡', longitude: 101.69 },
  { group: '海外参考', name: '东京', longitude: 139.69 },
  { group: '海外参考', name: '首尔', longitude: 126.98 },
  { group: '海外参考', name: '伦敦', longitude: -0.13 },
  { group: '海外参考', name: '纽约', longitude: -74.01 },
  { group: '海外参考', name: '洛杉矶', longitude: -118.24 },
  { group: '海外参考', name: '旧金山', longitude: -122.42 },
];

export const DEFAULT_LONGITUDE = 120.0;
