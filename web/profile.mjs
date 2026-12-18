// 稳定 ID 与表现分离：旧存档竹/莲/月等选择映射到新版插画，不丢失已解锁装扮。
export const AVATARS = {
  bamboo: '竹林熊猫', lotus: '莲池锦鲤', moon: '月眠玉兔', cloud: '云朵白猫',
  plum: '梅雪小鹿', sun: '暖阳小狐', owl: '星夜猫头鹰', otter: '溪边水獭',
  shiba: '杏糖柴犬', seal: '冰海海豹', bird: '桃枝山雀', bear: '蜂蜜小熊',
};
export const FRAMES = {
  plain: '珍珠素环', jade: '翠竹青玉', gold: '桂冠流金', lilac: '紫藤花语',
  ink: '月白银丝', star: '星河月冕', coral: '樱雨花笺', ice: '霜晶之约', opera: '梨园流光', panda:'云游熊猫',
};
export const FREE_FRAMES = ['plain', 'lilac', 'ink'];
export const FRAME_HINTS = {
  plain: '免费使用', lilac: '免费使用', ink: '免费使用', jade: '最高连击达到 8',
  gold: '累计完成 30 局', star: '完成 100 个主线关卡', coral: '累计配对 1000 次', ice: '完成 7 天每日挑战', opera:'集齐生旦净丑四枚戏印',panda:'累计七天赢得牌局',
};
export const validAvatar = value => Object.hasOwn(AVATARS, value);
export const validFrame = value => Object.hasOwn(FRAMES, value);
