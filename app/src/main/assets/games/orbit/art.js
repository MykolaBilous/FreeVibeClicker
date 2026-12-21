import {atlas} from '../../shared/scene.js';
import {capsules} from './model.js';

export const pieces=atlas('orbit','pieces',2,4);
export const fleet=atlas('orbit','fleet',1,3);
export const fx=atlas('orbit','fx',4,4);
export const icons=Object.fromEntries([...capsules,'ball','blast','flash','star'].map((key,i)=>[key,i]));
export const symbols={armor:'◆',bomb:'✹',laser:'↔',plasma:'↑'};
export const colors={plasma:'#72fcff',fire:'#ffb221',arc:'#e7a1ff',bomb:'#ff7687',armor:'#cbf6ff',laser:'#ffe25a'};
