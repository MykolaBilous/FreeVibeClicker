import {illustration} from './illustration.js';
import {ocean} from './ocean.js';
import {place} from './places.js';
import {scenery} from './scenery.js';

const seascapes=new Set([2,10,15,18,24,25,34,40]);
const landscapes=new Set([3,5,9,11,13,16,17,20,26,28,30,35,39]);

export function vector(index,size){
  const paint=seascapes.has(index)?ocean:landscapes.has(index)?place:scenery;
  return illustration(index,size,paint);
}
