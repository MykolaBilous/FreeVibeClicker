// Bottle coordinates start at the lip, with positive Y pointing down.
// The same inner contour clips the drawing and determines liquid volume.
export const walls=[
  [-24,2],[24,2],[24,17],[27,22],[38,29],[42,38],
  [42,175],[40,184],[33,189],[23,191],[-23,191],[-33,189],
  [-40,184],[-42,175],[-42,38],[-38,29],[-27,22],[-24,17]
];
const layerArea=3160;

// Integrate the area below a horizontal cut. Intersected edges contribute
// only the submerged fraction. The closing edge on the cut has zero area.
function volume(sin,cos,cut){
  let area=0;
  const [x,y]=walls.at(-1);
  let a=x*cos-y*sin,b=x*sin+y*cos-cut;
  for(let i=0;i<walls.length;i++){
    const p=walls[i];
    const u=p[0]*cos-p[1]*sin,v=p[0]*sin+p[1]*cos-cut;
    if(b>0 || v>0){
      const fraction=b<=0 ? v/(v-b) : v<=0 ? b/(b-v) : 1;
      area+=(a*v-u*b)*fraction;
    }
    a=u;
    b=v;
  }
  return area/(2*layerArea);
}

function bisect(low,high,larger){
  for(let i=0;i<13;i++){
    const mid=(low+high)/2;
    if(larger(mid)) low=mid;
    else high=mid;
  }
  return (low+high)/2;
}

export function angleFor(units){
  // As the flask empties, keep the meniscus touching the lower lip.
  return bisect(0,2.15,a=>volume(Math.sin(a),Math.cos(a),24*Math.sin(a)+2*Math.cos(a))>units);
}

export function surfaceAt(units,angle){
  if(units===0) return 191;
  const sin=Math.sin(angle),cos=Math.cos(angle);
  return bisect(-200,200,h=>volume(sin,cos,h)>units);
}
