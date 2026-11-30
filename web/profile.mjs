// 自有的轻量图形头像，不依赖竞品角色或外部图片链接；各客户端共享稳定 ID。
export const AVATARS = {
  bamboo: "竹",
  lotus: "莲",
  moon: "月",
  cloud: "云",
  plum: "梅",
  sun: "日",
};
export const FRAMES = { plain: "素雅", jade: "青玉", gold: "暖金" };
export const validAvatar = (value) => Object.hasOwn(AVATARS, value);
export const validFrame = (value) => Object.hasOwn(FRAMES, value);
export function avatarHTML(avatar = "bamboo", frame = "plain") {
  const safeAvatar = validAvatar(avatar) ? avatar : "bamboo",
    safeFrame = validFrame(frame) ? frame : "plain";
  return `<span class="avatar avatar-${safeAvatar} frame-${safeFrame}" aria-hidden="true">${AVATARS[safeAvatar]}</span>`;
}
