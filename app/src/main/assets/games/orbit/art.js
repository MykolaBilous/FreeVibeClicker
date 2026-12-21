import {atlas} from '../../shared/scene.js';

export const pieces=atlas('orbit','pieces',2,4);
export const fleet=atlas('orbit','fleet',1,5);
export const fx=atlas('orbit','fx',4,4);
export const icons={wide:0,shrink:1,split:2,magnet:3,guns:4,shield:5,heart:6,slow:7,
  fast:8,tiny:9,fire:10,ball:12,blast:13,flash:14};

// Brushed silver bevels for the field cache and the controls diagram.
export const steel=[
  ['#35486a','M3 0H24L27 3V9L24 12H3L0 9V3Z'],
  ['#f7fdff','M3 0H24L27 3H0Z'],
  ['#b2c2d7','M0 3L3 1V9L0 9ZM24 1L27 3V9H24Z'],
  ['#7389a7','M0 9H27L24 11H3Z'],
  ['#d2dfed','M3 2H24V9H3Z'],
  ['#ffffff','M5 9L10 2H14L9 9ZM11 9L16 2H17L12 9Z'],
  ['#9aaec5','M3 7H24V9H3Z']
];
