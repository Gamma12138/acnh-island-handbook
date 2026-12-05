const hhp = ["快乐家乐园"];

/**
 * 每个角色可获得的照片来源，使用游戏内官方中文名称。
 * 空数组表示本作没有可获得的照片。
 */
export const npcPhotoSources = {
  "npc-owl": hhp,
  "npc-pge": ["傅达（解锁鸽巢）", "快乐家乐园"],
  "npc-bey": hhp,
  "npc-ows": hhp,
  "npc-dnk": [],
  "npc-alp": hhp,
  "npc-boc": hhp,
  "npc-tkkb": hhp,
  "npc-mob": hhp,
  "npc-mol": hhp,
  "npc-chy": hhp,
  "npc-tuk": hhp,
  "npc-kpg": hhp,
  "npc-gulb": [],
  "npc-gul": hhp,
  "npc-poo": hhp,
  "npc-spn": hhp,
  "npc-sza": ["手机应用联动", "快乐家乐园"],
  "npc-pkn": hhp,
  "npc-rei": ["玩具日袜子", "快乐家乐园"],
  "npc-boa": hhp,
  "npc-kpp": hhp,
  "npc-bpt": hhp,
  "npc-skk": hhp,
  "npc-tkka": hhp,
  "npc-hgc": hhp,
  "npc-slo": hhp,
  "npc-kps": hhp,
  "npc-kpm": hhp,
  "npc-hnw": [],
  "npc-otg": hhp,
  "npc-tap": hhp,
  "npc-hgh": hhp,
  "npc-chm": hhp,
  "npc-mnc": hhp,
  "npc-dod": hhp,
  "npc-seo": hhp,
  "npc-pck": hhp,
  "npc-fox": hhp,
  "npc-alw": hhp,
  "npc-xct": ["五月天", "快乐家乐园"],
  "npc-hgs": hhp,
  "npc-cml": hhp,
  "npc-snw": [],
  "npc-rcm": [],
  "npc-rco": ["手机应用联动", "快乐家乐园"],
  "npc-rct": [],
  "npc-ttla": hhp,
  "npc-man": hhp,
  "npc-doc": hhp,
  "npc-gsta": hhp,
  "npc-pyn": hhp,

  "npc-mka": hhp,
  "npc-dgb": hhp,
  "npc-bev": hhp,
  "npc-dga": hhp,
  "npc-szo": hhp,
  "npc-upa": hhp,
  "npc-grf": hhp,
  "npc-lom": hhp,
  "npc-ott": hhp,
  "npc-plk": hhp,
  "npc-plo": hhp,
  "npc-fsl": hhp,
  "npc-plm": hhp,
  "npc-mnk": hhp,
  "npc-wrl": hhp,

  "npc-hem": [],
  "npc-liz": [],
  "npc-mum": [],
  "npc-gds": [],
};

export function photoSourcesFor(id) {
  return npcPhotoSources[id] ?? [];
}

export function hasPhoto(id) {
  return photoSourcesFor(id).length > 0;
}
