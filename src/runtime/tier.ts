// Which version of the page a device gets. `static` is also what the HTML says before any script runs,
// so no-JS visitors get it too.
export type Tier = "static" | "lite" | "full";

export type Capabilities = {
  reducedMotion: boolean;
  saveData: boolean;
  /** navigator.connection.effectiveType, when the browser exposes it. */
  effectiveType: string | null;
  webgl: boolean;
  /** navigator.deviceMemory in GB, when exposed (Chromium only). */
  deviceMemory: number | null;
  cores: number | null;
  coarsePointer: boolean;
  width: number;
};

// Self-contained on purpose: TIER_SCRIPT inlines its source into the page head.
export function chooseTier(c: Capabilities): Tier {
  if (c.reducedMotion || c.saveData || !c.webgl) return "static";
  if (c.effectiveType === "slow-2g" || c.effectiveType === "2g")
    return "static";
  if (c.deviceMemory !== null && c.deviceMemory <= 2) return "static";
  if (
    c.coarsePointer ||
    c.width < 768 ||
    (c.cores !== null && c.cores <= 4) ||
    (c.deviceMemory !== null && c.deviceMemory <= 4)
  ) {
    return "lite";
  }
  return "full";
}

// Runs in <head> before first paint and sets <html data-tier>. The WebGL probe context is released at
// once so it does not count against the browser's context limit.
export const TIER_SCRIPT = `(function(){try{
var d=document.documentElement,n=navigator,c=n.connection||{};
var gl=false;try{var cv=document.createElement("canvas");var x=cv.getContext("webgl2")||cv.getContext("webgl");gl=!!x;var l=x&&x.getExtension("WEBGL_lose_context");if(l)l.loseContext();}catch(e){}
var caps={reducedMotion:matchMedia("(prefers-reduced-motion: reduce)").matches,saveData:!!c.saveData,effectiveType:c.effectiveType||null,webgl:gl,deviceMemory:typeof n.deviceMemory==="number"?n.deviceMemory:null,cores:typeof n.hardwareConcurrency==="number"?n.hardwareConcurrency:null,coarsePointer:matchMedia("(pointer: coarse)").matches,width:innerWidth};
d.dataset.tier=(${chooseTier.toString()})(caps);
}catch(e){}})();`;
