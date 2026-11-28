// Coordinates are world-space pixels. Time is the battle presentation clock.
export function arrowPosition(motion,elapsed,origin,target) {
  if(!motion?.projectile||elapsed<motion.launch||elapsed>motion.contact)return null;
  const t=(elapsed-motion.launch)/(motion.contact-motion.launch);
  const arc=motion.arcHeight??(motion.projectile==='aimed-arrow'?5:12);
  const dx=target.x-origin.x,dy=target.y-origin.y;
  return {
    x:origin.x+dx*t,y:origin.y+dy*t-4*arc*t*(1-t),
    angle:Math.atan2(dy-4*arc*(1-2*t),dx),progress:t,
  };
}
